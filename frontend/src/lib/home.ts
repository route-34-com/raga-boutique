import { useProducts, useSettings } from "@/hooks/queries"
import { MOODS } from "@/lib/format"
import type { HomePicks, Product } from "@/lib/types"

/** Built-in home page text; Admin → Home page can replace any of it. */
export const TEXT = {
  hero_eyebrow: "Festive edit · Autumn 2026",
  hero_line1: "Every weave",
  hero_line2: "has a",
  hero_accent: "raga.",
  hero_body: "Handwoven sarees and ethnic wear from Kanchipuram, Varanasi and beyond — each one named after the raga whose mood it carries.",
  hero_button: "Shop the edit",
  hero_points: "Silk Mark certified · Fall & pico on request · Ships across India",
  just_in_title: "Just in",
  just_in_link: "See all",
  mood_eyebrow: "Shop by mood",
  mood_title: "Dress for the hour",
  mood_body: "Indian classical music gives each raga a time of day and a feeling. We do the same with colour.",
  edit_eyebrow: "The collection",
  edit_title: "New in the edit",
  edit_link: "Shop all",
  feature_eyebrow: "From the collection",
  feature_title: "Soft light,",
  feature_accent: "quiet gold.",
  feature_body: "Chosen piece by piece at our Tiruchengode showroom, for the days you want to remember.",
  feature_button: "See the saree",
  s1_title: "Silk Mark certified",
  s1_body: "Pure silk weaves come with their certificate.",
  s2_title: "Ready to wear",
  s2_body: "Fall, pico and blouse stitching on request.",
  s3_title: "Video-call shopping",
  s3_body: "See the drape and the true colour before you buy.",
  s4_title: "Updates on WhatsApp",
  s4_body: "Order confirmation and tracking, straight to your phone.",
  band_eyebrow: "Dress materials",
  band_title: "Ready to stitch, your way",
  band_link: "See all dress materials",
}
export type TextKey = keyof typeof TEXT

/** Lifestyle photos the home page shows until Admin → Home page has the shop's own. */
export const BUILT_IN = { hero: "/brand/hero-marigold.webp", inset: "/brand/peach-bhairavi.webp", feature: "/brand/hero-peach.webp" }

const JUST_IN_MIX: [string, number][] = [["sarees", 2], ["lehengas", 2], ["ethnic", 1]]
const SLOTS = 5

/** What the home page shows for a set of picks: pinned pieces in their slots, the shop order filling the rest. */
export function useHomeLayout(override?: Partial<HomePicks>) {
  const { data: products, isLoading } = useProducts()
  const { data: newest } = useProducts({ sort: "new" })
  const { data: settings } = useSettings()
  const picks: Partial<HomePicks> = override ?? settings?.home_picks ?? {}
  const byId = new Map(products?.map((p) => [p.id, p]))

  const fill = (slots: (number | null)[] | undefined, auto: Product[]) => {
    const chosen = Array.from({ length: SLOTS }, (_, i) => (slots?.[i] ? byId.get(slots[i]!) : undefined))
    const pool = auto.filter((p) => !chosen.some((c) => c?.id === p.id))
    return chosen.map((c) => ({ piece: c ?? pool.shift(), pinned: !!c })).filter((x): x is { piece: Product; pinned: boolean } => !!x.piece)
  }

  const fresh = newest ?? []
  const mix = JUST_IN_MIX.flatMap(([cat, n]) => fresh.filter((p) => p.category_id === cat).slice(0, n))
  const bandCategory = picks.band_category || "materials"
  // The banner and the story show the built-in lifestyle photos until Admin → Home page picks pieces or uploads photos.
  const hero = (picks.hero_piece && byId.get(picks.hero_piece)) || undefined
  const feature = (picks.feature_piece && byId.get(picks.feature_piece)) || undefined
  const defaults: Record<TextKey, string> = {
    ...TEXT,
    ...(feature && { feature_eyebrow: feature.raga ? `Raag ${feature.raga}` : feature.name }),
  }
  const t = (k: TextKey) => picks.text?.[k] || defaults[k]

  return {
    isLoading,
    products,
    t,
    picks,
    hero,
    feature,
    heroImage: picks.hero_image || BUILT_IN.hero,
    insetImage: picks.hero_inset_image || BUILT_IN.inset,
    featureImage: picks.feature_image || BUILT_IN.feature,
    justIn: fill(picks.just_in, [...mix, ...fresh.filter((p) => !mix.includes(p))]),
    edit: fill(picks.edit, products ?? []),
    bandCategory,
    band: fill(picks.band, products?.filter((p) => p.category_id === bandCategory) ?? []),
    moods: Object.entries(MOODS).map(([key, mood]) => ({
      key,
      mood,
      pinned: !!(picks.moods?.[key] && byId.get(picks.moods[key])),
      piece: (picks.moods?.[key] && byId.get(picks.moods[key])) || products?.find((x) => x.mood === key),
    })).filter((m) => m.piece || !products),
  }
}
