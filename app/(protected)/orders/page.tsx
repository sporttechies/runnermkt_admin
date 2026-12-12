"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { adminApi, type OrderRow, type OrderStatus } from "@/lib/api";
import { ErrorNote, errMsg } from "@/components/modal";
import { formatCents, formatDateTime } from "@/lib/format";
import { ORDER_LABEL, ORDER_STYLE } from "@/lib/orders";

const TABS: OrderStatus[] = ["pending", "confirmed", "received", "packed", "out_for_delivery", "delivered", "cancelled"];

function List() {
  const router = useRouter();
  const params = useSearchParams();
  const status = params.get("status") || "";
  const q = params.get("q") || "";
  const [search, setSearch] = useState(q);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<OrderRow[] | null>(null);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");

  const go = (patch: Record<string, string>) => {
    const n = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    setPage(1); router.replace(`/orders${n.toString() ? `?${n}` : ""}`);
  };
  useEffect(() => setSearch(q), [q]);
  useEffect(() => { if (search.trim() === q) return; const t = setTimeout(() => go({ q: search.trim() }), 400); return () => clearTimeout(t); }, [search]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let live = true;
    adminApi.orders({ status, q, page }).then((r) => { if (live) { setRows(r.data); setPages(r.pages); setTotal(r.total); setError(""); } }).catch((e) => live && setError(errMsg(e)));
    return () => { live = false; };
  }, [status, q, page]);
  const pill = (on: boolean) => `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${on ? "bg-[#007cc2] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`;

  return (
    <div className="space-y-5">
      <div className="app-scroll flex gap-2 overflow-x-auto pb-1">
        <button onClick={() => go({ status: "" })} aria-pressed={status === ""} className={pill(status === "")}>All</button>
        {TABS.map((t) => <button key={t} onClick={() => go({ status: t })} aria-pressed={status === t} className={pill(status === t)}>{ORDER_LABEL[t]}</button>)}
      </div>
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search orders" placeholder="Order number, customer name or email" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15" />
      </div>
      <ErrorNote message={error} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="app-scroll overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Deliver to</th><th className="px-4 py-3">Sellers</th><th className="px-4 py-3">Total</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(rows ?? []).map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3"><Link href={`/orders/${o.id}`} className="font-semibold text-[#007cc2] hover:underline">{o.number}</Link><span className="block text-xs text-slate-500">{formatDateTime(o.createdAt)}</span></td>
                  <td className="px-4 py-3">{o.customerName}<span className="block text-xs text-slate-500">{o.customerEmail}</span></td>
                  <td className="px-4 py-3 text-slate-600">{o.deliveryPoint ?? "-"}</td>
                  <td className="px-4 py-3"><ul className="space-y-1">{o.parts.map((p, i) => <li key={i} className="flex items-center gap-2"><span>{p.seller}</span><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ORDER_STYLE[p.status]}`}>{ORDER_LABEL[p.status]}</span></li>)}</ul></td>
                  <td className="px-4 py-3 font-semibold">{formatCents(o.totalCents, o.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows && rows.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No orders match.</p>}
        {!rows && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between text-sm"><span className="text-slate-500">Page {page} of {pages} · {total} orders</span>
          <div className="flex gap-2"><button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page" className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronLeft className="size-4" /></button><button disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page" className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronRight className="size-4" /></button></div></div>
      )}
    </div>
  );
}
export default function OrdersPage() { return <Suspense fallback={null}><List /></Suspense>; }
