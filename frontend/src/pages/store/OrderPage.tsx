import { Link, useParams, useSearchParams } from "react-router"

import { OrderTimeline } from "@/components/common/OrderTimeline"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { RateButton } from "@/components/store/Reviews"
import { PageLoader } from "@/components/common/PageLoader"
import { useMe, useMyOrder, useMyReviews, useSettings } from "@/hooks/queries"
import { useTitle } from "@/hooks/useTitle"
import { fmtDate, fmtPhone, inr, waLink } from "@/lib/format"
import { LoginPrompt } from "@/pages/store/LoginPrompt"
import { Photo } from "@/components/common/Photo"
import { UpiPay } from "@/components/store/UpiPay"
import { paymentLabel } from "@/lib/payment"
import { RefundStatus } from "@/components/common/RefundStatus"
import { type PayOptions, usePayOnline } from "@/components/store/PayOnline"
import { api } from "@/lib/api"
import { useState } from "react"
import { Lock } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"

export default function OrderPage() {
  const { orderNo = "" } = useParams()
  const [params] = useSearchParams()
  const { data: me, isLoading: meLoading } = useMe()
  const { data: o, isLoading, isError } = useMyOrder(orderNo, !!me)
  const { data: settings } = useSettings()
  const { data: mine } = useMyReviews(o?.status === "delivered")
  useTitle(`Order ${orderNo}`)
  const payOnline = usePayOnline()
  const [opening, setOpening] = useState(false)
  const completePayment = async () => {
    setOpening(true)
    try { await payOnline.pay(orderNo, await api<PayOptions>(`/api/me/orders/${orderNo}/pay`)) }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't open the payment.") }
    finally { setOpening(false) }
  }
  const awaitingPay = o?.payment_method === "online" && o.payment_status === "pending" && o.status !== "cancelled"
  const courier = o && settings?.couriers?.find((c) => c.name.trim().toLowerCase() === o.courier.trim().toLowerCase())
  const trackUrl = o?.tracking_id && courier?.track_url.includes("{id}") ? courier.track_url.replace("{id}", encodeURIComponent(o.tracking_id)) : ""

  if (meLoading) return <PageLoader />
  if (!me) return <LoginPrompt title="Your order" text="Log in to see this order." />

  return (
    <section className="container-x pt-5 md:pt-6">
      <Link to="/account" className="mb-5 inline-block text-sm font-medium text-rust link-quiet">← My orders</Link>
      {isLoading ? <Skeleton className="h-64 rounded-2xl" /> : isError || !o ? <p className="font-heading text-xl italic text-rust">Order not found.</p> : (
        <>
          {payOnline.dialog}
          {params.get("paid") && o.payment_status === "paid" && (
            <div className="mb-6 rounded-2xl bg-emerald-50 px-5 py-4 text-emerald-900">
              <p className="font-semibold">Payment received. Thank you!</p>
              <p className="mt-1 text-sm">{inr(o.total)} paid online. Your order is confirmed and the shop has been told. We'll call {fmtPhone(o.phone)} before delivery.</p>
            </div>
          )}
          {params.get("new") && !awaitingPay && (
            <div className="mb-6 rounded-2xl bg-emerald-50 px-5 py-4 text-emerald-900">
              <p className="font-semibold">{o.payment_method === "upi" && o.payment_status === "pending" ? "Your order is placed. Pay below to confirm it." : "Thank you! Your order is placed."}</p>
              <p className="mt-1 text-sm">Follow it here or under <Link to="/account" className="font-semibold text-rust link-quiet">My orders</Link>. We'll call {fmtPhone(o.phone)} before delivery.
                {settings?.contact_whatsapp && <> Questions? <a className="font-semibold text-rust link-quiet" href={waLink(settings.contact_whatsapp, `Hi, about my order ${o.order_no}`)} target="_blank" rel="noopener">WhatsApp us</a>.</>}</p>
            </div>
          )}
          <div className="mb-7 flex items-start justify-between gap-4">
            <div><p className="eyebrow">Order</p><h1 className="my-1.5 text-[clamp(34px,4vw,52px)]">{o.order_no}</h1><p className="text-muted-foreground">Placed {fmtDate(o.created_at, true)}</p></div>
            <StatusBadge status={o.status} />
          </div>
          {awaitingPay && (
            <section aria-labelledby="pay-title" className="mb-9 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#f0d9b2] bg-[#fdf3e2] p-5 md:p-6">
              <div>
                <p className="eyebrow">Payment pending</p>
                <h2 id="pay-title" className="mt-1 text-[clamp(26px,3vw,34px)] leading-none">{inr(o.total)}</h2>
                <p className="mt-2 text-sm text-muted-foreground">Your pieces are held for 30 minutes. Pay by UPI, card, netbanking or wallet to confirm the order.</p>
              </div>
              <Button className="h-12 rounded-full px-7" disabled={opening} onClick={completePayment}>{opening ? <Spinner /> : <Lock />}Complete payment</Button>
            </section>
          )}
          {o.payment_method === "upi" && o.payment_status !== "paid" && o.status !== "cancelled" && settings?.upi_id &&
            <UpiPay order={o} upiId={settings.upi_id} payee={settings.upi_name || "Raga Boutique"} />}
          {o.status === "cancelled"
            ? <p className="mb-8 rounded-2xl border bg-paper px-5 py-4">This order was cancelled. Any stock was released.</p>
            : <div className="mb-9"><OrderTimeline order={o} /></div>}
          {o.tracking_id && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-paper px-5 py-4">
              <p>Shipped with {o.courier} · Tracking no. <strong>{o.tracking_id}</strong></p>
              {trackUrl && <Button asChild className="h-10 rounded-full px-5"><a href={trackUrl} target="_blank" rel="noopener">Track on {o.courier} →</a></Button>}
            </div>
          )}
          <div className="grid items-start gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
            <div>
              {o.items.map((it, i) => (
                <div key={i} className="grid grid-cols-[56px_1fr_auto] items-center gap-3 border-b py-2.5 text-sm">
                  <Photo src={it.image} alt="" className="aspect-[4/5] w-14 rounded-lg object-cover" />
                  <div><strong className="block">{it.name}</strong><span className="text-xs text-muted-foreground">Raag {it.raga}{it.size && ` · ${it.size}`} · Qty {it.qty}</span>
                    {o.status === "delivered" && <RateButton item={it} mine={mine?.find((m) => m.product_id === it.product_id)} />}</div>
                  <span>{inr(it.price * it.qty)}</span>
                </div>
              ))}
              <div className="mt-2.5 flex justify-between py-2"><span>Subtotal</span><span>{inr(o.subtotal)}</span></div>
              <div className="flex justify-between py-2"><span>Shipping</span><span>{o.shipping ? inr(o.shipping) : "Free"}</span></div>
              <div className="mt-1.5 flex justify-between border-t pt-3.5 text-lg"><span>Total</span><strong>{inr(o.total)}</strong></div>
            </div>
            <aside className="rounded-2xl bg-paper p-6">
              <h3 className="mb-2 text-[22px]">Delivering to</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{o.address.name} · {fmtPhone(o.address.phone)}<br />{o.address.line1}{o.address.line2 && `, ${o.address.line2}`}<br />{o.address.city}, {o.address.state} {o.address.pincode}</p>
              <h3 className="mb-2 mt-6 text-[22px]">Payment</h3>
              <p className="text-sm">{paymentLabel(o, "store")}</p>
              {o.payment_status === "refunded" && <div className="mt-3"><RefundStatus path={`/api/me/orders/${o.order_no}/refund`} side="store" /></div>}
            </aside>
          </div>
        </>
      )}
    </section>
  )
}
