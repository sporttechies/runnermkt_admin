"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, type FinanceRow } from "@/lib/api";
import { ErrorNote, errMsg } from "@/components/modal";
import { formatCents } from "@/lib/format";

export default function FinancePage() {
  const [d, setD] = useState<{ data: FinanceRow[]; totals: { commissionCents: number; salesCents: number; owedToUsCents: number; weOweCents: number } } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { adminApi.finance().then(setD).catch((e) => setError(errMsg(e))); }, []);
  if (error) return <ErrorNote message={error} />;
  if (!d) return <p className="py-10 text-center text-sm text-slate-500" aria-busy="true">Loading…</p>;
  const t = d.totals, cur = "KES";
  return (
    <div className="space-y-6">
      <p className="max-w-3xl text-sm text-slate-600">RunnerMKT collects every payment, cash on delivery included, and owes each seller their items less commission. Record each payout you make on the seller&apos;s page.</p>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[["We owe sellers", formatCents(t.weOweCents, cur), t.weOweCents > 0], ["Sellers owe us", formatCents(t.owedToUsCents, cur), false], ["Commission earned", formatCents(t.commissionCents, cur), false], ["Delivered sales (items)", formatCents(t.salesCents, cur), false]].map(([l, v, hot]) => (
          <div key={l as string} className={`rounded-2xl border bg-white p-5 ${hot ? "border-[#f1dfae]" : "border-slate-200"}`}><p className="text-sm text-slate-500">{l as string}</p><p className="mt-1 text-2xl font-bold">{v as string}</p></div>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="app-scroll overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Seller</th><th className="px-4 py-3">Rate</th><th className="px-4 py-3">Delivered</th><th className="px-4 py-3">Sales</th><th className="px-4 py-3">Commission</th><th className="px-4 py-3 text-right">Balance</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {d.data.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3"><Link href={`/finance/${r.id}`} className="font-semibold text-[#007cc2] hover:underline">{r.name}</Link>{r.status !== "approved" && <span className="ml-2 text-xs text-slate-500">{r.status}</span>}</td>
                  <td className="px-4 py-3">{r.commissionPercent}%</td>
                  <td className="px-4 py-3">{r.deliveredOrders}</td>
                  <td className="px-4 py-3">{formatCents(r.salesCents, cur)}</td>
                  <td className="px-4 py-3">{formatCents(r.commissionCents, cur)}</td>
                  <td className={`px-4 py-3 text-right font-semibold ${r.balanceCents < 0 ? "text-red-600" : r.balanceCents > 0 ? "text-[#17633e]" : "text-slate-500"}`}>{r.balanceCents === 0 ? "Settled" : r.balanceCents < 0 ? `Seller owes us ${formatCents(-r.balanceCents, cur)}` : `We owe the seller ${formatCents(r.balanceCents, cur)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {d.data.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No sellers yet.</p>}
      </div>
    </div>
  );
}
