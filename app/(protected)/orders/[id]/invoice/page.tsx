"use client";

import { Fragment, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { adminApi, type OrderFull } from "@/lib/api";
import { ErrorNote, errMsg } from "@/components/modal";
import { InvoicePay } from "@/components/invoice-pay";
import { formatCents, formatDateTime } from "@/lib/format";

/** Staff preview of what the customer sees: the unpaid invoice and the paid receipt, for any order. */
export default function InvoicePreviewPage() {
  const { id } = useParams<{ id: string }>();
  const [o, setO] = useState<OrderFull | null>(null);
  const [error, setError] = useState("");
  const [view, setView] = useState<"unpaid" | "paid" | null>(null);
  useEffect(() => { adminApi.order(id).then((x) => { setO(x); setView((v) => v ?? (x.paymentStatus === "paid" ? "paid" : "unpaid")); }).catch((e) => setError(errMsg(e))); }, [id]);

  if (error) return <ErrorNote message={error} />;
  if (!o || !view) return <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>;
  const paid = view === "paid", a = o.shipTo, inv = o.invoice;
  const live = o.sellerOrders.filter((s) => s.status !== "cancelled");
  const total = live.reduce((n, s) => n + s.totalCents, 0) + (live.length ? o.shippingCents : 0);
  const number = inv?.number ?? `INV-${o.number.replace(/\D/g, "") || "PREVIEW"}`;
  const issued = formatDateTime(inv?.issuedAt ?? o.createdAt);
  const tab = (k: "unpaid" | "paid", label: string) => <button type="button" onClick={() => setView(k)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${view === k ? "bg-[#007cc2] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>{label}</button>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div><Link href={`/orders/${id}`} className="text-sm font-semibold text-[#007cc2] hover:underline">← Order {o.number}</Link><p className="mt-1 text-xs text-slate-500">Preview of what the customer sees. {o.paymentStatus === "paid" ? "This order is paid." : "This order is not paid yet."}{!inv && " It was not placed as an invoice order, so the invoice number is a sample."}</p></div>
        <div className="flex flex-wrap items-center gap-2">{tab("unpaid", "Unpaid invoice")}{tab("paid", "Paid receipt")}</div>
      </div>
      <article className="relative overflow-hidden rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 print:rounded-none print:p-0 print:shadow-none print:ring-0 sm:p-10">
        {paid && <span className="pointer-events-none absolute right-8 top-24 rotate-[-12deg] rounded-lg border-4 border-emerald-600 px-4 py-1 text-3xl font-black uppercase tracking-widest text-emerald-600/70">Paid</span>}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="RunnerMKT" className="h-12 w-auto" />
          <div className="text-right"><p className="text-2xl font-extrabold tracking-tight">{paid ? "Receipt" : "Invoice"}</p><p className="text-sm text-slate-600">{number}</p></div>
        </header>
        <div className="mt-5 grid gap-5 text-sm sm:grid-cols-2">
          <div><p className="font-bold">Billed to</p><p className="mt-1 text-slate-600">{o.contact.name}<br />{o.contact.email}<br />{o.contact.phone}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{[a.city, a.region].filter(Boolean).join(", ")}, {a.country}</p></div>
          <dl className="space-y-1.5 sm:text-right">
            <div><dt className="inline text-slate-500">Order </dt><dd className="inline font-semibold">{o.number}</dd></div>
            <div><dt className="inline text-slate-500">Date </dt><dd className="inline font-semibold">{issued}</dd></div>
            {!paid && inv && <div><dt className="inline text-slate-500">Due </dt><dd className="inline font-semibold">{formatDateTime(inv.dueAt)}</dd></div>}
            {paid && <div><dt className="inline text-slate-500">Paid </dt><dd className="inline font-semibold">{o.paidAt ? formatDateTime(o.paidAt) : "(preview)"}</dd></div>}
          </dl>
        </div>
        <table className="mt-6 w-full text-sm">
          <thead className="border-b border-slate-300 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="py-2">Item</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Price</th><th className="py-2 text-right">Amount</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {live.map((s) => (<Fragment key={s.id}>
              <tr><td colSpan={4} className="pt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Sold by {s.seller.name}</td></tr>
              {s.items.map((i) => <tr key={i.id}><td className="py-2 pr-3">{i.name} ({i.label})</td><td className="py-2 text-right">{i.quantity}</td><td className="py-2 text-right">{formatCents(i.unitPriceCents, o.currency)}</td><td className="py-2 text-right font-semibold">{formatCents(i.lineTotalCents, o.currency)}</td></tr>)}
            </Fragment>))}
          </tbody>
        </table>
        <div className="ml-auto mt-4 w-full max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-600"><span>Delivery{o.deliveryPoint?.name ? ` (${o.deliveryPoint.name})` : ""}</span><span>{o.shippingCents ? formatCents(o.shippingCents, o.currency) : "Free"}</span></div>
          {o.discountCents > 0 && <div className="flex justify-between text-slate-600"><span>Coupon {o.couponCode}</span><span>-{formatCents(o.discountCents, o.currency)}</span></div>}
          <div className="flex justify-between border-t border-slate-300 pt-2 text-lg font-extrabold"><span>{paid ? "Total paid" : "Total due"}</span><span>{formatCents(total, o.currency)}</span></div>
        </div>
        {!paid && o.paymentDetails && (
          <section className="mt-8 text-sm"><p className="text-base font-bold">How to pay</p><div className="mt-3"><InvoicePay bank={o.paymentDetails} reference={o.number} amountCents={total} currency={o.currency} /></div></section>
        )}
        <p className="mt-8 text-center text-xs text-slate-400">Thank you for shopping on RunnerMKT.</p>
      </article>
    </div>
  );
}
