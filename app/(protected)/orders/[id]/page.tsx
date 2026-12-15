"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { adminApi, type OrderFull, type OrderStatus, type StepAction } from "@/lib/api";
import { PaymentBox } from "@/components/payment-box";
import { ErrorNote, Modal, dangerBtn, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { formatCents, formatDateTime } from "@/lib/format";
import { ORDER_LABEL, ORDER_STYLE, POINT_TYPE } from "@/lib/orders";

const NEXT: Partial<Record<OrderStatus, StepAction>> = { confirmed: "receive", received: "pack", packed: "dispatch", out_for_delivery: "deliver" };

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const [o, setO] = useState<OrderFull | null>(null);
  const [error, setError] = useState("");
  const [cancelFor, setCancelFor] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [stepBusy, setStepBusy] = useState(""); const [stepError, setStepError] = useState("");
  async function cancel() {
    if (!cancelFor) return;
    setBusy(true); setCancelError("");
    try { setO(await adminApi.cancelSellerOrder(id, cancelFor, reason.trim())); setCancelFor(null); setReason(""); } catch (e) { setCancelError(errMsg(e)); }
    setBusy(false);
  }
  async function step(sellerOrderId: string | null, action: StepAction) {
    setStepBusy(sellerOrderId ?? "all"); setStepError("");
    try { setO(sellerOrderId ? await adminApi.stepOrder(id, sellerOrderId, action) : await adminApi.stepOrderAll(id, action)); } catch (e) { setStepError(errMsg(e)); }
    setStepBusy("");
  }
  useEffect(() => { adminApi.order(id).then(setO).catch((e) => setError(errMsg(e))); }, [id]);
  if (error) return <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center"><p className="font-semibold">{error}</p><Link href="/orders" className="mt-3 inline-block font-semibold text-[#007cc2] hover:underline">Back to orders</Link></div>;
  if (!o) return <p className="py-10 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>;
  const pickup = o.deliveryPoint.type === "pickup";
  const LABEL: Record<StepAction, string> = { receive: "Mark received", pack: "Mark packed", dispatch: pickup ? "Ready for pickup" : "Send out for delivery", deliver: pickup ? "Handed over" : "Mark delivered" };
  const statusLabel = (st: OrderStatus) => (st === "out_for_delivery" && pickup ? "Ready for pickup" : ORDER_LABEL[st]);
  const ready = (act: StepAction) => o.sellerOrders.filter((s) => NEXT[s.status] === act).length;
  const bulk = (["receive", "pack", "dispatch", "deliver"] as StepAction[]).find((act) => ready(act) > 1);
  const cashDue = o.paymentMethod === "cod" && o.paymentStatus !== "paid" && o.sellerOrders.some((s) => s.status !== "cancelled");
  return (
    <div className="space-y-5">
      <div><Link href="/orders" className="text-sm font-semibold text-[#007cc2] hover:underline">← All orders</Link><h2 className="mt-1 text-2xl font-extrabold tracking-tight">Order {o.number}</h2><p className="text-sm text-slate-500">Placed {formatDateTime(o.createdAt)} · {({ cod: "Pay on delivery", mpesa: "M-Pesa", paystack: "Paystack", invoice: "Invoice" })[o.paymentMethod]}</p></div>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <PaymentBox o={o} onChange={() => adminApi.order(id).then(setO)} />
          <Link href={`/orders/${id}/invoice`} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Preview invoice and receipt</Link>
          {cashDue && <p className="rounded-2xl border border-[#f1dfae] bg-[#fff4dc] p-4 text-sm text-[#7a5200]">Collect <span className="font-bold">{formatCents(o.totalCents, o.currency)}</span> in cash or M-Pesa from the customer when you {pickup ? "hand it over" : "deliver it"}.</p>}
          {bulk && <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm"><span>{ready(bulk)} parts are ready for the same step.</span><button disabled={!!stepBusy} onClick={() => step(null, bulk)} className={primaryBtn}>{stepBusy === "all" ? "Saving…" : `${LABEL[bulk]} for all parts`}</button></div>}
          <ErrorNote message={stepError} />
          {o.sellerOrders.map((s) => (
            <section key={s.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><Link href={`/sellers/${s.seller.id}`} className="font-bold hover:text-[#007cc2]">{s.seller.name}</Link><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ORDER_STYLE[s.status]}`}>{statusLabel(s.status)}</span></div>
              {s.status === "pending" && <p className="border-b border-slate-100 bg-[#fffaf0] px-4 py-2 text-sm text-[#7a5200]">Waiting for the seller to confirm.</p>}
              {s.status === "confirmed" && <p className="border-b border-slate-100 bg-sky-50 px-4 py-2 text-sm text-sky-800">Waiting for the seller to drop the items off at RunnerMKT.</p>}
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
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-600"><p>Total <span className="font-bold text-slate-900">{formatCents(s.totalCents, o.currency)}</span>{s.commissionCents != null ? ` · Commission ${formatCents(s.commissionCents, o.currency)}` : ""}{s.status === "cancelled" && ` · Cancelled by ${s.cancelledBy ?? "someone"}${s.cancelReason ? `: ${s.cancelReason}` : ""}`}</p>
                {s.status !== "cancelled" && s.status !== "delivered" && (
                  <div className="flex gap-2">
                    {NEXT[s.status] && <button disabled={!!stepBusy} onClick={() => step(s.id, NEXT[s.status]!)} className={primaryBtn}>{stepBusy === s.id ? "Saving…" : LABEL[NEXT[s.status]!]}</button>}
                    <button onClick={() => { setCancelFor(s.id); setCancelError(""); }} className={dangerBtn}>Cancel</button>
                  </div>
                )}
              </div>
            </section>
          ))}
        </div>
        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm"><h3 className="font-bold">Customer</h3><p className="mt-2 text-slate-700">{o.contact.name}{o.guest && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Guest</span>}<br />{o.contact.email}<br />{o.contact.phone}</p></section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm"><h3 className="font-bold">{pickup ? "Customer collects from" : "Deliver to"}</h3><p className="mt-2 text-slate-700"><span className="font-semibold">{o.deliveryPoint.name ?? o.shipTo.line1}</span>{o.deliveryPoint.type && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{POINT_TYPE[o.deliveryPoint.type]}</span>}<br />{o.shipTo.recipient} · {o.shipTo.phone}</p>{o.shipTo.line2 && <p className="mt-2 text-slate-600"><span className="font-semibold">Delivery note:</span> {o.shipTo.line2}</p>}{o.note && <p className="mt-2 text-slate-600"><span className="font-semibold">Order note:</span> {o.note}</p>}</section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm"><h3 className="font-bold">Totals</h3>
            <dl className="mt-2 space-y-1.5"><div className="flex justify-between"><dt className="text-slate-500">Items</dt><dd>{formatCents(o.subtotalCents, o.currency)}</dd></div><div className="flex justify-between"><dt className="text-slate-500">Delivery{o.deliveryPoint.name ? ` (${o.deliveryPoint.name})` : ""}</dt><dd>{o.shippingCents ? formatCents(o.shippingCents, o.currency) : "Free"}</dd></div>{o.discountCents > 0 && <div className="flex justify-between"><dt className="text-slate-500">Coupon {o.couponCode}</dt><dd>-{formatCents(o.discountCents, o.currency)}</dd></div>}<div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold"><dt>Total</dt><dd>{formatCents(o.totalCents, o.currency)}</dd></div></dl></section>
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
