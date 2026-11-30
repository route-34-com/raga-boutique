import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ImagePlus, RotateCcw, Save, X } from "lucide-react"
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
import { TEXT, type TextKey, useHomeLayout } from "@/lib/home"
import { uploadPhoto } from "@/lib/photos"
import type { AdminCategory, AdminProduct, HomePicks, Product } from "@/lib/types"
import { cn } from "@/lib/utils"

const BLANK: HomePicks = {
  just_in: [], edit: [], band: [], band_category: "", moods: {}, hero_image: "", hero_inset_image: "", hero_piece: null,
  feature_image: "", feature_piece: null, text: {},
}
const fail = (e: unknown) => toast.error(e instanceof ApiError ? e.message : "Something went wrong.")

type Picker = { title: string; mood?: string; category?: string; onPick: (id: number) => void }
type Slots = "just_in" | "edit" | "band"

function PiecePicker({ picker, products, onClose }: { picker: Picker | null; products: AdminProduct[]; onClose: () => void }) {
  const [q, setQ] = useState("")
  const list = products.filter((p) => p.active && (!picker?.mood || p.mood === picker.mood) && (!picker?.category || p.category_id === picker.category)
    && (!q || `${p.name} ${p.raga}`.toLowerCase().includes(q.toLowerCase())))
  const close = () => { setQ(""); onClose() }
  return (
    <Dialog open={!!picker} onOpenChange={(o) => { if (!o) close() }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{picker?.title}</DialogTitle>
          <DialogDescription>{picker?.mood ? `Only ${MOODS[picker.mood]?.label} pieces are listed. Change a piece's mood under Products to list it here.` : "Pieces showing on the store."}</DialogDescription>
        </DialogHeader>
        <Input autoFocus placeholder="Search by name or raga" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
          {list.map((p) => (
            <button key={p.id} type="button" onClick={() => { picker?.onPick(p.id); close() }}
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
    <div className="grid content-start gap-2">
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

function Tile({ p, pinned, arch, label, onChoose, onReset }: { p?: Product; pinned: boolean; arch?: boolean; label?: string; onChoose: () => void; onReset: () => void }) {
  return (
    <div className="grid content-start gap-1.5">
      <div className={cn("relative overflow-hidden bg-sand", arch ? "rounded-t-[60px] rounded-b-xl" : "rounded-xl")}>
        <Photo src={p ? cover(p) : ""} tone={p?.swatch} alt="" sizes="180px" className={cn("w-full object-cover", arch ? "aspect-[3/4.4]" : "aspect-[4/5]")} />
        {label && <span className="absolute bottom-2 left-2 rounded-full bg-paper/95 px-2 py-0.5 text-xs font-bold">{label}</span>}
      </div>
      <span className="truncate text-xs font-semibold">{p?.name ?? "Nothing to show"}</span>
      <span className={cn("text-[11px]", pinned ? "font-bold text-rust" : "text-muted-foreground")}>{pinned ? "Chosen" : "Automatic"}</span>
      <div className="flex gap-1">
        <Button type="button" size="sm" variant="outline" className="flex-1" onClick={onChoose}>Choose</Button>
        {pinned && <Button type="button" size="sm" variant="ghost" aria-label="Back to automatic" title="Back to automatic" onClick={onReset}><RotateCcw /></Button>}
      </div>
    </div>
  )
}

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h3 className="mb-1 text-xl">{title}</h3>
      <p className="mb-4 max-w-[80ch] text-sm text-muted-foreground">{note}</p>
      <div className="grid gap-5">{children}</div>
    </section>
  )
}

export default function HomePage() {
  const qc = useQueryClient()
  const { data: saved } = useQuery({ queryKey: ["admin", "home"], queryFn: () => api<HomePicks>("/api/admin/home") })
  const { data: products = [] } = useQuery({ queryKey: ["admin", "products"], queryFn: () => api<AdminProduct[]>("/api/admin/products") })
  const { data: cats = [] } = useQuery({ queryKey: ["admin", "categories"], queryFn: () => api<AdminCategory[]>("/api/admin/categories") })
  const [form, setForm] = useState<HomePicks>(BLANK)
  const [picker, setPicker] = useState<Picker | null>(null)
  useEffect(() => { if (saved) setForm({ ...BLANK, ...saved }) }, [saved])
  const layout = useHomeLayout(form)
  const byId = new Map(products.map((p) => [p.id, p]))
  const set = (patch: Partial<HomePicks>) => setForm((f) => ({ ...f, ...patch }))

  const save = useMutation({
    mutationFn: () => put<HomePicks>("/api/admin/home", form),
    onSuccess: (h) => { qc.setQueryData(["admin", "home"], h); qc.invalidateQueries({ queryKey: keys.settings }); toast.success("Home page saved.") },
    onError: fail,
  })

  const text = (k: TextKey, label: string, multiline = false, placeholder: string = TEXT[k]) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`t-${k}`}>{label}</Label>
      {multiline
        ? <Textarea id={`t-${k}`} rows={3} maxLength={400} value={form.text[k] ?? ""} placeholder={placeholder} onChange={(e) => set({ text: { ...form.text, [k]: e.target.value } })} />
        : <Input id={`t-${k}`} maxLength={400} value={form.text[k] ?? ""} placeholder={placeholder} onChange={(e) => set({ text: { ...form.text, [k]: e.target.value } })} />}
    </div>
  )

  const setSlot = (key: Slots, i: number, id: number | null) => setForm((f) => {
    const a = Array.from({ length: 5 }, (_, j) => f[key][j] ?? null)
    a[i] = id
    while (a.length && a[a.length - 1] === null) a.pop()
    return { ...f, [key]: a }
  })

  const slotRow = (key: Slots, row: { piece: Product; pinned: boolean }[], title: string, category?: string) => (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {Array.from({ length: 5 }, (_, i) => {
        const pinnedId = form[key][i]
        const entry = pinnedId ? { piece: byId.get(pinnedId), pinned: true } : row[i]
        return <Tile key={i} p={entry?.piece} pinned={!!pinnedId} label={String(i + 1)}
          onChoose={() => setPicker({ title: `${title}: tile ${i + 1}`, category, onPick: (id) => setSlot(key, i, id) })}
          onReset={() => setSlot(key, i, null)} />
      })}
    </div>
  )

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
  const bandCat = form.band_category || "lehengas"
  const bandName = cats.find((c) => c.id === bandCat)?.name ?? bandCat
  return (
    <>
      <div className="sticky top-0 z-20 -mx-4 -mt-6 bg-[#f5f0e8] px-4 pt-6 md:-mx-10 md:-mt-8 md:px-10 md:pt-8">
        <PageHead eyebrow="Store" title="Home page">
          <Button asChild variant="outline" className="h-10"><a href="/" target="_blank" rel="noreferrer">View home page</a></Button>
          <ActionButton type="button" onClick={() => save.mutate()} className="h-10 px-5" icon={Save} label="Save home page" disabled={save.isPending} busy={save.isPending ? <Spinner /> : undefined}>{save.isPending ? "Saving…" : "Save home page"}</ActionButton>
        </PageHead>
      </div>
      <p className="mb-4 max-w-[80ch] text-sm text-muted-foreground">Sections are in the same order as on the home page. Tiles marked <strong>Automatic</strong> follow the shop order; press <strong>Choose</strong> to pin a piece. Empty text boxes keep the text shown in grey. Hidden pieces are skipped. Press <strong>Save home page</strong> when done.</p>
      <div className="grid gap-4">
        <Section title="Top banner" note="The first thing shoppers see: the big heading, two photos and the price tag.">
          <div className="grid gap-5 md:grid-cols-3">
            <PhotoSlot label="Main photo" hint="The large arched photo. Portrait photos work best." url={form.hero_image} fallback="/brand/hero-marigold.webp" onChange={(u) => set({ hero_image: u })} />
            <PhotoSlot label="Small photo" hint="The small framed photo at the bottom left." url={form.hero_inset_image} fallback="/brand/peach-bhairavi.webp" onChange={(u) => set({ hero_inset_image: u })} />
            <div className="grid content-start gap-2">
              {pieceLink("hero_piece", "Piece on the price tag")}
              <p className="text-xs text-muted-foreground">The small tag on the banner shows this piece's name and price, and opens it.</p>
            </div>
          </div>
          <div className="grid gap-3.5 md:grid-cols-3">
            {text("hero_eyebrow", "Small heading")}
            {text("hero_line1", "Big heading, first line")}
            <div className="grid grid-cols-2 gap-2">{text("hero_line2", "Second line")}{text("hero_accent", "In colour")}</div>
          </div>
          {text("hero_body", "Paragraph", true)}
          <div className="grid gap-3.5 md:grid-cols-[1fr_2fr]">
            {text("hero_button", "Button")}
            {text("hero_points", "Points under the buttons (separate with ·)")}
          </div>
        </Section>

        <Section title="Just in" note="The five small squares under the banner (on large screens). Automatic shows the newest pieces.">
          {slotRow("just_in", layout.justIn, "Just in")}
          <div className="grid gap-3.5 sm:grid-cols-2">{text("just_in_title", "Heading")}{text("just_in_link", "Link")}</div>
        </Section>

        <Section title="Shop by mood" note="One tile per mood. Automatic uses the first piece of that mood in the shop order.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {layout.moods.map(({ key, mood, piece, pinned }) => (
              <Tile key={key} arch p={piece} pinned={pinned} label={mood.label}
                onChoose={() => setPicker({ title: `${mood.label} tile`, mood: key, onPick: (pid) => setForm((f) => ({ ...f, moods: { ...f.moods, [key]: pid } })) })}
                onReset={() => { const rest = { ...form.moods }; delete rest[key]; set({ moods: rest }) }} />
            ))}
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">{text("mood_eyebrow", "Small heading")}{text("mood_title", "Heading")}</div>
          {text("mood_body", "Paragraph", true)}
        </Section>

        <Section title="The collection" note="The row of product cards. Automatic shows the first pieces in the shop order (Products → Reorder).">
          {slotRow("edit", layout.edit, "The collection")}
          <div className="grid gap-3.5 sm:grid-cols-3">{text("edit_eyebrow", "Small heading")}{text("edit_title", "Heading")}{text("edit_link", "Link")}</div>
        </Section>

        <Section title="Featured story" note="The large photo with a short story (now Raag Bhairavi).">
          <div className="grid gap-5 md:grid-cols-[320px_1fr]">
            <PhotoSlot label="Photo" hint="Landscape or square photos work best." url={form.feature_image} fallback="/brand/hero-peach.webp" onChange={(u) => set({ feature_image: u })} />
            <div className="grid content-start gap-3.5">
              {text("feature_eyebrow", "Small heading")}
              <div className="grid gap-3.5 sm:grid-cols-2">{text("feature_title", "Title, first line")}{text("feature_accent", "Title, second line (in colour)")}</div>
              {text("feature_body", "Story", true)}
              <div className="grid gap-3.5 sm:grid-cols-2">{text("feature_button", "Button")}{pieceLink("feature_piece", "Piece the button opens")}</div>
            </div>
          </div>
        </Section>

        <Section title="Our promises" note="The four boxes under the featured story.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {([1, 2, 3, 4] as const).map((n) => <div key={n} className="grid content-start gap-2">{text(`s${n}_title`, `Box ${n}: title`)}{text(`s${n}_body`, "Text", true)}</div>)}
          </div>
        </Section>

        <Section title={`Last row: ${bandName}`} note="Product cards from one category. Choose the category, then pin pieces or leave them automatic.">
          <div className="grid gap-1.5 sm:max-w-xs">
            <Label htmlFor="band-cat">Category</Label>
            <select id="band-cat" value={bandCat} onChange={(e) => set({ band_category: e.target.value === "lehengas" ? "" : e.target.value, band: [] })}
              className="h-9 rounded-lg border bg-white px-2.5 text-sm">
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {slotRow("band", layout.band, bandName, bandCat)}
          <div className="grid gap-3.5 sm:grid-cols-3">
            {text("band_eyebrow", "Small heading", false, bandCat === "lehengas" ? TEXT.band_eyebrow : bandName)}
            {text("band_title", "Heading")}
            {text("band_link", "Link", false, bandCat === "lehengas" ? TEXT.band_link : `See all ${bandName.toLowerCase()}`)}
          </div>
        </Section>
      </div>
      <PiecePicker picker={picker} products={products} onClose={() => setPicker(null)} />
    </>
  )
}
