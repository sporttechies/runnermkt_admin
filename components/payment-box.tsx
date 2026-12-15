"use client";

import { FormEvent, useState } from "react";
import { adminApi, type OrderFull } from "@/lib/api";
import { ErrorNote, Modal, Notice, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { formatCents, formatDateTime } from "@/lib/format";

const METHOD = { cod: "Pay on delivery", mpesa: "M-Pesa", paystack: "Paystack", invoice: "Invoice", manual: "Recorded by team" } as Record<string, string>;

/** Payment facts for one order, with "mark as paid" and "record a refund" for the team. */
export function PaymentBox({ o, onChange }: { o: OrderFull; onChange: () => void }) {
  const [dialog, setDialog] = useState<"paid" | "refund" | null>(null);
  const [error, setError] = useState(""); const [notice, setNotice] = useState(""); const [busy, setBusy] = useState(false);
  const live = o.sellerOrders.some((s) => s.status !== "cancelled");
  const prepaid = o.paymentMethod !== "cod";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) || "").trim() || null;
    setBusy(true); setError("");
    try {
      if (dialog === "paid") await adminApi.markPaid(o.id, { reference: s("reference"), note: s("note") });
      else await adminApi.refundOrder(o.id, { amountCents: Math.round(Number(f.get("amount")) * 100), reference: s("reference"), note: s("note") });
      setNotice(dialog === "paid" ? "Marked as paid. The customer and sellers were emailed." : "Refund recorded."); setDialog(null); onChange();
    } catch (x) { setError(errMsg(x)); }
    setBusy(false);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">Payment</h3>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${!prepaid ? "bg-slate-100 text-slate-600" : o.paymentStatus === "paid" ? "bg-[#e6f4ec] text-[#17633e]" : "bg-red-50 text-red-700"}`}>{!prepaid ? "Cash on delivery" : o.paymentStatus === "paid" ? `Paid ${o.paidAt ? formatDateTime(o.paidAt) : ""}` : "Not paid"}</span>
      </div>
      <Notice message={notice} />
      {prepaid && <p className="mt-2 text-slate-600">{METHOD[o.paymentMethod]}{o.invoice && <> · Invoice <span className="font-semibold">{o.invoice.number}</span>, due {formatDateTime(o.invoice.dueAt)}</>}</p>}
      {o.invoice?.customerReference && o.paymentStatus !== "paid" && (
        <div className="mt-2 rounded-lg bg-[#fff4dc] p-3 text-[#7a5200]">
          <p className="font-semibold">Customer says they paid{o.invoice.reportedAt ? ` · ${formatDateTime(o.invoice.reportedAt)}` : ""}</p>
          <dl className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
            {o.invoice.claimMethod && <><dt>Paid by</dt><dd className="font-semibold">{o.invoice.claimMethod === "mpesa" ? "M-Pesa" : "Bank transfer"}</dd></>}
            <dt>Code / slip number</dt><dd className="font-semibold">{o.invoice.customerReference}</dd>
            {o.invoice.claimAmountCents ? <><dt>Amount they say</dt><dd className="font-semibold">{formatCents(o.invoice.claimAmountCents, o.currency)}</dd></> : null}
            {o.invoice.claimPayer && <><dt>Paid from</dt><dd className="font-semibold">{o.invoice.claimPayer}</dd></>}
          </dl>
          <p className="mt-1.5 text-xs">Find this code in your {o.invoice.claimMethod === "bank" ? "bank statement" : "M-Pesa statement"}, then press &quot;Mark as paid&quot; below.</p>
        </div>
      )}
      {o.refundDueCents > 0 && <p className="mt-2 rounded-lg bg-red-50 p-3 text-red-700">Refund due to the customer for cancelled parts: <span className="font-bold">{formatCents(o.refundDueCents, o.currency)}</span></p>}
      {o.payments.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
          {o.payments.map((p) => <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2"><span>{p.kind === "refund" ? "Refund" : METHOD[p.method]} <span className="text-slate-500">· {p.status}{p.receipt ? ` · ${p.receipt}` : ""}{p.failure ? ` · ${p.failure}` : ""}</span></span><span className="font-semibold">{formatCents(p.amountCents, o.currency)}<span className="ml-2 text-xs font-normal text-slate-500">{formatDateTime(p.paidAt ?? p.createdAt)}</span></span></li>)}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {prepaid && o.paymentStatus === "unpaid" && live && <button onClick={() => { setDialog("paid"); setError(""); }} className={primaryBtn}>Mark as paid</button>}
        {o.refundDueCents > 0 && <button onClick={() => { setDialog("refund"); setError(""); }} className={ghostBtn}>Record a refund</button>}
      </div>
      {dialog && (
        <Modal title={dialog === "paid" ? "Mark this order as paid" : "Record a refund"} onClose={() => setDialog(null)}>
          <form onSubmit={submit} className="space-y-3">
            <p className="text-slate-600">{dialog === "paid" ? `Only do this once the money is in your account. The customer and the sellers will be emailed. Amount: ${formatCents(o.sellerOrders.filter((s) => s.status !== "cancelled").reduce((n, s) => n + s.totalCents, 0), o.currency)}.` : `Record money you have already sent back to the customer. Up to ${formatCents(o.refundDueCents, o.currency)}.`}</p>
            {dialog === "refund" && <label className="block text-sm font-semibold">Amount refunded ({o.currency})<input name="amount" required inputMode="decimal" defaultValue={o.refundDueCents / 100} className={inputCls} /></label>}
            <label className="block text-sm font-semibold">Reference <span className="font-normal text-slate-400">(bank, M-Pesa code…)</span><input name="reference" maxLength={120} defaultValue={dialog === "paid" ? o.invoice?.customerReference ?? "" : ""} className={inputCls} /></label>
            <label className="block text-sm font-semibold">Note <span className="font-normal text-slate-400">(optional)</span><input name="note" maxLength={200} className={inputCls} /></label>
            <ErrorNote message={error} />
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setDialog(null)} className={ghostBtn}>Cancel</button><button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : dialog === "paid" ? "Mark as paid" : "Record refund"}</button></div>
          </form>
        </Modal>
      )}
    </section>
  );
}
