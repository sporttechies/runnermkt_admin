"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { adminApi, type Product, type ReviewAction } from "@/lib/api";
import { ErrorNote, Modal, Notice, areaCls, dangerBtn, errMsg, ghostBtn, primaryBtn } from "@/components/modal";
import { formatCents, formatDateTime } from "@/lib/format";
import { PRODUCT_LABEL, PRODUCT_STYLE } from "@/lib/products";

const ACTIONS: Record<ReviewAction, { label: string; needsNote: boolean; help: string; done: string }> = {
  publish: { label: "Publish", needsNote: false, help: "The product goes live in the store and the seller is emailed.", done: "Published." },
  send_back: { label: "Send back", needsNote: true, help: "It returns to the seller's drafts with your note, and they are emailed. Say exactly what to fix.", done: "Sent back to the seller." },
  unpublish: { label: "Take down", needsNote: true, help: "The product is hidden from the store. Tell the seller why.", done: "Taken down." },
};

export default function ProductReviewPage() {
  const { id } = useParams<{ id: string }>();
  const [p, setP] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [action, setAction] = useState<ReviewAction | null>(null);
  const [cover, setCover] = useState(0);

  useEffect(() => { adminApi.product(id).then(setP).catch((e) => setError(errMsg(e))); }, [id]);

  async function feature(featured: boolean) {
    setError(""); setNotice("");
    try { setP(await adminApi.updateProduct(id, { featured })); setNotice(featured ? "Featured." : "No longer featured."); } catch (e) { setError(errMsg(e)); }
  }

  if (!p) return error ? <ErrorNote message={error} /> : <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>;
  const sellerOk = p.seller.status === "approved";
  return (
    <div className="max-w-4xl space-y-6">
      <Link href="/products" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#007cc2] hover:underline"><ArrowLeft className="size-4" />All products</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">{p.name}</h2>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${PRODUCT_STYLE[p.status]}`}>{PRODUCT_LABEL[p.status]}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          {p.status === "pending_review" && <>
            <button onClick={() => { setNotice(""); setAction("send_back"); }} className={dangerBtn}>Send back</button>
            <button disabled={!sellerOk} onClick={() => { setNotice(""); setAction("publish"); }} className={primaryBtn}>Publish</button>
          </>}
          {p.status === "published" && <>
            <button onClick={() => feature(!p.featured)} className={ghostBtn}>{p.featured ? "Remove from featured" : "Feature"}</button>
            <button onClick={() => { setNotice(""); setAction("unpublish"); }} className={dangerBtn}>Take down</button>
          </>}
        </div>
      </div>
      <ErrorNote message={error} />
      <Notice message={notice} />
      {!sellerOk && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">This seller is {p.seller.status}, so their products can&apos;t go live. <Link href={`/sellers/${p.seller.id}`} className="font-bold underline">Open seller</Link></p>}
      {p.reviewNote && p.status !== "published" && <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"><strong>Last note to the seller:</strong> {p.reviewNote}</p>}

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <section className="space-y-3">
          {p.images.length === 0 ? <div className="grid aspect-square place-items-center rounded-2xl bg-slate-100 text-sm text-slate-400">No photos</div> : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.images[cover]?.url} alt={p.images[cover]?.alt ?? p.name} className="aspect-square w-full rounded-xl border border-slate-200 bg-white object-contain" />
              <div className="flex flex-wrap gap-2">
                {p.images.map((img, i) => (
                  <button key={img.id} onClick={() => setCover(i)} aria-label={`Photo ${i + 1}`} className={`overflow-hidden rounded-lg border-2 ${i === cover ? "border-[#007cc2]" : "border-transparent"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="" className="size-14 bg-white object-contain" />
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold">Product</h3>
            <dl className="mt-2 divide-y divide-slate-100 text-sm">
              <Row label="Seller"><Link href={`/sellers/${p.seller.id}`} className="text-[#007cc2] hover:underline">{p.seller.name}</Link></Row>
              <Row label="Category">{p.categoryName}</Row>
              <Row label="Brand">{p.brand}</Row>
              <Row label="Summary">{p.summary}</Row>
              <Row label="Tags">{p.tags.join(", ")}</Row>
              <Row label="Created">{formatDateTime(p.createdAt)}</Row>
              {p.publishedAt && <Row label="First published">{formatDateTime(p.publishedAt)}</Row>}
            </dl>
            {p.description && <p className="mt-3 whitespace-pre-wrap border-t border-slate-100 pt-3 text-sm text-slate-700">{p.description}</p>}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold">Options</h3>
            <div className="app-scroll mt-2 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="py-2">Option</th><th className="py-2">Price</th><th className="py-2">Stock</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {p.variants.map((v) => (
                    <tr key={v.id} className={v.active ? "" : "opacity-60"}>
                      <td className="py-2.5 font-medium">{v.label}{!v.active && <span className="ml-1 text-xs font-normal text-slate-500">(off)</span>}{v.sku && <span className="block text-xs font-normal text-slate-500">SKU {v.sku}</span>}</td>
                      <td className="py-2.5">{formatCents(v.priceCents, p.currency)}{v.compareAtCents && <span className="ml-1.5 text-xs text-slate-400 line-through">{formatCents(v.compareAtCents, p.currency)}</span>}</td>
                      <td className="py-2.5">{v.trackStock ? v.stock : <span className="text-slate-400">Not counted</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      {action && <ActionModal id={id} action={action} onClose={() => setAction(null)} onDone={(next, msg) => { setP(next); setNotice(msg); setAction(null); }} />}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1 py-2.5 sm:grid-cols-[120px_1fr]"><dt className="text-slate-500">{label}</dt><dd className="font-medium">{children || <span className="text-slate-400">-</span>}</dd></div>;
}

function ActionModal({ id, action, onClose, onDone }: { id: string; action: ReviewAction; onClose: () => void; onDone: (p: Product, msg: string) => void }) {
  const a = ACTIONS[action];
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try { onDone(await adminApi.reviewProduct(id, action, note.trim() || undefined), a.done); } catch (err) { setError(errMsg(err)); setBusy(false); }
  }
  return (
    <Modal title={`${a.label} this product?`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">{a.help}</p>
        <label className="block text-sm font-semibold">{a.needsNote ? "Note to the seller" : "Note"} {!a.needsNote && <span className="font-normal text-slate-500">(optional)</span>}
          <textarea name="note" rows={3} required={a.needsNote} value={note} onChange={(e) => setNote(e.target.value)} className={areaCls} />
        </label>
        <ErrorNote message={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghostBtn}>Cancel</button>
          <button disabled={busy} className={action === "publish" ? primaryBtn : "rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"}>{busy ? "Working…" : a.label}</button>
        </div>
      </form>
    </Modal>
  );
}
