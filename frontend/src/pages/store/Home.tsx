import { Link } from "react-router"

import { ProductCard } from "@/components/store/ProductCard"
import { Testimonials } from "@/components/store/Reviews"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useCategories } from "@/hooks/queries"
import { useTitle } from "@/hooks/useTitle"
import { cover, inr } from "@/lib/format"
import { useHomeLayout } from "@/lib/home"
import { Photo } from "@/components/common/Photo"
import { cn } from "@/lib/utils"

const SERVICE_ICONS = ["✦", "✂", "◐", "✉"]

function SectionHead({ eyebrow, title, aside }: { eyebrow: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
      <div><p className="eyebrow">{eyebrow}</p><h2 className="mt-2.5 text-[clamp(30px,3.6vw,46px)] leading-none">{title}</h2></div>
      {aside}
    </div>
  )
}

export default function Home() {
  const { data: cats = [] } = useCategories()
  const { isLoading, t, picks, hero, feature, justIn, edit, band, bandCategory, moods } = useHomeLayout()
  const bandName = cats.find((c) => c.id === bandCategory)?.name
  useTitle()

  return (
    <>
      <section className="container-x grid gap-8 pt-6 md:grid-cols-[1fr_1fr] md:gap-10 md:pt-6">
        <div className="flex flex-col gap-6 md:pb-12 md:pt-2">
          <div>
            <p className="eyebrow">{t("hero_eyebrow")}</p>
            <h1 className="mt-4 whitespace-nowrap text-[clamp(44px,6.2vw,92px)] leading-[0.98] 3xl:text-[112px]">{t("hero_line1")}<br />{t("hero_line2")} <em className="font-light text-rust">{t("hero_accent")}</em></h1>
          </div>
          <div>
            <p className="max-w-[52ch] text-[17px] text-muted-foreground md:text-lg">{t("hero_body")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild className="h-12 rounded-full px-7"><Link to="/shop">{t("hero_button")}</Link></Button>
              {cats[0] && <Button asChild variant="outline" className="h-12 rounded-full border-cocoa bg-transparent px-7"><Link to={`/shop/${cats[0].id}`}>{cats[0].name}</Link></Button>}
            </div>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 border-t border-cocoa/15 pt-4 text-[13px] font-medium text-cocoa/80">
            {t("hero_points").split("·").map((s) => s.trim()).filter(Boolean).map((s) => <li key={s}>{s}</li>)}
          </ul>
          {justIn.length > 0 && (
            <div className="hidden xl:block">
              <div className="mb-2.5 flex items-baseline justify-between">
                <p className="eyebrow">{t("just_in_title")}</p>
                <Link to="/shop" className="text-[13px] font-semibold text-cocoa hover:text-rust">{t("just_in_link")} →</Link>
              </div>
              <div className="grid grid-cols-5 gap-2.5">
                {justIn.map(({ piece: p }) => (
                  <Link key={p.id} to={`/p/${p.slug}`} title={p.name} className="group relative block aspect-square overflow-hidden rounded-xl bg-sand">
                    <Photo src={cover(p)} tone={p.swatch} alt={p.name} loading="lazy" sizes="120px" className="size-full object-cover object-top transition duration-500 group-hover:scale-105" />
                    <span className="absolute bottom-1.5 left-1.5 rounded-full bg-paper/95 px-2 py-0.5 text-[11px] font-semibold text-cocoa">{inr(p.price)}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="relative self-start pb-9 pl-7 md:pb-12 md:pl-12">
          <figure className="aspect-[4/4.4] overflow-hidden rounded-t-[160px] rounded-b-2xl md:aspect-[4/4.6] md:rounded-t-[220px] 3xl:-mr-[calc(max(0px,(100vw-120rem)/2)+3.5rem)] 3xl:aspect-auto 3xl:h-[min(76vh,780px)] 3xl:rounded-r-none 3xl:rounded-tl-[260px]">
            <Photo src={picks.hero_image || "/brand/hero-marigold.webp"} sizes="(min-width: 768px) 50vw, 100vw" fetchPriority="high"
              alt={picks.hero_image ? hero?.name ?? "Raga Boutique" : "Model in a marigold Kanjivaram saree with royal blue border in a temple courtyard"}
              className="size-full animate-[drift_18s_ease-in-out_infinite_alternate] object-cover object-[55%_30%]" />
          </figure>
          <figure className="absolute bottom-0 left-0 aspect-[4/5] w-[36%] overflow-hidden rounded-2xl border-[6px] border-background shadow-[0_20px_40px_-18px_color-mix(in_oklab,var(--cocoa)_45%,transparent)]">
            <Photo src={picks.hero_inset_image || "/brand/peach-bhairavi.webp"} sizes="(min-width: 768px) 18vw, 36vw" alt={picks.hero_inset_image ? "" : "Model in a peach tissue silk saree"} className="size-full object-cover" />
          </figure>
          {hero && (
            <Link to={`/p/${hero.slug}`} className="absolute bottom-14 right-3 inline-flex items-center gap-2 rounded-full bg-paper px-4 py-2.5 text-xs font-semibold shadow-lg transition-transform hover:-translate-y-0.5 md:bottom-[74px] md:right-5 md:text-sm">
              <i className="size-2.5 rounded-full" style={{ background: hero.swatch }} />{hero.raga ? `Raag ${hero.raga}` : hero.name} · {inr(hero.price)}
            </Link>
          )}
        </div>
      </section>

      <section className="container-x pt-8 md:pt-12">
        <SectionHead eyebrow={t("mood_eyebrow")} title={t("mood_title")}
          aside={<p className="max-w-[40ch] text-muted-foreground">{t("mood_body")}</p>} />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3.5">
          {moods.map(({ key, mood, piece: p }) => {
            if (!p) return isLoading ? <Skeleton key={key} className="aspect-[3/4.4] rounded-t-[120px] rounded-b-2xl" /> : null
            return (
              <Link key={key} to={`/shop?mood=${key}`} className="group relative isolate aspect-[3/4.4] overflow-hidden rounded-t-[120px] rounded-b-2xl text-white">
                <Photo src={cover(p)} tone={p.swatch} alt="" loading="lazy" sizes="(min-width: 1024px) 17vw, (min-width: 640px) 33vw, 50vw" className="absolute inset-0 -z-20 size-full object-cover transition duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-[color-mix(in_oklab,var(--foreground)_75%,transparent)] to-transparent to-55%" />
                <span className="absolute bottom-8 left-4 font-heading text-xl md:text-2xl">{mood.label}</span>
                <span className="absolute bottom-3.5 left-4 text-[11px] uppercase tracking-[0.12em] opacity-85">{p.raga ? `Raag ${p.raga}` : p.name}</span>
              </Link>
            )
          })}
        </div>
      </section>

      <section className="container-x pt-8 md:pt-12">
        <SectionHead eyebrow={t("edit_eyebrow")} title={t("edit_title")}
          aside={<Link to="/shop" className="font-semibold text-cocoa hover:text-rust link-quiet">{t("edit_link")} →</Link>} />
        <div className="grid grid-cols-2 gap-3 md:gap-7 lg:grid-cols-4 3xl:grid-cols-5">
          {isLoading ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />)
            : edit.map(({ piece: p }, i) => <div key={p.id} className={i === 4 ? "hidden 3xl:block" : undefined}><ProductCard p={p} /></div>)}
        </div>
      </section>

      <section className="container-x grid items-center gap-8 pt-10 md:grid-cols-[1.1fr_1fr] md:gap-16 md:pt-16">
        <figure className="aspect-[4/3.4] overflow-hidden rounded-2xl md:aspect-square 3xl:aspect-[5/4]">
          <Photo src={picks.feature_image || "/brand/hero-peach.webp"} sizes="(min-width: 768px) 50vw, 100vw" alt={picks.feature_image ? feature?.name ?? "" : "Model in a peach saree on a garden path"} loading="lazy" className="size-full object-cover" />
        </figure>
        <div>
          <p className="eyebrow">{t("feature_eyebrow")}</p>
          <h2 className="my-4 text-[clamp(30px,3.6vw,46px)] leading-none">{t("feature_title")}<br /><em className="text-rust">{t("feature_accent")}</em></h2>
          <p className="mb-6 max-w-[46ch] text-muted-foreground">{t("feature_body")}</p>
          {/* The featured piece may sell out or be removed; then the button goes to the shop instead. */}
          <Button asChild className="h-12 rounded-full px-7">
            {feature ? <Link to={`/p/${feature.slug}`}>{t("feature_button")}</Link> : <Link to="/shop">Shop the collection</Link>}
          </Button>
        </div>
      </section>

      <section className="container-x pt-8 md:pt-12">
        <div className="grid overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-4" style={{ gap: 1 }}>
          {([1, 2, 3, 4] as const).map((n, i) => (
            <div key={n} className="bg-paper p-7">
              <span className="mb-4 grid size-10 place-items-center rounded-full bg-sand text-rust">{SERVICE_ICONS[i]}</span>
              <h3 className="font-heading text-lg text-cocoa">{t(`s${n}_title`)}</h3>
              <p className="text-sm text-muted-foreground">{t(`s${n}_body`)}</p>
            </div>
          ))}
        </div>
      </section>

      {band.length > 0 && (
        <section className="container-x pt-8 md:pt-12">
          <SectionHead eyebrow={picks.text?.band_eyebrow || (bandCategory === "lehengas" ? t("band_eyebrow") : bandName ?? "")} title={t("band_title")}
            aside={<Link to={`/shop/${bandCategory}`} className="font-semibold text-cocoa hover:text-rust link-quiet">{picks.text?.band_link || (bandCategory === "lehengas" ? t("band_link") : `See all ${bandName?.toLowerCase() ?? ""}`)} →</Link>} />
          <div className={cn("grid grid-cols-2 gap-3 md:gap-7 lg:grid-cols-4", band.length >= 5 && "3xl:grid-cols-5")}>
            {band.map(({ piece: p }, i) => <div key={p.id} className={i === 4 ? "hidden 3xl:block" : undefined}><ProductCard p={p} /></div>)}
          </div>
        </section>
      )}
      <Testimonials />
    </>
  )
}
