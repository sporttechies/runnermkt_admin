"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { adminApi, type AwaitingRow, type PaymentRow } from "@/lib/api";
import { ErrorNote, errMsg } from "@/components/modal";
import { formatCents, formatDateTime } from "@/lib/format";

const METHOD: Record<string, string> = { mpesa: "M-Pesa", paystack: "Paystack", invoice: "Invoice", manual: "Team" };
const TONE: Record<string, string> = { paid: "bg-[#e6f4ec] text-[#17633e]", pending: "bg-[#fff4dc] text-[#a36a00]", failed: "bg-red-50 text-red-700", cancelled: "bg-slate-100 text-slate-600" };

export default function PaymentsPage() {
  const [tab, setTab] = useState<"awaiting" | "all">("awaiting");
  const [awaiting, setAwaiting] = useState<AwaitingRow[] | null>(null);
  const [rows, setRows] = useState<PaymentRow[] | null>(null);
  const [page, setPage] = useState(1); const [pages, setPages] = useState(1);
  const [error, setError] = useState("");
  useEffect(() => { adminApi.awaitingPayments().then((r) => setAwaiting(r.data)).catch((e) => setError(errMsg(e))); }, []);
  useEffect(() => { if (tab === "all") adminApi.payments(page).then((r) => { setRows(r.data); setPages(r.pages); }).catch((e) => setError(errMsg(e))); }, [tab, page]);
  return (
    <div className="space-y-5">
      <p className="max-w-3xl text-sm text-slate-600">Orders paid by invoice need you to confirm the money arrived: open the order and press &ldquo;Mark as paid&rdquo;. M-Pesa and Paystack payments confirm themselves. Orders that stay unpaid are cancelled automatically.</p>
      <div role="tablist" className="flex gap-2">
        {([["awaiting", `Awaiting payment${awaiting ? ` (${awaiting.length})` : ""}`], ["all", "All payments"]] as const).map(([v, l]) => <button key={v} role="tab" aria-selected={tab === v} onClick={() => setTab(v)} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === v ? "bg-[#007cc2] text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{l}</button>)}
      </div>
      <ErrorNote message={error} />
      {tab === "awaiting" ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="app-scroll overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Due</th><th className="px-4 py-3">Customer says</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {(awaiting ?? []).map((a) => (
                  <tr key={a.orderId} className={`hover:bg-slate-50/60 ${a.reportedAt ? "bg-[#fffaf0]" : ""}`}>
                    <td className="px-4 py-3"><Link href={`/orders/${a.orderId}`} className="font-semibold text-[#007cc2] hover:underline">{a.orderNumber}</Link><span className="block text-xs text-slate-500">{a.customerName} · {formatDateTime(a.createdAt)}</span></td>
                    <td className="px-4 py-3">{METHOD[a.method]}{a.invoiceNumber && <span className="block text-xs text-slate-500">{a.invoiceNumber}</span>}</td>
                    <td className="px-4 py-3 font-semibold">{formatCents(a.dueCents, a.currency)}</td>
                    <td className="px-4 py-3 text-xs">{a.dueAt ? formatDateTime(a.dueAt) : "Within the hour"}</td>
                    <td className="px-4 py-3">{a.customerReference ? <span className="font-semibold text-[#a36a00]">{a.customerReference}<span className="block text-xs font-normal text-slate-500">{a.claimMethod === "mpesa" ? "M-Pesa" : a.claimMethod === "bank" ? "Bank" : ""}{a.claimAmountCents ? ` · ${formatCents(a.claimAmountCents, a.currency)}` : ""}</span></span> : <span className="text-slate-400">Nothing yet</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {awaiting && awaiting.length === 0 && <p className="py-12 text-center text-sm text-slate-500">Nothing is waiting for payment.</p>}
          {!awaiting && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="app-scroll overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">When</th><th className="px-4 py-3">Order</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {(rows ?? []).map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 text-xs">{formatDateTime(p.paidAt ?? p.createdAt)}</td>
                    <td className="px-4 py-3"><Link href={`/orders/${p.orderId}`} className="font-semibold text-[#007cc2] hover:underline">{p.orderNumber}</Link><span className="block text-xs text-slate-500">{p.customerName}</span></td>
                    <td className="px-4 py-3">{p.kind === "refund" ? "Refund" : METHOD[p.method]}<span className="block text-xs text-slate-500">{[p.phone, p.receipt, p.failure].filter(Boolean).join(" · ")}</span></td>
                    <td className="px-4 py-3 font-semibold">{p.kind === "refund" ? "-" : ""}{formatCents(p.amountCents, p.currency)}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[p.status]}`}>{p.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows && rows.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No payments yet.</p>}
          {!rows && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
        </div>
      )}
      {tab === "all" && pages > 1 && <div className="flex justify-end gap-2"><button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page" className="rounded-lg border border-slate-200 bg-white p-2 disabled:opacity-40"><ChevronLeft className="size-4" /></button><button disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page" className="rounded-lg border border-slate-200 bg-white p-2 disabled:opacity-40"><ChevronRight className="size-4" /></button></div>}
    </div>
  );
}
