"use client";

import { FormEvent, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { adminApi, type DeliveryPoint } from "@/lib/api";
import { ErrorNote, Modal, Notice, dangerBtn, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { formatCents } from "@/lib/format";
import { POINT_TYPE } from "@/lib/orders";

export default function DeliveryPage() {
  const [rows, setRows] = useState<DeliveryPoint[] | null>(null);
  const [edit, setEdit] = useState<DeliveryPoint | "new" | null>(null);
  const [del, setDel] = useState<DeliveryPoint | null>(null);
  const [error, setError] = useState(""); const [formError, setFormError] = useState(""); const [notice, setNotice] = useState(""); const [busy, setBusy] = useState(false);
  const load = () => adminApi.deliveryPoints().then(setRows).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) || "").trim() || null;
    const fee = Number(String(f.get("fee") || "0").replace(/,/g, ""));
    if (!Number.isFinite(fee) || fee < 0) return setFormError("Enter the fee as a number, for example 100.");
    const sort = Number(f.get("sort") || 0);
    if (!Number.isInteger(sort) || sort < 0) return setFormError("Order must be a whole number, 0 or more.");
    const loc = String(f.get("location") || "").trim(); let latitude: number | null = null, longitude: number | null = null;
    if (loc) {
      const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(loc);
      if (!m || Math.abs(Number(m[1])) > 90 || Math.abs(Number(m[2])) > 180) return setFormError("Paste the location as two numbers, for example 0.6726, 35.5084 (right-click the place in Google Maps and tap the numbers to copy).");
      latitude = Number(m[1]); longitude = Number(m[2]);
    }
    const body = { latitude, longitude, name: String(f.get("name") || "").trim(), type: f.get("type") as DeliveryPoint["type"], feeCents: Math.round(fee * 100), estimatedDays: s("days"), description: s("description"), active: f.get("active") === "on", sortOrder: sort };
    setBusy(true); setFormError("");
    try {
      if (edit === "new") await adminApi.createDeliveryPoint(body); else if (edit) await adminApi.updateDeliveryPoint(edit.id, body);
      setNotice(edit === "new" ? "Delivery point added." : "Saved."); setEdit(null); await load();
    } catch (x) { setFormError(errMsg(x)); }
    setBusy(false);
  }
  async function toggle(p: DeliveryPoint) {
    setError("");
    try { await adminApi.updateDeliveryPoint(p.id, { name: p.name, type: p.type, feeCents: p.feeCents, estimatedDays: p.estimatedDays, description: p.description, latitude: p.latitude, longitude: p.longitude, active: !p.active, sortOrder: p.sortOrder }); await load(); } catch (x) { setError(errMsg(x)); }
  }
  async function remove() {
    if (!del) return;
    setBusy(true); setFormError("");
    try { await adminApi.deleteDeliveryPoint(del.id); setDel(null); setNotice("Deleted."); await load(); } catch (x) { setFormError(errMsg(x)); }
    setBusy(false);
  }
  const p = edit && edit !== "new" ? edit : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-600">Where RunnerMKT delivers. Customers choose one at checkout and pay its fee once per order. A pickup station with a fee of 0 is free to collect from. Switching a point off hides it from checkout; old orders keep their own copy.</p>
        <button onClick={() => { setEdit("new"); setFormError(""); setNotice(""); }} className={`${primaryBtn} inline-flex items-center gap-2`}><Plus className="size-4" />Add delivery point</button>
      </div>
      <Notice message={notice} /><ErrorNote message={error} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="app-scroll overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Fee</th><th className="px-4 py-3">Time</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Active</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(rows ?? []).map((r) => (
                <tr key={r.id} className={`hover:bg-slate-50/60 ${r.active ? "" : "text-slate-400"}`}>
                  <td className="px-4 py-3"><span className="font-semibold">{r.name}</span>{r.description && <span className="block text-xs text-slate-500">{r.description}</span>}</td>
                  <td className="px-4 py-3">{POINT_TYPE[r.type]}</td>
                  <td className="px-4 py-3 font-semibold">{r.feeCents === 0 ? "Free" : formatCents(r.feeCents, "KES")}</td>
                  <td className="px-4 py-3">{r.estimatedDays ?? "-"}</td>
                  <td className="px-4 py-3">{r.orders}</td>
                  <td className="px-4 py-3"><input type="checkbox" checked={r.active} onChange={() => toggle(r)} aria-label={`${r.name} is active`} className="size-4 accent-[#007cc2]" /></td>
                  <td className="whitespace-nowrap px-4 py-3 text-right"><button onClick={() => { setEdit(r); setFormError(""); setNotice(""); }} className="font-semibold text-[#007cc2] hover:underline">Edit</button><button onClick={() => { setDel(r); setFormError(""); setNotice(""); }} className="ml-4 font-semibold text-red-600 hover:underline">Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows && rows.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No delivery points yet. Customers can&apos;t check out until you add one.</p>}
        {!rows && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
      </div>
      {edit && (
        <Modal title={edit === "new" ? "Add delivery point" : "Edit delivery point"} onClose={() => setEdit(null)}>
          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm font-semibold">Name<input name="name" required minLength={2} maxLength={120} defaultValue={p?.name ?? ""} className={inputCls} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-semibold">Type<select name="type" defaultValue={p?.type ?? "camp"} className={inputCls}><option value="camp">Camp</option><option value="center">Town centre</option><option value="pickup">Pickup station</option></select></label>
              <label className="block text-sm font-semibold">Fee (KES)<input name="fee" inputMode="decimal" required defaultValue={p ? p.feeCents / 100 : 100} className={inputCls} /></label>
              <label className="block text-sm font-semibold">Delivery time <span className="font-normal text-slate-400">(optional)</span><input name="days" maxLength={40} placeholder="Same day" defaultValue={p?.estimatedDays ?? ""} className={inputCls} /></label>
              <label className="block text-sm font-semibold">Order in list<input name="sort" inputMode="numeric" defaultValue={p?.sortOrder ?? 0} className={inputCls} /></label>
            </div>
            <label className="block text-sm font-semibold">Description <span className="font-normal text-slate-400">(e.g. the pickup station&apos;s address)</span><input name="description" maxLength={200} defaultValue={p?.description ?? ""} className={inputCls} /></label>
            <label className="block text-sm font-semibold">Map location <span className="font-normal text-slate-400">(optional; lets customers get directions)</span>
              <input name="location" defaultValue={p?.latitude != null && p?.longitude != null ? `${p.latitude}, ${p.longitude}` : ""} placeholder="0.6726, 35.5084" className={inputCls} />
              <span className="mt-1 block text-xs font-normal text-slate-500">In Google Maps, right-click the exact spot, click the two numbers at the top of the menu to copy them, then paste here. Without it, directions search for the place by its name.</span></label>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} className="size-4 accent-[#007cc2]" />Available at checkout</label>
            <ErrorNote message={formError} />
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setEdit(null)} className={ghostBtn}>Cancel</button><button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save"}</button></div>
          </form>
        </Modal>
      )}
      {del && (
        <Modal title="Delete this delivery point?" onClose={() => setDel(null)}>
          <p className="text-sm text-slate-600"><span className="font-semibold">{del.name}</span> will disappear from checkout. {del.orders > 0 ? `${del.orders} earlier order${del.orders === 1 ? "" : "s"} keep their own copy of the name and fee.` : ""} To hide it for a while instead, switch it off.</p>
          <div className="mt-3"><ErrorNote message={formError} /></div>
          <div className="mt-4 flex justify-end gap-2"><button onClick={() => setDel(null)} className={ghostBtn}>Keep it</button><button disabled={busy} onClick={remove} className={dangerBtn}>{busy ? "Deleting…" : "Delete"}</button></div>
        </Modal>
      )}
    </div>
  );
}
