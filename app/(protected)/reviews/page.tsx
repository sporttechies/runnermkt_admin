"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { adminApi, type ReviewRow } from "@/lib/api";
import { ErrorNote, errMsg } from "@/components/modal";
import { formatDateTime } from "@/lib/format";

const Stars = ({ n }: { n: number }) => <span className="inline-flex" role="img" aria-label={`${n} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`size-4 ${i <= n ? "fill-[#f5a623] text-[#f5a623]" : "text-slate-300"}`} />)}</span>;

export default function ReviewsPage() {
  const [status, setStatus] = useState<"" | "published" | "hidden">("");
  const [rows, setRows] = useState<ReviewRow[] | null>(null);
  const [page, setPage] = useState(1); const [pages, setPages] = useState(1);
  const [error, setError] = useState("");
  const load = () => adminApi.reviews(status, page).then((r) => { setRows(r.data); setPages(r.pages); setError(""); }).catch((e) => setError(errMsg(e)));
  useEffect(() => { setPage(1); }, [status]);
  useEffect(() => { load(); }, [status, page]); // eslint-disable-line react-hooks/exhaustive-deps
  async function set(r: ReviewRow, s: "published" | "hidden") { try { await adminApi.setReviewStatus(r.id, s); load(); } catch (e) { setError(errMsg(e)); } }
  return (
    <div className="space-y-4">
      <p className="max-w-3xl text-sm text-slate-600">Reviews are published straight away, only from customers who received the product. Hide any that are abusive or off-topic. A hidden review no longer counts towards the rating.</p>
      <div role="tablist" aria-label="Review status" className="flex gap-2">
        {([["", "All"], ["published", "Published"], ["hidden", "Hidden"]] as const).map(([v, l]) => <button key={v} role="tab" aria-selected={status === v} onClick={() => setStatus(v)} className={`rounded-full px-4 py-2 text-sm font-semibold ${status === v ? "bg-[#007cc2] text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{l}</button>)}
      </div>
      <ErrorNote message={error} />
      {!rows && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
      {rows && rows.length === 0 && <p className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">No reviews here.</p>}
      <ul className="space-y-3">
        {(rows ?? []).map((r) => (
          <li key={r.id} className={`rounded-2xl border bg-white p-5 ${r.status === "hidden" ? "border-slate-200 opacity-70" : "border-slate-200"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{r.productName} <span className="font-normal text-slate-500">· {r.sellerName}</span></span><Stars n={r.rating} /></div>
            {r.title && <p className="mt-1 font-semibold">{r.title}</p>}
            {r.body && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{r.body}</p>}
            {r.reply && <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm"><span className="font-semibold">Seller reply:</span> {r.reply}</p>}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"><span>{r.author} · order {r.orderNumber} · {formatDateTime(r.createdAt)}</span>
              {r.status === "published" ? <button onClick={() => set(r, "hidden")} className="text-sm font-semibold text-red-600 hover:underline">Hide</button> : <button onClick={() => set(r, "published")} className="text-sm font-semibold text-[#007cc2] hover:underline">Show again</button>}</div>
          </li>
        ))}
      </ul>
      {pages > 1 && <div className="flex justify-end gap-2"><button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page" className="rounded-lg border border-slate-200 bg-white p-2 disabled:opacity-40"><ChevronLeft className="size-4" /></button><button disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page" className="rounded-lg border border-slate-200 bg-white p-2 disabled:opacity-40"><ChevronRight className="size-4" /></button></div>}
    </div>
  );
}
