"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Languages } from "lucide-react";
import { adminApi, type CustomRequest, type CustomStatus } from "@/lib/api";
import { ErrorNote, Notice, areaCls, dangerBtn, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { formatDateTime } from "@/lib/format";
import { CUSTOM_LABEL, CUSTOM_STYLE } from "@/lib/custom";

export default function CustomRequestPage() {
  const { id } = useParams<{ id: string }>();
  const [r, setR] = useState<CustomRequest | null>(null);
  const [sellers, setSellers] = useState<{ id: string; name: string }[]>([]);
  const [brief, setBrief] = useState(""); const [price, setPrice] = useState(""); const [days, setDays] = useState("3");
  const [sellerId, setSellerId] = useState(""); const [note, setNote] = useState(""); const [message, setMessage] = useState("");
  const [error, setError] = useState(""); const [notice, setNotice] = useState(""); const [busy, setBusy] = useState("");

  const fill = useCallback((x: CustomRequest) => {
    setR(x); setBrief(x.englishBrief ?? ""); setPrice(x.priceCents == null ? "" : String(x.priceCents / 100)); setDays(String(x.estimatedDays));
    setSellerId(x.seller?.id ?? ""); setNote(x.adminNote ?? "");
  }, []);
  useEffect(() => {
    adminApi.customRequest(id).then(fill).catch((e) => setError(errMsg(e)));
    adminApi.customRequestSellers().then(setSellers).catch(() => {});
  }, [id, fill]);

  async function save(e: FormEvent) {
    e.preventDefault(); setBusy("save"); setError(""); setNotice("");
    const shillings = price.trim() === "" ? null : Number(price);
    if (shillings !== null && (!Number.isFinite(shillings) || shillings < 0)) { setError("Enter the price as a number, in shillings."); setBusy(""); return; }
    const d = Number(days);
    if (!Number.isInteger(d) || d < 1 || d > 90) { setError("Days to make must be a whole number from 1 to 90."); setBusy(""); return; }
    try {
      fill(await adminApi.updateCustomRequest(id, { englishBrief: brief.trim() || null, adminNote: note.trim() || null, priceCents: shillings === null ? null : Math.round(shillings * 100), estimatedDays: d, sellerId: sellerId || null }));
      setNotice("Saved.");
    } catch (x) { setError(errMsg(x)); }
    setBusy("");
  }
  async function move(status: CustomStatus, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(status); setError(""); setNotice("");
    try {
      fill(await adminApi.setCustomRequestStatus(id, { status, message: message.trim() || undefined }));
      setMessage(""); setNotice(status === "with_seller" ? "Sent to the seller. They will reply with a price." : status === "confirmed" ? "Confirmed. The customer and the seller were emailed." : `Marked as ${CUSTOM_LABEL[status].toLowerCase()}. The customer was emailed.`);
    } catch (x) { setError(errMsg(x)); }
    setBusy("");
  }

  if (!r) return <div className="space-y-4"><ErrorNote message={error} /><p className="text-sm text-slate-500">{error ? "" : "Loading…"}</p></div>;
  const savedSeller = !!r.seller;
  const translate = `https://translate.google.com/?sl=auto&tl=en&op=translate&text=${encodeURIComponent(r.description)}`;
  const closed = r.status === "completed" || r.status === "cancelled";

  return (
    <div className="space-y-5">
      <Link href="/custom" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#007cc2] hover:underline"><ArrowLeft className="size-4" />All custom requests</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold">{r.number}</h2>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${CUSTOM_STYLE[r.status]}`}>{CUSTOM_LABEL[r.status]}</span>
        <span className="text-sm text-slate-500">{r.itemLabel} × {r.quantity} · received {formatDateTime(r.createdAt)}</span>
      </div>
      <ErrorNote message={error} />
      {notice && <Notice message={notice} />}
      {r.sellerNote && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><strong>Note from the seller:</strong> {r.sellerNote}</div>}

      {r.sellerQuote && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-fuchsia-200 bg-fuchsia-50 px-4 py-3 text-sm text-fuchsia-950">
          <p><strong>{r.seller?.name}</strong> quoted <strong>KES {(r.sellerQuote.priceCents / 100).toLocaleString("en-US")}</strong> for making it, in <strong>{r.sellerQuote.days} day{r.sellerQuote.days === 1 ? "" : "s"}</strong>. This is what the seller needs; add your part and set the customer&apos;s price below.</p>
          {!closed && <button type="button" onClick={() => { setPrice(String(r.sellerQuote!.priceCents / 100)); setDays(String(r.sellerQuote!.days)); setNotice("Price and days copied from the seller. Add your part, then press Save details."); }} className={`${ghostBtn} !py-1.5`}>Use as starting point</button>}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">What the customer wrote{r.language ? ` (${r.language})` : ""}</h3>
            <a href={translate} target="_blank" rel="noreferrer" className={`${ghostBtn} inline-flex items-center gap-1.5 !px-3 !py-1.5`}><Languages className="size-4" />Translate to English</a>
          </div>
          <p className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-relaxed">{r.description}</p>
          {r.imageUrl && (
            <a href={r.imageUrl} target="_blank" rel="noreferrer" className="block w-fit">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.imageUrl} alt="Reference design from the customer" className="max-h-64 rounded-xl border border-slate-200 object-contain" />
            </a>
          )}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-slate-100 pt-4 text-sm">
            <dt className="text-slate-500">Customer</dt><dd className="font-medium">{r.contact.name}</dd>
            <dt className="text-slate-500">Email</dt><dd className="break-all"><a className="text-[#007cc2] hover:underline" href={`mailto:${r.contact.email}`}>{r.contact.email}</a></dd>
            <dt className="text-slate-500">Phone</dt><dd><a className="text-[#007cc2] hover:underline" href={`tel:${r.contact.phone}`}>{r.contact.phone}</a></dd>
            <dt className="text-slate-500">Country</dt><dd>{r.contact.country || "-"}</dd>
            <dt className="text-slate-500">Language</dt><dd>{r.language || "-"}</dd>
          </dl>
        </section>

        <form onSubmit={save} className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="font-semibold">Details for the seller</h3>
          <label className="block text-sm font-semibold">English brief
            <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={5} maxLength={3000} className={areaCls} />
            <span className="mt-1 block text-xs font-normal text-slate-500">Paste the English translation here. The seller sees this, not the customer details.</span>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Price (KES)<input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="e.g. 1500" className={inputCls} /></label>
            <label className="block text-sm font-semibold">Days to make<input value={days} onChange={(e) => setDays(e.target.value)} inputMode="numeric" className={inputCls} /></label>
          </div>
          <label className="block text-sm font-semibold">Seller
            <select value={sellerId} onChange={(e) => setSellerId(e.target.value)} className={inputCls}>
              <option value="">Not chosen yet</option>
              {sellers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Internal note
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={2000} className={areaCls} />
            <span className="mt-1 block text-xs font-normal text-slate-500">Only staff see this.</span>
          </label>
          <button disabled={busy !== ""} className={primaryBtn}>{busy === "save" ? "Saving…" : "Save details"}</button>
        </form>
      </div>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-semibold">Move it along</h3>
        <label className="block text-sm font-semibold">Message to the customer
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={1000} className={areaCls} />
          <span className="mt-1 block text-xs font-normal text-slate-500">Sent to the customer by email, in the language they wrote if you can. Optional, except when marking contacted.</span>
        </label>
        {r.message && <p className="text-xs text-slate-500">Last message sent: “{r.message}”</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy !== "" || closed} onClick={() => move("contacted")} className={ghostBtn}>Mark contacted</button>
          <button type="button" disabled={busy !== "" || closed || !savedSeller} onClick={() => move("with_seller")} title={savedSeller ? "" : "Choose a seller and save the details first"} className={r.status === "new" || r.status === "contacted" ? primaryBtn : ghostBtn}>{r.status === "new" || r.status === "contacted" ? "Ask seller for a price" : "Ask seller again"}</button>
          <button type="button" disabled={busy !== "" || closed || !savedSeller || r.priceCents == null} onClick={() => move("confirmed")} title={r.priceCents == null ? "Save the price for the customer first" : ""} className={r.status === "quoted" ? primaryBtn : ghostBtn}>Confirm price to customer</button>
          <button type="button" disabled={busy !== "" || closed} onClick={() => move("in_progress")} className={ghostBtn}>Mark in progress</button>
          <button type="button" disabled={busy !== "" || closed} onClick={() => move("ready")} className={ghostBtn}>Mark ready</button>
          <button type="button" disabled={busy !== "" || closed} onClick={() => move("completed")} className={ghostBtn}>Mark completed</button>
          <button type="button" disabled={busy !== "" || closed} onClick={() => move("cancelled", "Cancel this custom request? The customer will be emailed.")} className={dangerBtn}>Cancel request</button>
        </div>
        {!savedSeller && !closed && <p className="text-xs text-slate-500">To ask a seller for a price, choose one above and save the details first. Once the seller replies and you have saved the customer's price, press Confirm price to customer: that emails the customer and tells the seller to start.</p>}
      </section>
    </div>
  );
}
