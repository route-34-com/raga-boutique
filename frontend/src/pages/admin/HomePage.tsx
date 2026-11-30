import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, ImagePlus, Plus, RotateCcw, Save, X } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { PageHead } from "@/components/admin/AdminLayout"
import { ActionButton } from "@/components/common/ActionButton"
import { PageLoader } from "@/components/common/PageLoader"
import { Photo } from "@/components/common/Photo"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { keys } from "@/hooks/queries"
import { ApiError, api, put } from "@/lib/api"
import { MOODS, cover, inr } from "@/lib/format"
import { uploadPhoto } from "@/lib/photos"
import type { AdminProduct, HomePicks } from "@/lib/types"
import { cn } from "@/lib/utils"

const BLANK: HomePicks = {
  just_in: [], edit: [], moods: {}, hero_image: "", hero_inset_image: "", hero_piece: null,
  feature_image: "", feature_piece: null, feature_eyebrow: "", feature_title: "", feature_accent: "", feature_body: "",
}
const fail = (e: unknown) => toast.error(e instanceof ApiError ? e.message : "Something went wrong.")

type Picker = { title: string; mood?: string; exclude?: number[]; onPick: (id: number) => void }

function PiecePicker({ picker, products, onClose }: { picker: Picker | null; products: AdminProduct[]; onClose: () => void }) {
  const [q, setQ] = useState("")
  const list = products.filter((p) => p.active && (!picker?.mood || p.mood === picker.mood) && !picker?.exclude?.includes(p.id)
    && (!q || `${p.name} ${p.raga}`.toLowerCase().includes(q.toLowerCase())))
  return (
    <Dialog open={!!picker} onOpenChange={(o) => { if (!o) { setQ(""); onClose() } }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{picker?.title}</DialogTitle>
          <DialogDescription>{picker?.mood ? `Only ${MOODS[picker.mood]?.label} pieces are listed. Change a piece's mood under Products to list it here.` : "Pieces showing on the store."}</DialogDescription>
        </DialogHeader>
        <Input autoFocus placeholder="Search by name or raga" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
          {list.map((p) => (
            <button key={p.id} type="button" onClick={() => { picker?.onPick(p.id); setQ(""); onClose() }}
              className="rounded-xl border bg-white p-1.5 text-left transition hover:border-rust hover:ring-2 hover:ring-rust/30">
              <Photo src={cover(p)} tone={p.swatch} alt="" sizes="140px" className="aspect-[4/5] w-full rounded-lg object-cover" />
              <span className="mt-1 block truncate text-xs font-semibold">{p.name}</span>
              <span className="text-[11px] text-muted-foreground">{inr(p.price)}{p.demo && " · Demo"}</span>
            </button>
          ))}
          {!list.length && <p className="col-span-full py-6 text-center text-sm text-muted-foreground">Nothing to pick.</p>}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function PhotoSlot({ label, hint, url, fallback, onChange }: { label: string; hint: string; url: string; fallback: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false)
  const pick = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try { onChange(await uploadPhoto(file)) } catch (e) { fail(e) } finally { setBusy(false) }
  }
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <div className="relative overflow-hidden rounded-xl border bg-sand">
        <Photo src={url || fallback} alt="" sizes="320px" className={cn("aspect-[4/3] w-full object-cover", busy && "opacity-40")} />
        {busy && <span className="absolute inset-0 grid place-items-center"><Spinner aria-label="Uploading" className="size-6" /></span>}
        {!url && <span className="absolute left-2 top-2 rounded-full bg-paper/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">Built-in photo</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant="outline" disabled={busy}>
          <label className="cursor-pointer"><ImagePlus />Upload new<input type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = "" }} /></label>
        </Button>
        {url && <Button type="button" size="sm" variant="ghost" onClick={() => onChange("")}><RotateCcw />Use built-in</Button>}
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  )
}

function PieceChip({ p, onRemove, onEarlier }: { p?: AdminProduct; onRemove: () => void; onEarlier?: () => void }) {
  return (
    <div className="relative w-[104px] shrink-0">
      <Photo src={p ? cover(p) : ""} tone={p?.swatch} alt="" sizes="104px" className={cn("aspect-[4/5] w-full rounded-lg object-cover", p && !p.active && "opacity-40")} />
      <span className="mt-1 block truncate text-[11px] font-semibold">{p ? p.name : "Deleted piece"}</span>
      {p && !p.active && <span className="block text-[10px] text-red-700">Hidden: skipped</span>}
      <button type="button" aria-label="Remove" onClick={onRemove} className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-paper/95 shadow"><X className="size-3.5" /></button>
      {onEarlier && <button type="button" aria-label="Move earlier" onClick={onEarlier} className="absolute left-1 top-1 grid size-6 place-items-center rounded-full bg-paper/95 shadow"><ArrowLeft className="size-3.5" /></button>}
    </div>
  )
}

export default function HomePage() {
  const qc = useQueryClient()
  const { data: saved } = useQuery({ queryKey: ["admin", "home"], queryFn: () => api<HomePicks>("/api/admin/home") })
  const { data: products = [] } = useQuery({ queryKey: ["admin", "products"], queryFn: () => api<AdminProduct[]>("/api/admin/products") })
  const [form, setForm] = useState<HomePicks>(BLANK)
  const [picker, setPicker] = useState<Picker | null>(null)
  useEffect(() => { if (saved) setForm({ ...BLANK, ...saved }) }, [saved])
  const byId = new Map(products.map((p) => [p.id, p]))
  const set = (patch: Partial<HomePicks>) => setForm((f) => ({ ...f, ...patch }))

  const save = useMutation({
    mutationFn: () => put<HomePicks>("/api/admin/home", form),
    onSuccess: (h) => { qc.setQueryData(["admin", "home"], h); qc.invalidateQueries({ queryKey: keys.settings }); toast.success("Home page saved.") },
    onError: fail,
  })

  const pieceList = (key: "just_in" | "edit", title: string, auto: string) => {
    const ids = form[key]
    return (
      <section className="rounded-2xl border bg-card p-5">
        <h3 className="mb-1 text-xl">{title}</h3>
        <p className="mb-4 text-sm text-muted-foreground">Pick up to 5, in the order shown. {ids.length ? "Remove them all to go back to automatic." : `Now automatic: ${auto}.`}</p>
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {ids.map((id, i) => (
            <PieceChip key={id} p={byId.get(id)} onRemove={() => set({ [key]: ids.filter((x) => x !== id) })}
              onEarlier={i ? () => { const a = [...ids];[a[i - 1], a[i]] = [a[i], a[i - 1]]; set({ [key]: a }) } : undefined} />
          ))}
          {ids.length < 5 && (
            <button type="button" onClick={() => setPicker({ title: `Add to ${title}`, exclude: ids, onPick: (id) => setForm((f) => ({ ...f, [key]: [...f[key], id] })) })}
              className="grid aspect-[4/5] w-[104px] shrink-0 place-items-center rounded-lg border-[1.5px] border-dashed border-[#d2bfa6] text-xs font-bold text-rust hover:bg-[#fdf3e2]">
              <span className="flex flex-col items-center gap-1"><Plus className="size-5" />Add piece</span>
            </button>
          )}
        </div>
      </section>
    )
  }

  const pieceLink = (key: "hero_piece" | "feature_piece", label: string) => {
    const p = form[key] ? byId.get(form[key]!) : undefined
    return (
      <div className="grid gap-1.5">
        <Label>{label}</Label>
        <div className="flex items-center gap-2.5">
          {p && <Photo src={cover(p)} tone={p.swatch} alt="" sizes="44px" className="h-[55px] w-11 rounded-lg object-cover" />}
          <span className="min-w-0 flex-1 truncate text-sm">{p ? p.name : form[key] ? "Deleted piece" : "Built-in choice"}</span>
          <Button type="button" size="sm" variant="outline" onClick={() => setPicker({ title: label, onPick: (id) => set({ [key]: id }) })}>Choose</Button>
          {form[key] && <Button type="button" size="sm" variant="ghost" aria-label="Clear" onClick={() => set({ [key]: null })}><X /></Button>}
        </div>
      </div>
    )
  }

  if (!saved) return <PageLoader />
  return (
    <>
      <div className="sticky top-0 z-20 -mx-4 -mt-6 bg-[#f5f0e8] px-4 pt-6 md:-mx-10 md:-mt-8 md:px-10 md:pt-8">
        <PageHead eyebrow="Store" title="Home page">
          <Button asChild variant="outline" className="h-10"><a href="/" target="_blank" rel="noreferrer">View home page</a></Button>
          <ActionButton type="button" onClick={() => save.mutate()} className="h-10 px-5" icon={Save} label="Save home page" disabled={save.isPending} busy={save.isPending ? <Spinner /> : undefined}>{save.isPending ? "Saving…" : "Save home page"}</ActionButton>
        </PageHead>
      </div>
      <p className="mb-4 max-w-[70ch] text-sm text-muted-foreground">Choose the photos and pieces on the home page. Anything left empty uses the built-in photo or follows the shop order. Hidden pieces are skipped. Press <strong>Save home page</strong> when done.</p>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border bg-card p-5 xl:col-span-2">
          <h3 className="mb-4 text-xl">Top banner</h3>
          <div className="grid gap-5 md:grid-cols-3">
            <PhotoSlot label="Main photo" hint="The large arched photo. Portrait photos work best." url={form.hero_image} fallback="/brand/hero-marigold.webp" onChange={(u) => set({ hero_image: u })} />
            <PhotoSlot label="Small photo" hint="The small framed photo at the bottom left." url={form.hero_inset_image} fallback="/brand/peach-bhairavi.webp" onChange={(u) => set({ hero_inset_image: u })} />
            <div className="grid content-start gap-2">
              {pieceLink("hero_piece", "Piece on the price tag")}
              <p className="text-xs text-muted-foreground">The small tag on the banner shows this piece's name and price, and opens it.</p>
            </div>
          </div>
        </section>

        {pieceList("just_in", "Just in", "the newest sarees and lehengas")}
        {pieceList("edit", "New in the edit", "the first pieces in the shop order")}

        <section className="rounded-2xl border bg-card p-5 xl:col-span-2">
          <h3 className="mb-1 text-xl">Shop by mood</h3>
          <p className="mb-4 text-sm text-muted-foreground">The photo on each mood tile. Automatic uses the first piece of that mood in the shop order.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Object.entries(MOODS).map(([k, m]) => {
              const id = form.moods[k]
              const p = (id && byId.get(id)) || products.find((x) => x.active && x.mood === k)
              return (
                <div key={k} className="grid gap-1.5">
                  <div className="relative overflow-hidden rounded-t-[60px] rounded-b-xl bg-sand">
                    <Photo src={p ? cover(p) : ""} tone={p?.swatch} alt="" sizes="160px" className="aspect-[3/4.4] w-full object-cover" />
                    <span className="absolute bottom-2 left-2 rounded-full bg-paper/95 px-2 py-0.5 text-xs font-bold">{m.label}</span>
                  </div>
                  <span className="truncate text-[11px] text-muted-foreground">{id ? p?.name ?? "Deleted piece" : "Automatic"}</span>
                  <div className="flex gap-1">
                    <Button type="button" size="sm" variant="outline" className="flex-1" onClick={() => setPicker({ title: `${m.label} tile`, mood: k, onPick: (pid) => setForm((f) => ({ ...f, moods: { ...f.moods, [k]: pid } })) })}>Choose</Button>
                    {id && <Button type="button" size="sm" variant="ghost" aria-label="Back to automatic" onClick={() => { const rest = { ...form.moods }; delete rest[k]; set({ moods: rest }) }}><RotateCcw /></Button>}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5 xl:col-span-2">
          <h3 className="mb-1 text-xl">Featured story</h3>
          <p className="mb-4 text-sm text-muted-foreground">The large photo with a short story further down the page. Empty fields keep the built-in text.</p>
          <div className="grid gap-5 md:grid-cols-[320px_1fr]">
            <PhotoSlot label="Photo" hint="Landscape or square photos work best." url={form.feature_image} fallback="/brand/hero-peach.webp" onChange={(u) => set({ feature_image: u })} />
            <div className="grid content-start gap-3.5">
              <div className="grid gap-1.5"><Label htmlFor="f-eyebrow">Small heading</Label><Input id="f-eyebrow" value={form.feature_eyebrow} placeholder="Raag Bhairavi" onChange={(e) => set({ feature_eyebrow: e.target.value })} /></div>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="grid gap-1.5"><Label htmlFor="f-title">Title, first line</Label><Input id="f-title" value={form.feature_title} placeholder="Soft light," onChange={(e) => set({ feature_title: e.target.value })} /></div>
                <div className="grid gap-1.5"><Label htmlFor="f-accent">Title, second line (in colour)</Label><Input id="f-accent" value={form.feature_accent} placeholder="quiet gold." onChange={(e) => set({ feature_accent: e.target.value })} /></div>
              </div>
              <div className="grid gap-1.5"><Label htmlFor="f-body">Story</Label><Textarea id="f-body" rows={3} maxLength={400} value={form.feature_body} placeholder="Blush tissue silk with a zari border that catches the morning rather than demanding it." onChange={(e) => set({ feature_body: e.target.value })} /></div>
              {pieceLink("feature_piece", "Piece the button opens")}
            </div>
          </div>
        </section>
      </div>
      <PiecePicker picker={picker} products={products} onClose={() => setPicker(null)} />
    </>
  )
}
