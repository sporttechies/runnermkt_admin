"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { adminApi, type ReturnRow, type ReturnStatus } from "@/lib/api";
import { ErrorNote, Notice, errMsg } from "@/components/modal";
import { formatCents, formatDateTime } from "@/lib/format";

const LABEL: Record<ReturnStatus, string> = { requested: "Requested", approved: "Approved", rejected: "Declined", received: "Received", refunded: "Refunded" };
const TONE: Record<ReturnStatus, string> = { requested: "bg-[#fff4dc] text-[#a36a00]", approved: "bg-sky-50 text-sky-700", rejected: "bg-slate-100 text-slate-600", received: "bg-indigo-50 text-indigo-700", refunded: "bg-[#e6f4ec] text-[#17633e]" };
const NEXT: Partial<Record<ReturnStatus, { action: "approve" | "receive" | "refund"; label: string }>> = { requested: { action: "approve", label: "Approve" }, approved: { action: "receive", label: "Mark received" }, received: { action: "refund", label: "Mark refunded" } };
const TABS: (ReturnStatus | "")[] = ["", "requested", "approved", "received", "refunded", "rejected"];

function List() {
  const router = useRouter();
  const status = useSearchParams().get("status") || "";
  const [page, setPage] = useState(1); const [pages, setPages] = useState(1);
  const [rows, setRows] = useState<ReturnRow[] | null>(null);
  const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const load = () => adminApi.returns(status, page).then((r) => { setRows(r.data); setPages(r.pages); setError(""); }).catch((e) => setError(errMsg(e)));
  useEffect(() => { setPage(1); }, [status]);
  useEffect(() => { load(); }, [status, page]); // eslint-disable-line react-hooks/exhaustive-deps

  async function go(r: ReturnRow, action: "approve" | "reject" | "receive" | "refund") {
    let note: string | null = null;
    if (action === "reject") { note = window.prompt("Why is this return declined? The customer will see it."); if (!note) return; }
    try { await adminApi.returnAction(r.id, { action, note }); setNotice(`Return for ${r.orderNumber} updated.`); load(); } catch (e) { setError(errMsg(e)); }
  }
  return (
    <div className="space-y-5">
      <p className="max-w-3xl text-sm text-slate-600">Sellers normally handle their own returns. You can step in here if a seller doesn&apos;t respond. Refunds are paid by the seller to the customer.</p>
      <div role="tablist" aria-label="Return status" className="app-scroll flex gap-2 overflow-x-auto">
        {TABS.map((t) => <button key={t || "all"} role="tab" aria-selected={status === t} onClick={() => router.replace(t ? `/returns?status=${t}` : "/returns")} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${status === t ? "bg-[#007cc2] text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{t ? LABEL[t] : "All"}</button>)}
      </div>
      <Notice message={notice} /><ErrorNote message={error} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="app-scroll overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Seller</th><th className="px-4 py-3">Items and reason</th><th className="px-4 py-3">Refund</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(rows ?? []).map((r) => { const n = NEXT[r.status]; return (
                <tr key={r.id} className="align-top hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-semibold">{r.orderNumber}<span className="block text-xs font-normal text-slate-500">{r.customerName} · {formatDateTime(r.createdAt)}</span></td>
                  <td className="px-4 py-3">{r.sellerName}</td>
                  <td className="px-4 py-3">{r.items.map((i) => `${i.name} (${i.label}) × ${i.quantity}`).join(", ")}<span className="block text-xs text-slate-500">{r.reasonLabel}{r.details ? `: ${r.details}` : ""}</span></td>
                  <td className="px-4 py-3 font-semibold">{formatCents(r.refundCents, r.currency)}</td>
                  <td className="px-4 py-3"><span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[r.status]}`}>{LABEL[r.status]}</span></td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {n && <button onClick={() => go(r, n.action)} className="font-semibold text-[#007cc2] hover:underline">{n.label}</button>}
                    {r.status === "requested" && <button onClick={() => go(r, "reject")} className="ml-3 font-semibold text-red-600 hover:underline">Decline</button>}
                  </td>
                </tr>); })}
            </tbody>
          </table>
        </div>
        {rows && rows.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No returns here.</p>}
        {!rows && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
      </div>
      {pages > 1 && <div className="flex justify-end gap-2"><button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page" className="rounded-lg border border-slate-200 bg-white p-2 disabled:opacity-40"><ChevronLeft className="size-4" /></button><button disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page" className="rounded-lg border border-slate-200 bg-white p-2 disabled:opacity-40"><ChevronRight className="size-4" /></button></div>}
    </div>
  );
}
export default function ReturnsPage() { return <Suspense><List /></Suspense>; }
