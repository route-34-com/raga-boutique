import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ArrowDown, ArrowUp, ArrowUpToLine, GripVertical, Save } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { ActionButton } from "@/components/common/ActionButton"
import { Photo } from "@/components/common/Photo"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { ApiError, put } from "@/lib/api"
import { cover, inr } from "@/lib/format"
import type { AdminProduct } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Shop order editor: drag rows, or use the arrows; the shop and the home page follow this order once saved. */
export function ReorderList({ products, onDone }: { products: AdminProduct[]; onDone: () => void }) {
  const qc = useQueryClient()
  const [order, setOrder] = useState(products)
  const [dragging, setDragging] = useState<number | null>(null)
  const changed = order.some((p, i) => p.id !== products[i]?.id)

  const move = (from: number, to: number) => setOrder((list) => {
    if (to < 0 || to >= list.length || from === to) return list
    const a = [...list]
    const [p] = a.splice(from, 1)
    a.splice(to, 0, p)
    return a
  })

  const save = useMutation({
    mutationFn: () => put("/api/admin/products/order", { ids: order.map((p) => p.id) }),
    onSuccess: () => {
      qc.setQueryData<AdminProduct[]>(["admin", "products"], order.map((p, i) => ({ ...p, sort: i })))
      qc.invalidateQueries({ queryKey: ["products"] })
      toast.success("Shop order saved.")
      onDone()
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Couldn't save the order."),
  })

  return (
    <section className="rounded-2xl border bg-card p-5 max-md:px-3">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[60ch] text-sm text-muted-foreground">Drag a piece by its handle, or use the arrows. This is the order on the shop and in "New in the edit" on the home page. Hidden pieces are faded.</p>
        <div className="flex gap-2">
          <Button variant="outline" className="h-10" onClick={onDone}>Cancel</Button>
          <ActionButton icon={Save} label="Save order" className="h-10 px-5" disabled={!changed || save.isPending} busy={save.isPending ? <Spinner /> : undefined} onClick={() => save.mutate()}>{save.isPending ? "Saving…" : "Save order"}</ActionButton>
        </div>
      </div>
      <ol className="divide-y">
        {order.map((p, i) => (
          <li key={p.id} draggable onDragStart={() => setDragging(i)} onDragEnd={() => setDragging(null)}
            onDragOver={(e) => { e.preventDefault(); if (dragging !== null && dragging !== i) { move(dragging, i); setDragging(i) } }}
            className={cn("flex items-center gap-2.5 py-2", !p.active && "opacity-55", dragging === i && "bg-[#fdf3e2]")}>
            <GripVertical className="size-5 shrink-0 cursor-grab text-muted-foreground max-md:hidden" aria-hidden />
            <span className="w-7 shrink-0 text-right text-xs font-bold tabular-nums text-muted-foreground">{i + 1}</span>
            <Photo src={cover(p)} tone={p.swatch} alt="" sizes="40px" className="h-[50px] w-10 shrink-0 rounded-md object-cover" />
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-sm">{p.name}</strong>
              <span className="text-xs text-muted-foreground">{inr(p.price)}{p.demo && " · Demo"}{!p.active && " · Hidden"}</span>
            </span>
            <Button size="icon" variant="ghost" aria-label={`Move ${p.name} to the top`} title="To the top" disabled={!i} onClick={() => move(i, 0)}><ArrowUpToLine /></Button>
            <Button size="icon" variant="ghost" aria-label={`Move ${p.name} up`} title="Up" disabled={!i} onClick={() => move(i, i - 1)}><ArrowUp /></Button>
            <Button size="icon" variant="ghost" aria-label={`Move ${p.name} down`} title="Down" disabled={i === order.length - 1} onClick={() => move(i, i + 1)}><ArrowDown /></Button>
          </li>
        ))}
      </ol>
    </section>
  )
}
