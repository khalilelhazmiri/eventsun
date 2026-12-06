import type { CSSProperties } from "react"

/**
 * Deterministic cover art for events that have no image: every event gets its own
 * mesh gradient, picked from a warm palette by hashing its id, so cards stay
 * recognisable between visits.
 */
const palettes: [string, string, string][] = [
  ["#ff7a18", "#ff3d77", "#ffd25e"],
  ["#f9536b", "#7c3aed", "#fbbf24"],
  ["#06b6d4", "#3b82f6", "#a78bfa"],
  ["#10b981", "#0ea5e9", "#facc15"],
  ["#f97316", "#db2777", "#6366f1"],
  ["#e11d48", "#f59e0b", "#fb7185"],
  ["#8b5cf6", "#ec4899", "#f97316"],
  ["#14b8a6", "#84cc16", "#f59e0b"],
]

function hash(n: number): number {
  let x = (n + 0x9e3779b9) | 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return (x ^ (x >>> 16)) >>> 0
}

export function coverStyle(id: number): CSSProperties {
  const h = hash(id)
  const [a, b, c] = palettes[h % palettes.length]
  const x1 = 10 + (h % 50)
  const y1 = 10 + ((h >> 6) % 40)
  const x2 = 50 + ((h >> 12) % 45)
  const y2 = 45 + ((h >> 18) % 50)
  return {
    backgroundColor: a,
    backgroundImage: [
      `radial-gradient(at ${x1}% ${y1}%, ${c} 0px, transparent 55%)`,
      `radial-gradient(at ${x2}% ${y2}%, ${b} 0px, transparent 60%)`,
      `radial-gradient(at 100% 0%, ${b} 0px, transparent 45%)`,
      `linear-gradient(135deg, ${a}, ${b})`,
    ].join(","),
  }
}
