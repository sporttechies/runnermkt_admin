"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { adminApi, type EntryInput, type FinanceSummary, type LedgerEntry } from "@/lib/api";
import { ErrorNote, Notice, errMsg, inputCls, primaryBtn } from "@/components/modal";
import { formatCents, formatDateTime } from "@/lib/format";

type Data = Awaited<ReturnType<typeof adminApi.financeSeller>>;
const KIND: Record<LedgerEntry["kind"], string> = { commission: "Commission", payment_in: "Seller paid us", payment_out: "We paid seller", adjustment: "Adjustment", coupon: "Coupon (RunnerMKT pays)", return: "Return adjustment", sale: "Delivered order (we owe seller)" };

export default function SellerFinancePage() {
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<Data | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [kind, setKind] = useState<EntryInput["kind"]>("payment_out");

  const load = useCallback(() => adminApi.financeSeller(id, page).then(setD).catch((e) => setError(errMsg(e))), [id, page]);
  useEffect(() => { load(); }, [load]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget; const f = new FormData(form);
    const amount = Number(String(f.get("amount") || "").replace(/,/g, ""));
    if (!Number.isFinite(amount) || amount === 0) return setFormError("Enter the amount as a number, for example 2500 or 2500.50.");
    setBusy(true); setFormError(""); setNotice("");
    try {
      await adminApi.addEntry(id, { kind, amountCents: Math.round(amount * 100), note: String(f.get("note") || "").trim() || null, reference: String(f.get("reference") || "").trim() || null });
      form.reset(); setNotice("Recorded. The seller was emailed."); setPage(1); await load();
    } catch (err) { setFormError(errMsg(err)); }
    setBusy(false);
  }

  if (error) return <ErrorNote message={error} />;
  if (!d) return <p className="py-10 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>;
  const s: FinanceSummary = d.summary, cur = "KES";
  return (
    <div className="space-y-6">
      <div><Link href="/finance" className="text-sm font-semibold text-[#007cc2] hover:underline">← Finance</Link>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight">{d.seller.name}</h2>
        <p className="text-sm text-slate-500">Commission rate {d.seller.commissionPercent}% · <Link href={`/sellers/${d.seller.id}`} className="font-semibold text-[#007cc2] hover:underline">Seller profile</Link></p></div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className={`rounded-2xl border bg-white p-5 ${s.balanceCents > 0 ? "border-[#f1dfae]" : "border-slate-200"}`}><p className="text-sm text-slate-500">Balance</p><p className="mt-1 text-2xl font-bold">{s.balanceCents === 0 ? "Settled" : formatCents(Math.abs(s.balanceCents), cur)}</p><p className="text-xs text-slate-500">{s.balanceCents < 0 ? "Seller owes us" : s.balanceCents > 0 ? "We owe the seller" : ""}</p></div>
        {[["Delivered orders", String(s.deliveredOrders)], ["Sales (items)", formatCents(s.salesCents, cur)], ["Commission", formatCents(s.commissionCents, cur)]].map(([l, v]) => <div key={l} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">{l}</p><p className="mt-1 text-2xl font-bold">{v}</p></div>)}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <h3 className="border-b border-slate-100 px-5 py-4 font-bold">History</h3>
          <div className="app-scroll overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><tbody className="divide-y divide-slate-100">
            {d.entries.map((e) => (
              <tr key={e.id}><td className="px-5 py-3 text-slate-500">{formatDateTime(e.createdAt)}</td>
                <td className="px-5 py-3"><span className="font-semibold">{KIND[e.kind]}</span>{e.orderNumber && <span className="text-slate-500"> · {e.orderNumber}</span>}{(e.note || e.reference) && <span className="block text-xs text-slate-500">{[e.reference, e.note].filter(Boolean).join(" · ")}</span>}</td>
                <td className={`px-5 py-3 text-right font-semibold ${e.amountCents < 0 ? "text-red-600" : "text-[#17633e]"}`}>{e.amountCents < 0 ? "-" : "+"}{formatCents(Math.abs(e.amountCents), cur)}</td></tr>
            ))}</tbody></table></div>
          {d.entries.length === 0 && <p className="py-10 text-center text-sm text-slate-500">Nothing recorded yet.</p>}
          {d.pages > 1 && <div className="flex justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-500"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="font-semibold disabled:opacity-40">← Newer</button><span>Page {page} of {d.pages}</span><button disabled={page >= d.pages} onClick={() => setPage(page + 1)} className="font-semibold disabled:opacity-40">Older →</button></div>}
        </section>

        <aside className="space-y-5">
          <form onSubmit={submit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold">Record a payout</h3>
            <label className="block text-sm font-semibold">What happened
              <select value={kind} onChange={(e) => setKind(e.target.value as EntryInput["kind"])} className={inputCls}>
                <option value="payment_out">We paid the seller</option><option value="payment_in">The seller paid us (rare)</option><option value="adjustment">Correction (adjustment)</option>
              </select>
            </label>
            <label className="block text-sm font-semibold">Amount (KES){kind === "adjustment" && <span className="font-normal text-slate-500"> · use - to reduce what we owe the seller</span>}<input name="amount" inputMode="decimal" required className={inputCls} /></label>
            <label className="block text-sm font-semibold">Reference <span className="font-normal text-slate-400">(M-Pesa code, bank ref)</span><input name="reference" maxLength={80} className={inputCls} /></label>
            <label className="block text-sm font-semibold">Note{kind === "adjustment" && <span className="text-red-600"> *</span>}<input name="note" maxLength={300} required={kind === "adjustment"} className={inputCls} /></label>
            <ErrorNote message={formError} /><Notice message={notice} />
            <button disabled={busy} className={`${primaryBtn} w-full`}>{busy ? "Saving…" : "Record"}</button>
            <p className="text-xs text-slate-500">Entries can&apos;t be edited or deleted. Fix a mistake with a correction.</p>
          </form>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm"><h3 className="font-bold">Payout details</h3><p className="mt-2 whitespace-pre-wrap text-slate-600">{d.seller.payoutDetails || "The seller hasn't added any."}</p></section>
        </aside>
      </div>
    </div>
  );
}
