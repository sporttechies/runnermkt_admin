"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import { adminApi, type HeroSlide } from "@/lib/api";
import { ErrorNote, Modal, Notice, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { photoToDataUrl } from "@/lib/photo";

const stateOf = (s: HeroSlide) => {
  const now = Date.now();
  if (!s.active) return ["Off", "bg-slate-100 text-slate-500"];
  if (s.startsAt && new Date(s.startsAt).getTime() > now) return ["Scheduled", "bg-[#fff4dc] text-[#a36a00]"];
  if (s.endsAt && new Date(s.endsAt).getTime() <= now) return ["Ended", "bg-slate-100 text-slate-500"];
  return ["Showing", "bg-[#eaf5ee] text-[#1c673e]"];
};
/** <input type="datetime-local"> wants local time without a zone. */
const toLocal = (iso: string | null) => { if (!iso) return ""; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

export default function BannersPage() {
  const [rows, setRows] = useState<HeroSlide[] | null>(null);
  const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<HeroSlide | "new" | null>(null);
  const load = useCallback(() => adminApi.heroSlides().then(setRows).catch((e) => setError(errMsg(e))), []);
  useEffect(() => { load(); }, [load]);

  async function remove(s: HeroSlide) {
    if (!confirm(`Delete the banner “${s.title}”?`)) return;
    setError(""); setNotice("");
    try { await adminApi.deleteHeroSlide(s.id); setNotice("Banner deleted."); load(); } catch (e) { setError(errMsg(e)); }
  }
  async function move(i: number, dir: -1 | 1) {
    if (!rows || !rows[i + dir]) return;
    setError(""); setNotice("");
    const next = [...rows]; [next[i], next[i + dir]] = [next[i + dir], next[i]];
    try {
      // Number every banner 10, 20, 30… in its new place so the order is always clear, then save the ones that changed.
      await Promise.all(next.map((r, n) => ((n + 1) * 10 === r.sortOrder ? null : adminApi.updateHeroSlide(r.id, { sortOrder: (n + 1) * 10 }))));
      load();
    } catch (e) { setError(errMsg(e)); }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-600">The big picture slides at the top of the store home page. Each one is just a picture and a link, like Jumia. They play in the order below, left to right. Use the arrows to reorder.</p>
        <button onClick={() => { setNotice(""); setEditing("new"); }} className={`${primaryBtn} inline-flex items-center gap-2`}><Plus className="size-4" />New banner</button>
      </div>
      <ErrorNote message={error} /><Notice message={notice} />
      <div className="space-y-3">
        {(rows ?? []).map((s, i) => { const [label, cls] = stateOf(s); return (
          <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:flex-nowrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.imageUrl} alt={s.title} className="aspect-[1248/357] w-full rounded-lg border border-slate-100 object-cover sm:w-80 sm:shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{s.title} <span className={`ml-1 rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{label}</span></p>
              <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500"><Link2 className="size-3.5 shrink-0" />{s.linkUrl || "No link"}</p>
              <p className="mt-1 text-xs text-slate-400">{s.mobileImageUrl ? "Has a phone picture" : "Phones use the main picture"}{s.startsAt ? ` · from ${new Date(s.startsAt).toLocaleDateString()}` : ""}{s.endsAt ? ` · until ${new Date(s.endsAt).toLocaleDateString()}` : ""}</p>
            </div>
            <div className="flex items-center">
              <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier" className="rounded-lg p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-30"><ArrowUp className="size-4" /></button>
              <button onClick={() => move(i, 1)} disabled={i === rows!.length - 1} aria-label="Move later" className="rounded-lg p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-30"><ArrowDown className="size-4" /></button>
              <button onClick={() => { setNotice(""); setEditing(s); }} aria-label={`Edit ${s.title}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-50"><Pencil className="size-4" /></button>
              <button onClick={() => remove(s)} aria-label={`Delete ${s.title}`} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>
            </div>
          </div>); })}
      </div>
      {rows && rows.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">No banners yet, so the store shows its built-in welcome slides. Add your first banner to replace them.</p>}
      {!rows && !error && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
      {editing && <BannerModal slide={editing === "new" ? null : editing} onClose={() => setEditing(null)} onDone={(m) => { setEditing(null); setNotice(m); load(); }} />}
    </div>
  );
}

function Picker({ label, hint, shown, onPick, onRemove, ratio }: { label: string; hint: string; shown: string | null | undefined; onPick: (f: File) => void; onRemove?: () => void; ratio: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <p className="text-xs text-slate-500">{hint}</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {shown ? <img src={shown} alt="" className={`mt-2 w-full rounded-lg border border-slate-200 object-cover ${ratio}`} /> : <div className={`mt-2 grid w-full place-items-center rounded-lg bg-slate-100 text-xs text-slate-400 ${ratio}`}>No picture yet</div>}
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={() => ref.current?.click()} className={ghostBtn}>{shown ? "Change picture" : "Choose picture"}</button>
        {shown && onRemove && <button type="button" onClick={onRemove} className={ghostBtn}>Remove</button>}
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onPick(f); }} />
      </div>
    </div>
  );
}

function BannerModal({ slide, onClose, onDone }: { slide: HeroSlide | null; onClose: () => void; onDone: (m: string) => void }) {
  const [image, setImage] = useState<string | undefined>(); const [mobile, setMobile] = useState<string | undefined>(); const [removeMobile, setRemoveMobile] = useState(false);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const take = async (f: File, side: number, set: (v: string) => void) => { setError(""); try { set(await photoToDataUrl(f, side, 0.88)); } catch (e) { setError(errMsg(e)); } };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!slide && !image) return setError("Choose the banner picture first.");
    const f = new FormData(e.currentTarget); const dt = (k: string) => { const v = String(f.get(k) || ""); return v ? new Date(v).toISOString() : null; };
    const body = {
      title: String(f.get("title") || "").trim(), linkUrl: String(f.get("link") || "").trim() || null, active: f.get("active") === "on",
      startsAt: dt("startsAt"), endsAt: dt("endsAt"),
      ...(image ? { imageDataUrl: image } : {}), ...(mobile ? { mobileImageDataUrl: mobile } : removeMobile ? { removeMobileImage: true } : {}),
    };
    setBusy(true); setError("");
    try { if (slide) await adminApi.updateHeroSlide(slide.id, body); else await adminApi.createHeroSlide(body); onDone(slide ? "Banner saved." : "Banner added."); } catch (err) { setError(errMsg(err)); setBusy(false); }
  }
  return (
    <Modal title={slide ? "Edit banner" : "New banner"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold">Name <span className="font-normal text-slate-500">(only you and screen readers see it)</span><input name="title" required minLength={2} maxLength={120} defaultValue={slide?.title} placeholder="Nivea Christmas sale" className={inputCls} /></label>
        <Picker label="Banner picture" hint="Best size 1248 × 357 px (wide, about 3.5 : 1). Put the text in the picture itself." ratio="aspect-[1248/357]" shown={image ?? slide?.imageUrl} onPick={(f) => take(f, 1600, setImage)} />
        <Picker label="Phone picture (optional)" hint="Best size 960 × 400 px. Without it, phones show the main picture, trimmed at the sides." ratio="aspect-[2.4/1]" shown={mobile ?? (removeMobile ? null : slide?.mobileImageUrl)} onPick={(f) => { take(f, 1000, setMobile); setRemoveMobile(false); }} onRemove={() => { setMobile(undefined); setRemoveMobile(true); }} />
        <label className="block text-sm font-semibold">Where it goes when tapped <span className="font-normal text-slate-500">(optional)</span><input name="link" defaultValue={slide?.linkUrl ?? ""} placeholder="/products?brand=nivea" className={inputCls} />
          <span className="mt-1 block text-xs font-normal text-slate-500">A page on your store, like <code>/products?brand=nike</code>, <code>/products?onSale=1</code> or <code>/sellers/shop-name</code>, or a full address starting with https://.</span></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Show from <span className="font-normal text-slate-400">(optional)</span><input name="startsAt" type="datetime-local" defaultValue={toLocal(slide?.startsAt ?? null)} className={inputCls} /></label>
          <label className="block text-sm font-semibold">Hide after <span className="font-normal text-slate-400">(optional)</span><input name="endsAt" type="datetime-local" defaultValue={toLocal(slide?.endsAt ?? null)} className={inputCls} /></label>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold"><input name="active" type="checkbox" defaultChecked={slide?.active ?? true} className="size-4 accent-[#007cc2]" />On (shown in the store)</label>
        <ErrorNote message={error} />
        <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className={ghostBtn}>Cancel</button><button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save"}</button></div>
      </form>
    </Modal>
  );
}
