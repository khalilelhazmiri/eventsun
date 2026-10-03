import type { Collection } from "./types"

const API_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "")
const TOKEN_KEY = "eventsun.token"

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  readonly status: number
  readonly data: Record<string, unknown>
  readonly fieldErrors: Record<string, string>

  constructor(status: number, data: Record<string, unknown>) {
    super(extractMessage(status, data))
    this.status = status
    this.data = data
    this.fieldErrors = extractFieldErrors(data)
  }
}

type Body = Record<string, unknown> | undefined

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE"
  body?: Body
  /** API Platform resources speak JSON-LD; PATCH needs merge-patch. */
  format?: "json" | "jsonld"
  signal?: AbortSignal
}

export async function api<T>(path: string, { method = "GET", body, format = "json", signal }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: format === "jsonld" ? "application/ld+json" : "application/json",
  }
  if (body !== undefined) {
    headers["Content-Type"] =
      method === "PATCH" ? "application/merge-patch+json" : format === "jsonld" ? "application/ld+json" : "application/json"
  }
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(API_URL + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  if (response.status === 204) return undefined as T

  const text = await response.text()
  const data = text ? safeParse(text) : {}

  if (!response.ok) {
    if (response.status === 401 && token) window.dispatchEvent(new Event("auth:expired"))
    throw new ApiError(response.status, data as Record<string, unknown>)
  }
  return data as T
}

/** Reads a Hydra collection regardless of whether the "hydra:" prefix is on. */
export async function apiCollection<T>(path: string, signal?: AbortSignal): Promise<Collection<T>> {
  const data = await api<Record<string, unknown>>(path, { format: "jsonld", signal })
  const items = (data.member ?? data["hydra:member"] ?? []) as T[]
  const total = (data.totalItems ?? data["hydra:totalItems"] ?? items.length) as number
  return { items, total }
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return { message: text }
  }
}

function extractMessage(status: number, data: Record<string, unknown>): string {
  for (const key of ["message", "detail", "description", "hydra:description"]) {
    if (typeof data[key] === "string" && data[key]) return data[key] as string
  }
  if (status === 401) return "Please sign in to continue."
  if (status === 403) return "You don't have permission to do that."
  if (status === 404) return "Not found."
  return "Something went wrong. Please try again."
}

function extractFieldErrors(data: Record<string, unknown>): Record<string, string> {
  const result: Record<string, string> = {}
  if (Array.isArray(data.violations)) {
    for (const v of data.violations as { propertyPath: string; message: string }[]) {
      result[v.propertyPath] = v.message
    }
  }
  if (data.errors && typeof data.errors === "object") {
    for (const [path, message] of Object.entries(data.errors as Record<string, string>)) {
      result[path.replace(/^\[|\]$/g, "")] = message
    }
  }
  return result
}
