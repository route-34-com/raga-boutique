import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowUpDown, Minus, Pencil, Plus } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { PageHead } from "@/components/admin/AdminLayout"
import { ProductSheet } from "@/components/admin/ProductSheet"
import { ReorderList } from "@/components/admin/ReorderList"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ApiError, api, patch, post } from "@/lib/api"
import { MOODS, ONE_SIZE, cover, inr } from "@/lib/format"
import type { AdminCategory, AdminProduct } from "@/lib/types"
import { cn } from "@/lib/utils"
import { Photo } from "@/components/common/Photo"
import { ExportButton } from "@/components/common/ExportButton"
import { ActionButton } from "@/components/common/ActionButton"
import { PageLoader } from "@/components/common/PageLoader"

export default function Products() {
  const qc = useQueryClient()
  const { data: products } = useQuery({ queryKey: ["admin", "products"], queryFn: () => api<AdminProduct[]>("/api/admin/products") })
  const { data: cats = [] } = useQuery({ queryKey: ["admin", "categories"], queryFn: () => api<AdminCategory[]>("/api/admin/categories") })
  const { data: settings } = useQuery({ queryKey: ["admin", "settings"], queryFn: () => api<{ low_stock_at: number }>("/api/admin/settings") })
  const [cat, setCat] = useState("all")
  const [q, setQ] = useState("")
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(null)
  const [ordering, setOrdering] = useState(false)
  const low = settings?.low_stock_at ?? 2

  const refresh = (p: AdminProduct) => {
    qc.setQueryData<AdminProduct[]>(["admin", "products"], (list) => list?.map((x) => (x.id === p.id ? p : x)))
    qc.invalidateQueries({ queryKey: ["products"] })
    qc.invalidateQueries({ queryKey: ["admin", "dashboard"] })
  }
  const stock = useMutation({
    mutationFn: ({ id, size, delta }: { id: number; size: string; delta: number }) => post<AdminProduct>(`/api/admin/products/${id}/stock`, { size, delta }),
    onSuccess: refresh,
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Couldn't update stock."),
  })
  const active = useMutation({
    mutationFn: ({ id, on }: { id: number; on: boolean }) => patch<AdminProduct>(`/api/admin/products/${id}/active`, { active: on }),
    onSuccess: (p) => { refresh(p); toast(p.active ? "Now showing on store." : "Hidden from store.") },
  })

  const steppers = (p: AdminProduct, big = false) => (
    <div className="flex max-w-[330px] flex-wrap gap-1.5">
      {p.variants.map((v) => (
        <div key={v.size} className={cn("inline-flex items-center rounded-lg border bg-white", big ? "h-10" : "h-8",
          v.stock === 0 ? "border-red-200 bg-red-50" : v.stock <= low && "border-[#e7b9a3] bg-[#fff5ef]")}>
          {v.size !== ONE_SIZE && <span className="pl-2.5 pr-1 text-[11px] font-bold text-muted-foreground">{v.size}</span>}
          <button aria-label={`Remove one ${v.size}`} disabled={!v.stock || stock.isPending} className={cn("grid h-full place-items-center disabled:opacity-25", big ? "w-10" : "w-7")} onClick={() => stock.mutate({ id: p.id, size: v.size, delta: -1 })}><Minus className="size-3" /></button>
          <span className="min-w-5 text-center font-bold tabular-nums">{v.stock}</span>
          <button aria-label={`Add one ${v.size}`} disabled={stock.isPending} className={cn("grid h-full place-items-center", big ? "w-10" : "w-7")} onClick={() => stock.mutate({ id: p.id, size: v.size, delta: 1 })}><Plus className="size-3" /></button>
        </div>
      ))}
    </div>
  )

  const list = (products ?? []).filter((p) => (cat === "all" || p.category_id === cat) && (!q || `${p.code} ${p.name} ${p.raga}`.toLowerCase().includes(q.toLowerCase())))

  if (!products) return <PageLoader />
  return (
    <>
      <PageHead eyebrow="Catalog" title="Products">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or code" className="h-10 w-full bg-card sm:w-56" />
        <Button variant="outline" className="h-10" onClick={() => setOrdering(true)} disabled={ordering}><ArrowUpDown />Reorder</Button>
        <ActionButton icon={Plus} label="Add product" className="h-10 px-4" onClick={() => setEditing("new")} />
        <ExportButton file={`Raga-Stock-${new Date().toISOString().slice(0, 10)}`} sheet={() => ({
          name: "Stock", header: ["Code", "Piece", "Raga", "Category", "Price (₹)", "MRP (₹)", "Stock by size", "Total stock", "On store"],
          rows: list.map((p) => [p.code, p.name, p.raga, cats.find((c) => c.id === p.category_id)?.name ?? p.category_id, p.price, p.mrp ?? "",
            p.variants.map((v) => (v.size === "ONE" ? String(v.stock) : `${v.size}: ${v.stock}`)).join(" · "), p.total_stock, p.active ? "Yes" : "No"]),
        })} />
      </PageHead>
      {ordering ? <ReorderList products={products} onDone={() => setOrdering(false)} /> : <>
      <div className="mb-3.5 flex flex-wrap gap-1.5">
        {[{ id: "all", name: "All", n: products?.length ?? 0 }, ...cats.map((c) => ({ id: c.id, name: c.name, n: c.products }))].map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)} className={cn("rounded-full border px-3.5 py-1.5 text-[13px] font-semibold", cat === c.id ? "border-cocoa bg-cocoa text-white" : "bg-card")}>
            {c.name} <span className={cat === c.id ? "text-sand" : "text-muted-foreground"}>{c.n}</span>
          </button>
        ))}
      </div>
      <section className="overflow-x-auto rounded-2xl border bg-card p-5 max-md:px-4 max-md:py-1">
        {!list.length ? <p className="py-6 text-center text-muted-foreground">No products yet. Add your first one.</p> : <>
          <ul className="divide-y md:hidden">
            {list.map((p) => (
              <li key={p.id} className={cn("py-3", !p.active && "opacity-55")}>
                <div className="flex items-center gap-3">
                  <button type="button" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <Photo src={cover(p)} tone={p.swatch} alt="" className="h-[55px] w-11 shrink-0 rounded-lg object-cover" />
                    <span className="min-w-0">
                      <strong className="block leading-snug">{p.name}{p.demo && <DemoTag />}</strong>
                      <span className="text-xs text-muted-foreground">{cats.find((c) => c.id === p.category_id)?.name ?? "—"} · {inr(p.price)}</span>
                    </span>
                  </button>
                  <Switch checked={p.active} aria-label="Show on store" onCheckedChange={(on) => active.mutate({ id: p.id, on })} />
                  <Button size="icon" variant="outline" aria-label={`Edit ${p.name}`} title="Edit" className="size-10 shrink-0" onClick={() => setEditing(p)}><Pencil /></Button>
                </div>
                <div className="mt-2.5 pl-14">{steppers(p, true)}</div>
              </li>
            ))}
          </ul>
          <div className="max-md:hidden"><Table className="min-w-[860px]">
            <TableHeader><TableRow>{["Product", "Category", "Price", "Stock", "On store", ""].map((h) => <TableHead key={h} className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {list.map((p) => (
                <TableRow key={p.id} className={cn(!p.active && "opacity-55")}>
                  <TableCell><div className="flex items-center gap-3"><Photo src={cover(p)} tone={p.swatch} alt="" className="h-[55px] w-11 rounded-lg object-cover" />
                    <div><strong className="whitespace-normal">{p.name}</strong>{p.demo && <DemoTag />}<br /><span className="text-xs text-muted-foreground"><span className="font-mono font-semibold text-foreground/80">{p.code}</span> · {p.raga ? `Raag ${p.raga} · ` : ""}{MOODS[p.mood]?.label ?? "—"}</span></div></div></TableCell>
                  <TableCell>{cats.find((c) => c.id === p.category_id)?.name ?? "—"}</TableCell>
                  <TableCell>{inr(p.price)}{p.mrp && p.mrp > p.price && <><br /><s className="text-xs text-muted-foreground">{inr(p.mrp)}</s></>}</TableCell>
                  <TableCell>{steppers(p)}</TableCell>
                  <TableCell><Switch checked={p.active} aria-label="Show on store" onCheckedChange={(on) => active.mutate({ id: p.id, on })} /></TableCell>
                  <TableCell><Button size="sm" variant="outline" onClick={() => setEditing(p)}><Pencil />Edit</Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table></div>
        </>}
      </section>
      </>}
      {editing && <ProductSheet key={editing === "new" ? "new" : editing.id} product={editing === "new" ? null : editing} isNew={editing === "new"} onClose={() => setEditing(null)} />}
    </>
  )
}

const DemoTag = () => <span title="Starter piece with a sample photo; hidden when Settings → Show demo data is off" className="ml-2 inline-block rounded-full bg-[#fdf3e2] px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wider text-rust">Demo</span>
