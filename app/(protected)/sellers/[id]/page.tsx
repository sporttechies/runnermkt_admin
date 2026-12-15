"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { adminApi, type Seller, type SellerAction } from "@/lib/api";
import { ErrorNote, Modal, Notice, areaCls, dangerBtn, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { VerificationPanel } from "@/components/verification-panel";
import { formatDateTime, timeAgo } from "@/lib/format";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/sellers";

const ACTIONS: Record<SellerAction, { label: string; needsNote: boolean; help: string; done: string }> = {
  approve: { label: "Approve", needsNote: false, help: "The seller can start adding products. They get an email.", done: "Seller approved." },
  reject: { label: "Reject", needsNote: true, help: "Tell the seller why. They see this note and get an email.", done: "Application rejected." },
  suspend: { label: "Suspend", needsNote: true, help: "Their products are hidden and they can't make changes. Tell them why.", done: "Seller suspended." },
  reinstate: { label: "Reinstate", needsNote: false, help: "The seller is active again. They get an email.", done: "Seller reinstated." },
};
const MOVES: Record<Seller["status"], SellerAction[]> = { pending: ["approve", "reject"], approved: ["suspend"], suspended: ["reinstate"], rejected: ["approve"] };

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1 py-2.5 sm:grid-cols-[160px_1fr]"><dt className="text-sm text-slate-500">{label}</dt><dd className="text-sm font-medium">{children || <span className="text-slate-400">-</span>}</dd></div>;
}

export default function SellerPage() {
  const { id } = useParams<{ id: string }>();
  const [s, setS] = useState<Seller | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [action, setAction] = useState<SellerAction | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => adminApi.seller(id).then(setS).catch((e) => setError(errMsg(e))), [id]);
  useEffect(() => { load(); }, [load]);

  async function saveDetails(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError(""); setNotice("");
    try {
      const next = await adminApi.updateSeller(id, { commissionPercent: Number(f.get("commission")), isOfficial: f.get("official") === "on", adminNotes: String(f.get("notes") || "").trim() || null });
      setS(next); setNotice("Saved.");
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  }

  if (!s) return error ? <ErrorNote message={error} /> : <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>;
  return (
    <div className="max-w-4xl space-y-6">
      <Link href="/sellers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#007cc2] hover:underline"><ArrowLeft className="size-4" />All sellers</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">{s.name}</h2>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[s.status]}`}>{STATUS_LABEL[s.status]}</span>
        <div className="ml-auto flex gap-2">
          {MOVES[s.status].map((a) => (
            <button key={a} onClick={() => { setNotice(""); setError(""); setAction(a); }} className={a === "reject" || a === "suspend" ? dangerBtn : primaryBtn}>{s.status === "rejected" && a === "approve" ? "Approve after all" : ACTIONS[a].label}</button>
          ))}
        </div>
      </div>
      <ErrorNote message={error} />
      <Notice message={notice} />
      {s.reviewNote && s.status !== "approved" && <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"><strong>Note sent to the seller:</strong> {s.reviewNote}</p>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-bold">Application</h3>
        <dl className="mt-2 divide-y divide-slate-100">
          <Row label="Contact">{s.contactName}</Row>
          <Row label="Email">{s.contactEmail}{!s.emailVerified && <span className="ml-2 rounded-full bg-[#fff4dc] px-2 py-0.5 text-xs font-semibold text-[#a36a00]">Not confirmed</span>}</Row>
          <Row label="Phone">{s.contactPhone}</Row>
          <Row label="Location">{[s.address, s.city, s.country].filter(Boolean).join(", ")}</Row>
          <Row label="Website">{s.websiteUrl && <a href={s.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-[#007cc2] hover:underline">{s.websiteUrl}</a>}</Row>
          <Row label="What they sell">{s.description && <span className="whitespace-pre-wrap">{s.description}</span>}</Row>
          <Row label="Payout details">{s.payoutDetails && <span className="whitespace-pre-wrap">{s.payoutDetails}</span>}</Row>
          <Row label="Applied">{formatDateTime(s.createdAt)}</Row>
          <Row label="Last sign-in">{s.lastLoginAt ? timeAgo(s.lastLoginAt) : "Never"}</Row>
          {s.approvedAt && <Row label="First approved">{formatDateTime(s.approvedAt)}</Row>}
        </dl>
      </section>

      <VerificationPanel sellerId={id} onChange={load} />

      <form onSubmit={saveDetails} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="font-bold">Terms and notes</h3>
        <label className="block text-sm font-semibold">Commission (%)<span className="ml-1 font-normal text-slate-500">taken from each sale</span>
          <input name="commission" type="number" min={0} max={100} step="0.1" required defaultValue={s.commissionPercent} className={`${inputCls} max-w-[160px]`} />
        </label>
        <label className="flex items-start gap-3 rounded-xl bg-blue-50/60 p-3 text-sm">
          <input name="official" type="checkbox" defaultChecked={s.isOfficial} className="mt-0.5 size-4" />
          <span><span className="font-semibold">Official store</span><span className="block text-slate-600">Verified brand shop (for example Adidas or Nike). Shoppers see an &quot;Official store&quot; badge on its products and shop page.</span></span>
        </label>
        <label className="block text-sm font-semibold">Internal notes <span className="font-normal text-slate-500">(the seller never sees these)</span>
          <textarea name="notes" rows={3} defaultValue={s.adminNotes ?? ""} className={areaCls} />
        </label>
        <button disabled={busy} className={ghostBtn}>{busy ? "Saving…" : "Save"}</button>
      </form>

      {action && <ActionModal id={id} action={action} onClose={() => setAction(null)} onDone={(next, msg) => { setS(next); setNotice(msg); setAction(null); }} />}
    </div>
  );
}

function ActionModal({ id, action, onClose, onDone }: { id: string; action: SellerAction; onClose: () => void; onDone: (s: Seller, msg: string) => void }) {
  const a = ACTIONS[action];
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try { onDone(await adminApi.sellerAction(id, action, note.trim() || undefined), a.done); } catch (err) { setError(errMsg(err)); setBusy(false); }
  }
  return (
    <Modal title={`${a.label} this seller?`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">{a.help}</p>
        <label className="block text-sm font-semibold">{a.needsNote ? "Reason" : "Note"} {!a.needsNote && <span className="font-normal text-slate-500">(optional)</span>}
          <textarea name="note" rows={3} required={a.needsNote} value={note} onChange={(e) => setNote(e.target.value)} className={areaCls} />
        </label>
        <ErrorNote message={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghostBtn}>Cancel</button>
          <button disabled={busy} className={action === "reject" || action === "suspend" ? "rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60" : primaryBtn}>{busy ? "Working…" : a.label}</button>
        </div>
      </form>
    </Modal>
  );
}
