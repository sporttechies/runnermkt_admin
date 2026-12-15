"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, type Verification } from "@/lib/api";
import { ErrorNote, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { timeAgo } from "@/lib/format";

const LABEL = { missing: "Not uploaded", submitted: "Waiting for review", accepted: "Accepted", rejected: "Rejected" } as const;
const STYLE = { missing: "bg-slate-100 text-slate-600", submitted: "bg-[#fff4dc] text-[#a36a00]", accepted: "bg-[#e5f5ec] text-[#0d7a3d]", rejected: "bg-red-50 text-red-700" } as const;

export function VerificationPanel({ sellerId, onChange }: { sellerId: string; onChange?: () => void }) {
  const [v, setV] = useState<Verification | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const load = useCallback(() => adminApi.verification(sellerId).then(setV).catch((e) => setError(errMsg(e))), [sellerId]);
  useEffect(() => { load(); }, [load]);

  async function run(fn: () => Promise<Verification>) {
    setBusy(true); setError("");
    try { setV(await fn()); setNote(""); onChange?.(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  const open = (kind: string) => adminApi.openDocument(sellerId, kind).catch((e) => setError(errMsg(e)));

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">Verification documents</h3>
        {v && <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${v.verified ? "bg-[#e5f5ec] text-[#0d7a3d]" : "bg-slate-100 text-slate-600"}`}>{v.verified ? "Verified seller" : "Not verified"}</span>}
      </div>
      <p className="text-sm text-slate-500">A seller is verified once both documents are accepted. Check that the business certificate is an original copy and the KRA PIN matches the business.</p>
      <ErrorNote message={error} />
      {v?.documents.map((d) => (
        <div key={d.kind} className="rounded-xl border border-slate-200 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="text-sm font-semibold">{d.label}</p>{d.filename && <p className="text-xs text-slate-500">{d.filename}{d.submittedAt ? ` · ${timeAgo(d.submittedAt)}` : ""}</p>}</div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STYLE[d.status]}`}>{LABEL[d.status]}</span>
          </div>
          {d.status !== "missing" && <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => open(d.kind)} className={ghostBtn}>View document</button>
            {d.status === "submitted" && <>
              <button type="button" disabled={busy} onClick={() => run(() => adminApi.reviewDocument(sellerId, d.kind, "accepted"))} className={primaryBtn}>Accept</button>
              <button type="button" disabled={busy} onClick={() => { if (!note.trim()) return setError("Write what the seller should fix in the box below, then press Reject."); run(() => adminApi.reviewDocument(sellerId, d.kind, "rejected", note.trim())); }} className={ghostBtn}>Reject</button>
            </>}
          </div>}
          {d.status === "rejected" && d.note && <p className="mt-2 text-xs text-slate-600">Sent to seller: {d.note}</p>}
        </div>
      ))}
      {v && (v.documents.some((d) => d.status === "submitted") || v.verified) && (
        <label className="block text-sm font-semibold">Note to the seller <span className="font-normal text-slate-500">(needed to reject or to remove the badge)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={inputCls} placeholder="For example: the certificate photo is blurry" />
        </label>
      )}
      {v?.verified && <button type="button" disabled={busy} onClick={() => { if (note.trim().length < 3) return setError("Write why in the note box first."); run(() => adminApi.revokeVerification(sellerId, note.trim())); }} className={ghostBtn}>Remove verified badge</button>}
    </section>
  );
}
