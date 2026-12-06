import type { ReactNode } from "react"
import { QRCodeSVG } from "qrcode.react"
import { CheckCircle2 } from "lucide-react"

/** Split-screen frame for sign in / sign up: brand panel on the left, form on the right. */
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="bg-card mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border shadow-2xl shadow-black/[0.06] lg:grid-cols-2">
      <div className="relative isolate hidden overflow-hidden p-10 text-white lg:flex lg:flex-col">
        <div className="from-primary to-brand-2 absolute inset-0 -z-20 bg-gradient-to-br" />
        <div className="animate-float absolute -top-20 -right-20 -z-10 size-80 rounded-full bg-amber-300/50 blur-3xl" />
        <div className="grain absolute inset-0 -z-10" />

        <p className="font-display text-3xl leading-tight font-bold">
          Your ticket is
          <br />
          already in your pocket.
        </p>
        <p className="mt-3 max-w-xs text-white/80">Book, carry and scan — no printing, no queues, no paper.</p>

        {/* Floating mini ticket */}
        <div className="mt-auto ml-auto w-60 rotate-[-6deg] rounded-3xl bg-white p-4 text-zinc-900 shadow-2xl transition-transform duration-500 hover:rotate-0">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-widest text-zinc-500 uppercase">
            <span>Admit one</span>
            <span className="flex items-center gap-1 text-emerald-600">
              <CheckCircle2 className="size-3" /> Valid
            </span>
          </div>
          <div className="font-display mt-1 font-bold">Sunset Rooftop Sessions</div>
          <div className="mt-3 rounded-xl border p-2">
            <QRCodeSVG value="eventsun-demo-ticket" size={196} className="h-auto w-full" />
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-center p-8 sm:p-12">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-muted-foreground mt-2 mb-8">{subtitle}</p>
        {children}
      </div>
    </div>
  )
}
