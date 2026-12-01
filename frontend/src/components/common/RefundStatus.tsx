import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api"
import { fmtDate, inr } from "@/lib/format"
import { cn } from "@/lib/utils"

type Refund = { id: string; amount: number; status: "pending" | "processed" | "failed" | string; created_at: string | null; reference: string }
type Status = { available: boolean; refunds: Refund[] }
type Step = { title: string; note: string; state: "done" | "now" | "next" | "failed" }

const WORKING_DAYS = 7

function addWorkingDays(from: Date, days: number) {
  const d = new Date(from)
  while (days > 0) {
    d.setDate(d.getDate() + 1)
    if (d.getDay() !== 0 && d.getDay() !== 6) days--
  }
  return d
}

const dayName = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })

function steps(r: Refund, side: "store" | "admin"): Step[] {
  const started = r.created_at ? new Date(r.created_at) : null
  const due = started ? addWorkingDays(started, WORKING_DAYS) : null
  const arrived = r.status === "processed" && !!due && due.getTime() < Date.now()
  const sent: Step =
    r.status === "processed" ? { title: "Refund sent", note: "Razorpay sent the money back to the bank.", state: "done" }
      : r.status === "failed" ? {
        title: "Refund failed",
        note: side === "admin" ? "Razorpay couldn't complete it. Check Razorpay → Refunds, or refund the customer directly." : "We're sorting this out and will contact you on WhatsApp.",
        state: "failed",
      }
      : { title: "Being processed", note: "Razorpay is sending the money back.", state: "now" }
  return [
    { title: "Refund started", note: started ? fmtDate(r.created_at!, true) : "", state: "done" },
    sent,
    {
      title: arrived ? "Should be in the account" : "Credited to the account",
      note: r.status === "failed" ? "" : arrived
        ? `Expected by ${dayName(due!)}. If it isn't there, ${side === "admin" ? "give the customer the bank reference to ask their bank." : "ask your bank with the reference below, or WhatsApp us."}`
        : `Back to the original UPI, card or bank account${due ? `, expected by ${dayName(due)}` : " within 5–7 working days"}.`,
      state: r.status === "failed" ? "next" : arrived ? "done" : r.status === "processed" ? "now" : "next",
    },
  ]
}

const DOT = {
  done: "border-[#0f8a5f] bg-[#0f8a5f]",
  now: "border-[#b7791f] bg-background ring-4 ring-[#b7791f]/20",
  next: "border-muted-foreground/40 bg-background",
  failed: "border-destructive bg-destructive",
} as const

/** Live refund status from the payment gateway, shown as steps like a delivery tracker. */
export function RefundStatus({ path, side }: { path: string; side: "store" | "admin" }) {
  const { data, isLoading } = useQuery({ queryKey: ["refund", path], queryFn: () => api<Status>(path), staleTime: 60_000 })
  if (isLoading) return <p className="text-sm text-muted-foreground">Checking refund…</p>
  if (!data?.available) return <p className="text-sm text-muted-foreground">Refund started. Its latest status couldn't be loaded just now; try again in a minute.</p>
  if (!data.refunds.length) return null
  return (
    <div className="space-y-3">
      {data.refunds.map((r) => (
        <div key={r.id} className="rounded-xl border bg-background/60 p-4 text-sm">
          <p className="mb-3 font-semibold">Refund{r.amount > 0 && ` of ${inr(r.amount)}`}</p>
          <ol>
            {steps(r, side).map((s, i, all) => (
              <li key={s.title} className="relative flex gap-3 pb-4 last:pb-0">
                {i < all.length - 1 && <span className={cn("absolute left-[5px] top-4 h-full w-0.5", s.state === "done" ? "bg-[#0f8a5f]" : "bg-border")} />}
                <span className={cn("relative mt-1 size-3 shrink-0 rounded-full border-2", DOT[s.state])} />
                <div>
                  <p className={cn("font-medium", s.state === "next" && "text-muted-foreground", s.state === "failed" && "text-destructive")}>{s.title}</p>
                  {s.note && <p className="text-muted-foreground">{s.note}</p>}
                </div>
              </li>
            ))}
          </ol>
          {r.reference && <p className="mt-3 border-t pt-2 text-muted-foreground">Bank reference: <span className="font-mono text-foreground">{r.reference}</span></p>}
          {side === "admin" && <p className="mt-1 font-mono text-xs text-muted-foreground">{r.id}</p>}
        </div>
      ))}
    </div>
  )
}
