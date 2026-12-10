"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { adminApi, type Category, type ProductRow, type ProductStatus } from "@/lib/api";
import { ErrorNote, errMsg } from "@/components/modal";
import { formatCents, timeAgo } from "@/lib/format";
import { PRODUCT_LABEL, PRODUCT_STYLE } from "@/lib/products";

const PAGE = 25;
const TABS: ProductStatus[] = ["pending_review", "published", "draft", "archived"];

function List() {
  const router = useRouter();
  const params = useSearchParams();
  const status = params.get("status") || "";
  const category = params.get("category") || "";
  const q = params.get("q") || "";
  const [search, setSearch] = useState(q);
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Partial<Record<ProductStatus, number>>>({});
  const [cats, setCats] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadId = useRef(0);

  const setFilter = useCallback((patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setPage(0);
    router.replace(`/products${next.toString() ? `?${next}` : ""}`);
  }, [params, router]);
  useEffect(() => { adminApi.categories().then(setCats).catch(() => {}); }, []);
  useEffect(() => setSearch(q), [q]);
  useEffect(() => {
    if (search.trim() === q) return;
    const t = setTimeout(() => setFilter({ q: search.trim() }), 400);
    return () => clearTimeout(t);
  }, [search, q, setFilter]);
  useEffect(() => {
    const id = ++loadId.current;
    setLoading(true);
    adminApi.products({ status, category, q, limit: PAGE, offset: page * PAGE })
      .then((r) => { if (id === loadId.current) { setRows(r.data); setTotal(r.total); setCounts(r.counts); setError(""); } })
      .catch((e) => id === loadId.current && setError(errMsg(e)))
      .finally(() => id === loadId.current && setLoading(false));
  }, [status, category, q, page]);

  const all = TABS.reduce((n, t) => n + (counts[t] ?? 0), 0);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const pill = (active: boolean) => `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${active ? "bg-[#007cc2] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`;

  return (
    <div className="space-y-5">
      <div className="app-scroll flex gap-2 overflow-x-auto pb-1">
        <button onClick={() => setFilter({ status: "" })} aria-pressed={status === ""} className={pill(status === "")}>All <span className="opacity-70">{all}</span></button>
        {TABS.map((t) => <button key={t} onClick={() => setFilter({ status: t })} aria-pressed={status === t} className={pill(status === t)}>{PRODUCT_LABEL[t]} <span className="opacity-70">{counts[t] ?? 0}</span></button>)}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" placeholder="Product, brand or seller"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15" />
        </div>
        <select aria-label="Category" value={category} onChange={(e) => setFilter({ category: e.target.value })} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm">
          <option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <ErrorNote message={error} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="app-scroll overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Seller</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Updated</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <Link href={`/products/${p.id}`} className="flex items-center gap-3">
                      {p.imageUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={p.imageUrl} alt="" className="size-11 rounded-lg border border-slate-200 bg-white object-contain" />
                        : <span className="size-11 rounded-lg bg-slate-100" />}
                      <span><span className="block font-semibold text-[#007cc2] hover:underline">{p.name}</span><span className="text-xs text-slate-500">{p.categoryName ?? "No category"} · {p.variantCount} option{p.variantCount === 1 ? "" : "s"}</span></span>
                    </Link>
                  </td>
                  <td className="px-4 py-3">{p.seller.name}</td>
                  <td className="px-4 py-3">{p.priceFromCents ? `From ${formatCents(p.priceFromCents, p.currency)}` : "-"}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${PRODUCT_STYLE[p.status]}`}>{PRODUCT_LABEL[p.status]}</span>
                    {p.featured && <span className="ml-1.5 rounded-full bg-[#d0ee27] px-2 py-1 text-xs font-bold text-[#102331]">Featured</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{timeAgo(p.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && rows.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No products match.</p>}
        {loading && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500">Page {page + 1} of {pages} · {total} products</span>
          <div className="flex gap-2">
            <button disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page" className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronLeft className="size-4" /></button>
            <button disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} aria-label="Next page" className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronRight className="size-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return <Suspense fallback={null}><List /></Suspense>;
}
