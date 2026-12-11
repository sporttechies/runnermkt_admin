"use client";

import { FormEvent, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { adminApi, type Coupon, type CouponInput } from "@/lib/api";
import { ErrorNote, Modal, Notice, dangerBtn, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { formatCents, formatDateTime } from "@/lib/format";

const CUR = "KES";
const describe = (c: Coupon) => (c.kind === "percent" ? `${c.value}% off${c.maxDiscountCents ? ` (up to ${formatCents(c.maxDiscountCents, CUR)})` : ""}` : `${formatCents(c.value, CUR)} off`);
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
function state(c: Coupon) {
  const now = Date.now();
  if (!c.active) return ["Off", "bg-slate-100 text-slate-600"];
  if (c.expiresAt && new Date(c.expiresAt).getTime() < now) return ["Expired", "bg-red-50 text-red-700"];
  if (c.startsAt && new Date(c.startsAt).getTime() > now) return ["Scheduled", "bg-sky-50 text-sky-700"];
  if (c.maxUses != null && c.usedCount >= c.maxUses) return ["Used up", "bg-[#fff4dc] text-[#a36a00]"];
  return ["Active", "bg-[#e6f4ec] text-[#17633e]"];
}

export default function CouponsPage() {
  const [rows, setRows] = useState<Coupon[] | null>(null);
  const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);
  const load = () => adminApi.coupons().then(setRows).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  async function toggle(c: Coupon) { try { await adminApi.updateCoupon(c.id, { active: !c.active }); load(); } catch (e) { setError(errMsg(e)); } }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-3xl text-sm text-slate-600">Coupons take money off the items in a cart (never the delivery fee). RunnerMKT pays for them: sellers still receive their full price, and the discount is credited to the seller&apos;s account when the order is delivered.</p>
        <button onClick={() => setEditing("new")} className={`${primaryBtn} inline-flex items-center gap-2`}><Plus className="size-4" />New coupon</button>
      </div>
      <Notice message={notice} /><ErrorNote message={error} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="app-scroll overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Discount</th><th className="px-4 py-3">Used</th><th className="px-4 py-3">Valid</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(rows ?? []).map((c) => { const [label, tone] = state(c); return (
                <tr key={c.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3"><span className="font-mono font-bold">{c.code}</span>{c.description && <span className="block text-xs text-slate-500">{c.description}</span>}</td>
                  <td className="px-4 py-3">{describe(c)}{c.minSubtotalCents > 0 && <span className="block text-xs text-slate-500">Min. spend {formatCents(c.minSubtotalCents, CUR)}</span>}</td>
                  <td className="px-4 py-3">{c.usedCount}{c.maxUses != null ? ` / ${c.maxUses}` : ""}{c.oncePerCustomer && <span className="block text-xs text-slate-500">Once per customer</span>}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{c.startsAt ? formatDateTime(c.startsAt) : "Now"}<br />{c.expiresAt ? `to ${formatDateTime(c.expiresAt)}` : "No end date"}</td>
                  <td className="px-4 py-3"><span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{label}</span></td>
                  <td className="whitespace-nowrap px-4 py-3 text-right"><button onClick={() => setEditing(c)} className="mr-3 font-semibold text-[#007cc2] hover:underline">Edit</button><button onClick={() => toggle(c)} className="font-semibold text-slate-600 hover:underline">{c.active ? "Switch off" : "Switch on"}</button></td>
                </tr>); })}
            </tbody>
          </table>
        </div>
        {rows && rows.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No coupons yet. Create one to run a promotion.</p>}
        {!rows && <p className="py-6 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>}
      </div>
      {editing && <CouponForm coupon={editing === "new" ? null : editing} onClose={() => setEditing(null)} onDone={(m) => { setEditing(null); setNotice(m); load(); }} />}
    </div>
  );
}

function CouponForm({ coupon: c, onClose, onDone }: { coupon: Coupon | null; onClose: () => void; onDone: (message: string) => void }) {
  const [kind, setKind] = useState<"percent" | "fixed">(c?.kind ?? "percent");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget); const s = (k: string) => String(f.get(k) || "").trim();
    const money = (k: string) => (s(k) === "" ? null : Math.round(Number(s(k)) * 100));
    const value = kind === "percent" ? Number(s("value")) : Math.round(Number(s("value")) * 100);
    if (!Number.isFinite(value) || value <= 0) return setError("Enter the discount amount.");
    const body: CouponInput = {
      code: s("code"), description: s("description") || null, kind, value, minSubtotalCents: money("min") ?? 0, maxDiscountCents: kind === "percent" ? money("cap") : null,
      maxUses: s("uses") === "" ? null : Number(s("uses")), oncePerCustomer: f.get("once") === "on", startsAt: s("starts") ? new Date(s("starts")).toISOString() : null,
      expiresAt: s("ends") ? new Date(s("ends")).toISOString() : null, active: f.get("active") === "on",
    };
    setBusy(true); setError("");
    try { c ? await adminApi.updateCoupon(c.id, body) : await adminApi.createCoupon(body); onDone(c ? "Coupon saved." : "Coupon created."); } catch (x) { setError(errMsg(x)); setBusy(false); }
  }
  async function remove() {
    if (!c) return; setBusy(true);
    try { await adminApi.deleteCoupon(c.id); onDone("Coupon deleted."); } catch (x) { setError(errMsg(x)); setBusy(false); }
  }
  return (
    <Modal title={c ? `Edit ${c.code}` : "New coupon"} onClose={onClose} wide>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">Code<input name="code" required defaultValue={c?.code} placeholder="WELCOME10" maxLength={30} className={`${inputCls} uppercase`} /></label>
        <label className="text-sm font-semibold">Note <span className="font-normal text-slate-400">(shown at checkout)</span><input name="description" defaultValue={c?.description ?? ""} maxLength={120} className={inputCls} /></label>
        <label className="text-sm font-semibold">Type<select value={kind} onChange={(e) => setKind(e.target.value as "percent" | "fixed")} className={inputCls}><option value="percent">Percentage off</option><option value="fixed">Fixed amount off</option></select></label>
        <label className="text-sm font-semibold">{kind === "percent" ? "Percent (1 to 100)" : `Amount (${CUR})`}<input name="value" inputMode="decimal" required defaultValue={c ? (kind === "percent" ? c.value : c.value / 100) : ""} className={inputCls} /></label>
        <label className="text-sm font-semibold">Minimum spend on items <span className="font-normal text-slate-400">(optional)</span><input name="min" inputMode="decimal" defaultValue={c && c.minSubtotalCents ? c.minSubtotalCents / 100 : ""} className={inputCls} /></label>
        {kind === "percent" && <label className="text-sm font-semibold">Largest discount <span className="font-normal text-slate-400">(optional)</span><input name="cap" inputMode="decimal" defaultValue={c?.maxDiscountCents ? c.maxDiscountCents / 100 : ""} className={inputCls} /></label>}
        <label className="text-sm font-semibold">Total uses allowed <span className="font-normal text-slate-400">(empty = unlimited)</span><input name="uses" inputMode="numeric" defaultValue={c?.maxUses ?? ""} className={inputCls} /></label>
        <label className="text-sm font-semibold">Starts <span className="font-normal text-slate-400">(optional)</span><input name="starts" type="datetime-local" defaultValue={toLocal(c?.startsAt ?? null)} className={inputCls} /></label>
        <label className="text-sm font-semibold">Ends <span className="font-normal text-slate-400">(optional)</span><input name="ends" type="datetime-local" defaultValue={toLocal(c?.expiresAt ?? null)} className={inputCls} /></label>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="once" defaultChecked={c?.oncePerCustomer ?? true} className="size-4 accent-[#007cc2]" />One use per customer email</label>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} className="size-4 accent-[#007cc2]" />Active</label>
        <div className="sm:col-span-2"><ErrorNote message={error} /></div>
        <div className="flex items-center justify-between gap-2 sm:col-span-2">
          {c && c.usedCount === 0 ? <button type="button" disabled={busy} onClick={remove} className={dangerBtn}>Delete</button> : <span />}
          <span className="flex gap-2"><button type="button" onClick={onClose} className={ghostBtn}>Cancel</button><button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save coupon"}</button></span>
        </div>
      </form>
    </Modal>
  );
}
