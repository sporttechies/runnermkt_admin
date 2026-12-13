"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { adminApi, type CustomRequest, type CustomStatus } from "@/lib/api";
import { ErrorNote, errMsg } from "@/components/modal";
import { formatDateTime } from "@/lib/format";
import { CUSTOM_LABEL, CUSTOM_STATUSES, CUSTOM_STYLE } from "@/lib/custom";

function List() {
  const router = useRouter();
  const params = useSearchParams();
  const status = params.get("status") || "";
  const q = params.get("q") || "";
  const [search, setSearch] = useState(q);
  const [rows, setRows] = useState<CustomRequest[]>([]);
  const [counts, setCounts] = useState<Partial<Record<CustomStatus, number>>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadId = useRef(0);

  const setFilter = useCallback((patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    router.replace(`/custom${next.toString() ? `?${next}` : ""}`);
  }, [params, router]);

  useEffect(() => setSearch(q), [q]);
  useEffect(() => {
    if (search.trim() === q) return;
    const t = setTimeout(() => setFilter({ q: search.trim() }), 400);
    return () => clearTimeout(t);
  }, [search, q, setFilter]);

  useEffect(() => {
    const id = ++loadId.current;
    setLoading(true);
    adminApi.customRequests({ status, q })
      .then((r) => { if (id === loadId.current) { setRows(r.data); setCounts(r.counts); setError(""); } })
      .catch((e) => id === loadId.current && setError(errMsg(e)))
      .finally(() => id === loadId.current && setLoading(false));
  }, [status, q]);

  const all = CUSTOM_STATUSES.reduce((n, t) => n + (counts[t] ?? 0), 0);
  const pill = (active: boolean) => `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${active ? "bg-[#007cc2] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`;

  return (
    <div className="space-y-5">
      <p className="max-w-2xl text-sm text-slate-600">Customers ask for custom curio pieces here, in any language. Translate the request, agree the details with the customer, then send it to a seller.</p>
      <div className="app-scroll flex gap-2 overflow-x-auto pb-1">
        <button onClick={() => setFilter({ status: "" })} aria-pressed={status === ""} className={pill(status === "")}>All <span className="opacity-70">{all}</span></button>
        {CUSTOM_STATUSES.map((t) => <button key={t} onClick={() => setFilter({ status: t })} aria-pressed={status === t} className={pill(status === t)}>{CUSTOM_LABEL[t]} <span className="opacity-70">{counts[t] ?? 0}</span></button>)}
      </div>
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search custom requests" placeholder="Number, customer name or email"
          className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15" />
      </div>
      <ErrorNote message={error} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="app-scroll overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr><th className="px-4 py-3">Request</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Item</th><th className="px-4 py-3">Language</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Seller</th><th className="px-4 py-3">Received</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3"><Link href={`/custom/${r.id}`} className="font-semibold text-[#007cc2] hover:underline">{r.number}</Link></td>
                  <td className="px-4 py-3"><span className="block font-medium">{r.contact.name}</span><span className="text-xs text-slate-500">{r.contact.email}</span></td>
                  <td className="px-4 py-3 text-slate-600">{r.itemLabel} × {r.quantity}</td>
                  <td className="px-4 py-3 text-slate-600">{r.language || "-"}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${CUSTOM_STYLE[r.status]}`}>{CUSTOM_LABEL[r.status]}</span></td>
                  <td className="px-4 py-3 text-slate-600">{r.seller?.name || "-"}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDateTime(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && rows.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No custom requests match.</p>}
        {loading && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
      </div>
    </div>
  );
}

export default function CustomRequestsPage() {
  return <Suspense fallback={null}><List /></Suspense>;
}
