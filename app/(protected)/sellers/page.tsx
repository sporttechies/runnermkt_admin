"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { adminApi, type Seller, type SellerStatus } from "@/lib/api";
import { ErrorNote, errMsg } from "@/components/modal";
import { formatDateTime } from "@/lib/format";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/sellers";

const TABS: SellerStatus[] = ["pending", "approved", "suspended", "rejected"];

function List() {
  const router = useRouter();
  const params = useSearchParams();
  const status = params.get("status") || "";
  const q = params.get("q") || "";
  const [search, setSearch] = useState(q);
  const [rows, setRows] = useState<Seller[]>([]);
  const [counts, setCounts] = useState<Partial<Record<SellerStatus, number>>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadId = useRef(0);

  const setFilter = useCallback((patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    router.replace(`/sellers${next.toString() ? `?${next}` : ""}`);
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
    adminApi.sellers({ status, q })
      .then((r) => { if (id === loadId.current) { setRows(r.data); setCounts(r.counts); setError(""); } })
      .catch((e) => id === loadId.current && setError(errMsg(e)))
      .finally(() => id === loadId.current && setLoading(false));
  }, [status, q]);

  const all = TABS.reduce((n, t) => n + (counts[t] ?? 0), 0);
  const pill = (active: boolean) => `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${active ? "bg-[#007cc2] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`;

  return (
    <div className="space-y-5">
      <div className="app-scroll flex gap-2 overflow-x-auto pb-1">
        <button onClick={() => setFilter({ status: "" })} aria-pressed={status === ""} className={pill(status === "")}>All <span className="opacity-70">{all}</span></button>
        {TABS.map((t) => <button key={t} onClick={() => setFilter({ status: t })} aria-pressed={status === t} className={pill(status === t)}>{STATUS_LABEL[t]} <span className="opacity-70">{counts[t] ?? 0}</span></button>)}
      </div>
      <div className="relative w-full max-w-md">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search sellers" placeholder="Business, contact or email"
          className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15" />
      </div>
      <ErrorNote message={error} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="app-scroll overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr><th className="px-4 py-3">Seller</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Commission</th><th className="px-4 py-3">Applied</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <Link href={`/sellers/${s.id}`} className="block font-semibold text-[#007cc2] hover:underline">{s.name}</Link>
                    {s.isVerified && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Verified</span>}{s.isOfficial && <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">Official</span>}
                    <span className="block text-xs text-slate-500">{s.contactName} · {s.contactEmail}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{[s.city, s.country].filter(Boolean).join(", ") || "-"}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[s.status]}`}>{STATUS_LABEL[s.status]}</span>
                    {s.accountStatus === "disabled" && <span className="ml-1.5 rounded-full bg-red-50 px-2 py-1 text-xs font-semibold text-red-700">Sign-in off</span>}
                  </td>
                  <td className="px-4 py-3">{s.commissionPercent}%</td>
                  <td className="px-4 py-3 text-slate-500">{formatDateTime(s.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && rows.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No sellers match.</p>}
        {loading && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
      </div>
    </div>
  );
}

export default function SellersPage() {
  return <Suspense fallback={null}><List /></Suspense>;
}
