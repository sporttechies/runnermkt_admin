"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { adminApi, type OrderFull } from "@/lib/api";
import { PaymentBox } from "@/components/payment-box";
import { ErrorNote, Modal, dangerBtn, errMsg, ghostBtn, inputCls } from "@/components/modal";
import { formatCents, formatDateTime } from "@/lib/format";
import { ORDER_LABEL, ORDER_STYLE } from "@/lib/orders";

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const [o, setO] = useState<OrderFull | null>(null);
  const [error, setError] = useState("");
  const [cancelFor, setCancelFor] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [cancelError, setCancelError] = useState("");
  async function cancel() {
    if (!cancelFor) return;
    setBusy(true); setCancelError("");
    try { setO(await adminApi.cancelSellerOrder(id, cancelFor, reason.trim())); setCancelFor(null); setReason(""); } catch (e) { setCancelError(errMsg(e)); }
    setBusy(false);
  }
  useEffect(() => { adminApi.order(id).then(setO).catch((e) => setError(errMsg(e))); }, [id]);
  if (error) return <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center"><p className="font-semibold">{error}</p><Link href="/orders" className="mt-3 inline-block font-semibold text-[#007cc2] hover:underline">Back to orders</Link></div>;
  if (!o) return <p className="py-10 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>;
  const a = o.shipTo;
  return (
    <div className="space-y-5">
      <div><Link href="/orders" className="text-sm font-semibold text-[#007cc2] hover:underline">← All orders</Link><h2 className="mt-1 text-2xl font-extrabold tracking-tight">Order {o.number}</h2><p className="text-sm text-slate-500">Placed {formatDateTime(o.createdAt)} · {({ cod: "Pay on delivery", mpesa: "M-Pesa", paystack: "Paystack", invoice: "Invoice" })[o.paymentMethod]}</p></div>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <PaymentBox o={o} onChange={() => adminApi.order(id).then(setO)} />
          {o.sellerOrders.map((s) => (
            <section key={s.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><Link href={`/sellers/${s.seller.id}`} className="font-bold hover:text-[#007cc2]">{s.seller.name}</Link><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ORDER_STYLE[s.status]}`}>{ORDER_LABEL[s.status]}</span></div>
              <ul className="divide-y divide-slate-100">
                {s.items.map((i) => (
                  <li key={i.id} className="flex gap-3 p-4">
                    <span className="size-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
                      {i.imageUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={i.imageUrl} alt="" className="size-full object-contain" />
                        : null}
                    </span>
                    <div className="min-w-0 flex-1"><p className="font-semibold">{i.name}</p><p className="text-sm text-slate-500">{i.label} · {formatCents(i.unitPriceCents, o.currency)} × {i.quantity}</p></div>
                    <p className="font-semibold">{formatCents(i.lineTotalCents, o.currency)}</p>
                  </li>
                ))}
              </ul>
              <p className="border-t border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-600">Delivery {s.shippingCents ? formatCents(s.shippingCents, o.currency) : "free"} · Total <span className="font-bold text-slate-900">{formatCents(s.totalCents, o.currency)}</span>{s.carrier || s.trackingRef ? ` · ${[s.carrier, s.trackingRef].filter(Boolean).join(" · ")}` : ""}{s.commissionCents != null ? ` · Commission ${formatCents(s.commissionCents, o.currency)}` : ""}{s.status === "cancelled" && ` · Cancelled by ${s.cancelledBy ?? "someone"}${s.cancelReason ? `: ${s.cancelReason}` : ""}`}</p>
            </section>
          ))}
        </div>
        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm"><h3 className="font-bold">Customer</h3><p className="mt-2 text-slate-700">{o.contact.name}{o.guest && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Guest</span>}<br />{o.contact.email}<br />{o.contact.phone}</p></section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm"><h3 className="font-bold">Deliver to</h3><p className="mt-2 text-slate-700">{a.recipient}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{[a.city, a.region, a.postalCode].filter(Boolean).join(", ")}<br />{a.country}<br />{a.phone}</p>{o.note && <p className="mt-3 text-slate-600"><span className="font-semibold">Note:</span> {o.note}</p>}</section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm"><h3 className="font-bold">Totals</h3>
            <dl className="mt-2 space-y-1.5"><div className="flex justify-between"><dt className="text-slate-500">Items</dt><dd>{formatCents(o.subtotalCents, o.currency)}</dd></div><div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd>{formatCents(o.shippingCents, o.currency)}</dd></div>{o.discountCents > 0 && <div className="flex justify-between"><dt className="text-slate-500">Coupon {o.couponCode}</dt><dd>-{formatCents(o.discountCents, o.currency)}</dd></div>}<div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold"><dt>Total</dt><dd>{formatCents(o.totalCents, o.currency)}</dd></div></dl></section>
        </aside>
      </div>
      {cancelFor && (
        <Modal title="Cancel this part of the order?" onClose={() => setCancelFor(null)}>
          <p className="text-sm text-slate-600">Stock goes back on the shelf and both the customer and the seller are emailed with your reason.</p>
          <label className="mt-3 block text-sm font-semibold">Reason<input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} className={inputCls} /></label>
          <div className="mt-3"><ErrorNote message={cancelError} /></div>
          <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setCancelFor(null)} className={ghostBtn}>Keep it</button><button type="button" disabled={busy || reason.trim().length < 3} onClick={cancel} className={dangerBtn}>{busy ? "Cancelling…" : "Cancel it"}</button></div>
        </Modal>
      )}
    </div>
  );
}
