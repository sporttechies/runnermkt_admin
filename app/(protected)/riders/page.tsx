"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { MessageCircle, Phone, Plus, Search } from "lucide-react";
import { adminApi, type Rider } from "@/lib/api";
import { ErrorNote, Modal, Notice, dangerBtn, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";

const VEHICLE = { motorbike: "Motorbike", car: "Car / Uber", bicycle: "Bicycle", other: "Other" } as const;
/** 0712 345 678 -> 254712345678 for WhatsApp links. */
const wa = (p: string) => { const d = p.replace(/\D/g, ""); return d.startsWith("0") ? `254${d.slice(1)}` : d; };

export default function RidersPage() {
  const [rows, setRows] = useState<Rider[] | null>(null);
  const [edit, setEdit] = useState<Rider | "new" | null>(null);
  const [del, setDel] = useState<Rider | null>(null);
  const [q, setQ] = useState(""); const [vehicle, setVehicle] = useState("");
  const [error, setError] = useState(""); const [formError, setFormError] = useState(""); const [notice, setNotice] = useState(""); const [busy, setBusy] = useState(false);
  const load = () => adminApi.riders().then(setRows).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const shown = useMemo(() => (rows ?? []).filter((r) => (!vehicle || r.vehicle === vehicle) && (!q.trim() || [r.name, r.phone, r.phoneAlt, r.plate, r.area].some((v) => v?.toLowerCase().includes(q.trim().toLowerCase())))), [rows, q, vehicle]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) || "").trim() || null;
    const body = { name: String(f.get("name") || "").trim(), phone: String(f.get("phone") || "").trim(), phoneAlt: s("phoneAlt"), vehicle: f.get("vehicle") as Rider["vehicle"], plate: s("plate"), area: s("area"), notes: s("notes"), active: f.get("active") === "on" };
    setBusy(true); setFormError("");
    try {
      if (edit === "new") await adminApi.createRider(body); else if (edit) await adminApi.updateRider(edit.id, body);
      setNotice(edit === "new" ? "Rider saved." : "Changes saved."); setEdit(null); await load();
    } catch (x) { setFormError(errMsg(x)); }
    setBusy(false);
  }
  async function remove() {
    if (!del) return; setBusy(true); setFormError("");
    try { await adminApi.deleteRider(del.id); setDel(null); setNotice("Rider deleted."); await load(); } catch (x) { setFormError(errMsg(x)); }
    setBusy(false);
  }
  const r = edit && edit !== "new" ? edit : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-600">Your delivery people: motorbike riders, Uber or taxi drivers. Save their numbers here so you can call or WhatsApp them in one tap. Switch someone off when they&apos;re not available.</p>
        <button onClick={() => { setEdit("new"); setFormError(""); setNotice(""); }} className={`${primaryBtn} inline-flex items-center gap-2`}><Plus className="size-4" />Add rider</button>
      </div>
      <Notice message={notice} /><ErrorNote message={error} />
      <div className="flex flex-wrap gap-2">
        <label className="relative min-w-[220px] flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, plate or area" aria-label="Search riders" className={`${inputCls} !mt-0 pl-9`} /></label>
        <select value={vehicle} onChange={(e) => setVehicle(e.target.value)} aria-label="Filter by vehicle" className={`${inputCls} !mt-0 w-44`}><option value="">All vehicles</option>{Object.entries(VEHICLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((x) => (
          <div key={x.id} className={`rounded-2xl border border-slate-200 bg-white p-4 ${x.active ? "" : "opacity-60"}`}>
            <div className="flex items-start justify-between gap-2">
              <div><p className="font-bold">{x.name}</p><p className="text-xs text-slate-500">{VEHICLE[x.vehicle]}{x.plate ? ` · ${x.plate}` : ""}{x.area ? ` · ${x.area}` : ""}</p></div>
              {!x.active && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">Off duty</span>}
            </div>
            <p className="mt-2 text-sm font-semibold">{x.phone}{x.phoneAlt && <span className="ml-2 font-normal text-slate-500">{x.phoneAlt}</span>}</p>
            {x.notes && <p className="mt-1 text-xs text-slate-500">{x.notes}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a href={`tel:${x.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 rounded-full bg-[#007cc2] px-3 py-1.5 text-xs font-semibold text-white"><Phone className="size-3.5" />Call</a>
              <a href={`https://wa.me/${wa(x.phone)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-[#12a150] px-3 py-1.5 text-xs font-semibold text-white"><MessageCircle className="size-3.5" />WhatsApp</a>
              <span className="ml-auto whitespace-nowrap text-xs"><button onClick={() => { setEdit(x); setFormError(""); setNotice(""); }} className="font-semibold text-[#007cc2] hover:underline">Edit</button><button onClick={() => { setDel(x); setFormError(""); setNotice(""); }} className="ml-3 font-semibold text-red-600 hover:underline">Delete</button></span>
            </div>
          </div>
        ))}
      </div>
      {rows && shown.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">{rows.length === 0 ? "No riders saved yet. Add your first one." : "No riders match your search."}</p>}
      {!rows && !error && <p className="text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
      {edit && (
        <Modal title={edit === "new" ? "Add rider" : "Edit rider"} onClose={() => setEdit(null)}>
          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm font-semibold">Name<input name="name" required minLength={2} maxLength={100} defaultValue={r?.name ?? ""} className={inputCls} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-semibold">Phone<input name="phone" type="tel" required defaultValue={r?.phone ?? ""} placeholder="0712 345 678" className={inputCls} /></label>
              <label className="block text-sm font-semibold">Second phone <span className="font-normal text-slate-400">(optional)</span><input name="phoneAlt" type="tel" defaultValue={r?.phoneAlt ?? ""} className={inputCls} /></label>
              <label className="block text-sm font-semibold">Vehicle<select name="vehicle" defaultValue={r?.vehicle ?? "motorbike"} className={inputCls}>{Object.entries(VEHICLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label className="block text-sm font-semibold">Number plate <span className="font-normal text-slate-400">(optional)</span><input name="plate" maxLength={20} defaultValue={r?.plate ?? ""} placeholder="KMEA 123B" className={inputCls} /></label>
            </div>
            <label className="block text-sm font-semibold">Area <span className="font-normal text-slate-400">(optional)</span><input name="area" maxLength={120} defaultValue={r?.area ?? ""} placeholder="Iten town, Kamariny…" className={inputCls} /></label>
            <label className="block text-sm font-semibold">Notes <span className="font-normal text-slate-400">(optional)</span><input name="notes" maxLength={300} defaultValue={r?.notes ?? ""} className={inputCls} /></label>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="active" defaultChecked={r?.active ?? true} className="size-4 accent-[#007cc2]" />Available for deliveries</label>
            <ErrorNote message={formError} />
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setEdit(null)} className={ghostBtn}>Cancel</button><button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save"}</button></div>
          </form>
        </Modal>
      )}
      {del && (
        <Modal title="Delete this rider?" onClose={() => setDel(null)}>
          <p className="text-sm text-slate-600"><span className="font-semibold">{del.name}</span> ({del.phone}) will be removed from your list. To keep them but hide them for now, edit and switch off &quot;Available&quot; instead.</p>
          <div className="mt-3"><ErrorNote message={formError} /></div>
          <div className="mt-4 flex justify-end gap-2"><button onClick={() => setDel(null)} className={ghostBtn}>Keep</button><button disabled={busy} onClick={remove} className={dangerBtn}>{busy ? "Deleting…" : "Delete"}</button></div>
        </Modal>
      )}
    </div>
  );
}
