import { Crown, RotateCcw } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Checkbox } from "@/components/ui/checkbox"
import { Slider } from "@/components/ui/slider"
import { GROUPS, PRICE_PICKS, activeCount, countFor, parseRange, type Selection } from "@/lib/filters"
import type { Category, Product } from "@/lib/types"
import { cn } from "@/lib/utils"

type Props = {
  products: Product[]
  selection: Selection
  onChange: (sel: Selection) => void
  categories: Category[]
  category?: string
  categoryHref: (id?: string) => string
}

export function FilterPanel({ products, selection, onChange, categories, category, categoryHref }: Props) {
  const toggle = (key: string, value: string, single?: boolean) => {
    const cur = selection[key] ?? []
    const next = cur.includes(value) ? cur.filter((v) => v !== value) : single ? [value] : [...cur, value]
    onChange({ ...selection, [key]: next })
  }
  const groups = GROUPS.map((g) => ({ g, options: g.options(products) })).filter(({ options }) => options.length > 0)
  const open = ["category", "size", "price", ...GROUPS.filter((g) => selection[g.key]?.length).map((g) => g.key)]
  const row = "flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-left text-sm hover:text-rust"

  return (
    <div>
      <div className="mb-1 flex items-center justify-between border-b pb-4">
        <h2 className="font-sans text-lg font-bold">Filters</h2>
        <button type="button" onClick={() => onChange({})} disabled={!activeCount(selection)}
          className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium text-cocoa transition hover:border-cocoa disabled:opacity-40">
          Reset <RotateCcw className="size-3.5" />
        </button>
      </div>
      <Accordion type="multiple" defaultValue={open}>
        <AccordionItem value="category">
          <AccordionTrigger className="py-3.5 text-[15px] font-medium hover:no-underline">Category</AccordionTrigger>
          <AccordionContent className="!h-auto pb-3 [&_a]:!no-underline">
            {[{ id: undefined, name: "All" }, ...categories].map((c) => (
              <Link key={c.id ?? "all"} to={categoryHref(c.id)} className={cn(row, category === c.id && "font-semibold text-rust")}>
                <span className={cn("size-2 rounded-full", category === c.id ? "bg-rust" : "bg-border")} />{c.name}
              </Link>
            ))}
          </AccordionContent>
        </AccordionItem>
        {groups.map(({ g, options }) => (
          <AccordionItem key={g.key} value={g.key}>
            <AccordionTrigger className="py-3.5 text-[15px] font-medium hover:no-underline">
              <span>{g.label}{selection[g.key]?.length ? <span className="ml-2 rounded-full bg-cocoa px-1.5 py-0.5 text-[11px] text-background">{selection[g.key].length}</span> : null}</span>
            </AccordionTrigger>
            <AccordionContent className="!h-auto pb-3">
              {g.key === "price" ? <PriceRange products={products} selection={selection} onChange={onChange} /> : g.key === "size" ? (
                <div className="flex flex-wrap gap-2 px-1 pt-1">
                  {options.map((o) => {
                    const on = selection.size?.includes(o.value), n = countFor(products, selection, g, o.value)
                    return (
                      <button key={o.value} type="button" disabled={!n && !on} onClick={() => toggle("size", o.value)}
                        className={cn("min-w-11 rounded-lg px-3 py-1.5 text-sm ring-1 transition", on ? "bg-cocoa text-background ring-cocoa" : "ring-border hover:ring-cocoa", !n && !on && "opacity-35 line-through")}>
                        {o.label}
                      </button>
                    )
                  })}
                </div>
              ) : options.map((o) => {
                const on = selection[g.key]?.includes(o.value) ?? false
                const n = countFor(products, selection, g, o.value)
                if (!n && !on) return null
                return (
                  <label key={o.value} className={cn(row, "cursor-pointer")}>
                    <Checkbox checked={on} onCheckedChange={() => toggle(g.key, o.value, g.single)} className={g.single ? "rounded-full" : ""} />
                    {o.swatch && <span className="size-4 rounded-full ring-1 ring-black/10" style={{ background: o.swatch }} />}
                    <span className="flex-1">{o.label}</span>
                    <span className="text-xs text-muted-foreground">{n}</span>
                  </label>
                )
              })}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}

const rupee = (n: number) => `₹${n.toLocaleString("en-IN")}`
const PRICE = GROUPS.find((g) => g.key === "price")!

/** Two-handle price slider sized to the pieces on show, plus quick picks with a Premium tier. */
function PriceRange({ products, selection, onChange }: Pick<Props, "products" | "selection" | "onChange">) {
  const [draft, setDraft] = useState<number[] | null>(null)
  if (!products.length) return null
  const prices = products.map((p) => p.price)
  const min = Math.floor(Math.min(...prices) / 100) * 100
  const max = Math.ceil(Math.max(...prices) / 100) * 100
  const chosen = selection.price?.[0]
  const [lo, hi] = chosen ? parseRange(chosen) : [min, max]
  const shown = draft ?? [Math.min(Math.max(lo, min), max), Math.max(Math.min(hi, max), min)]
  const set = (value?: string) => onChange({ ...selection, price: value ? [value] : [] })
  const commit = ([a, b]: number[]) => { setDraft(null); set(a <= min && b >= max ? undefined : `${a}-${b}`) }

  return (
    <div className="px-1 pt-1">
      <div className="flex items-center gap-2 text-sm font-semibold tabular-nums">
        <span className="flex-1 rounded-lg border bg-paper px-3 py-2 text-center text-cocoa">{rupee(shown[0])}</span>
        <span className="text-muted-foreground">–</span>
        <span className="flex-1 rounded-lg border bg-paper px-3 py-2 text-center text-cocoa">{rupee(shown[1])}{shown[1] >= max ? "+" : ""}</span>
      </div>
      {max > min && (
        <Slider className="mt-3" min={min} max={max} step={100} minStepsBetweenThumbs={1} value={shown}
          onValueChange={setDraft} onValueCommit={commit} thumbLabels={["Lowest price", "Highest price"]} />
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {PRICE_PICKS.map((o) => {
          const on = chosen === o.value, n = countFor(products, selection, PRICE, o.value)
          if (!n && !on) return null
          return (
            <button key={o.value} type="button" onClick={() => set(on ? undefined : o.value)}
              className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] ring-1 transition",
                o.premium
                  ? on ? "bg-rust text-paper ring-rust" : "bg-marigold/15 text-rust ring-marigold/60 hover:ring-rust"
                  : on ? "bg-rust text-paper ring-rust" : "ring-border hover:text-rust hover:ring-rust")}>
              {o.premium && <Crown className="size-3.5" />}{o.label}<span className="opacity-60">{n}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
