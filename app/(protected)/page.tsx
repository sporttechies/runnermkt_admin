"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { adminApi, type Overview } from "@/lib/api";
import { ErrorNote, errMsg } from "@/components/modal";
import { timeAgo } from "@/lib/format";

const ACCOUNT_LABELS: Record<string, string> = { vendor: "Sellers", customer: "Customers" };
// Later parts add keys here (seller applications, products to review, orders to process...).
const ATTENTION: Record<string, { label: string; where: string; href?: string }> = {
  productsToReview: { label: "Products to review", where: "Products", href: "/products?status=pending_review" },
  sellerApplications: { label: "Seller applications", where: "Sellers", href: "/sellers?status=pending" },
};

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`}>
      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function OverviewPage() {
  const [o, setO] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    adminApi.overview().then(setO).catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <ErrorNote message={error} />;
  if (!o) return <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>;

  const attention = Object.entries(ATTENTION).map(([k, v]) => ({ key: k, ...v, n: o.needsAttention[k] ?? 0 })).filter((a) => a.n > 0);
  const max = Math.max(1, ...o.signups.map((s) => s.count));
  const week = o.signups.slice(-7).reduce((a, s) => a + s.count, 0);
  const total = o.signups.reduce((a, s) => a + s.count, 0);
  const sys = o.system;
  const health: [string, boolean][] = [["Database", sys.database === "ok"], ["Email sending", sys.mail]];
  const failed = o.security?.failedLogins24h ?? 0;

  return (
    <div className="space-y-6">
      {failed > 0 && (
        <p role="alert" className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          <AlertTriangle className="size-4 shrink-0" />
          {failed} failed sign-in{failed === 1 ? "" : "s"} in the last 24 hours.
          <Link href="/audit?security=1" className="ml-1 font-bold underline">Review</Link>
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {["vendor", "customer"].map((t) => (
          <div key={t} className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm font-semibold text-slate-500">{ACCOUNT_LABELS[t]}</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight">{o.accounts[t]?.total ?? 0}</p>
            <p className="mt-1 text-xs text-slate-500">
              {o.accounts[t]?.active ?? 0} active{(o.accounts[t]?.unverified ?? 0) > 0 && <> · <Link href={`/accounts?type=${t}&unverified=1`} className="font-semibold text-[#007cc2] hover:underline">{o.accounts[t].unverified} unverified</Link></>}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Needs attention" className="lg:col-span-1">
          {attention.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-[#1c673e]"><CheckCircle2 className="size-4" />Nothing is waiting for review.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {attention.map((a) => (
                <li key={a.key} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{a.href ? <Link href={a.href} className="hover:underline">{a.label}</Link> : a.label}</span><span className="text-xs text-slate-500">{a.where}</span></span>
                  <span className="rounded-full bg-[#fff4dc] px-2.5 py-0.5 text-xs font-bold text-[#a36a00]">{a.n}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="New sign-ups, last 14 days" className="lg:col-span-2">
          <div className="flex items-end gap-[3px]" style={{ height: 120 }} role="img" aria-label={`${total} new accounts in the last 14 days, ${week} in the last 7`}>
            {o.signups.map((s) => (
              <div key={s.day} title={`${s.day}: ${s.count}`} className="flex-1 rounded-t bg-[#007cc2]/80" style={{ height: `${Math.max(s.count ? 6 : 2, (s.count / max) * 100)}%`, opacity: s.count ? 1 : 0.25 }} />
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-600"><strong>{week}</strong> in the last 7 days · <strong>{total}</strong> in the last 14</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="System">
          <ul className="space-y-2 text-sm">
            {health.map(([label, up]) => (
              <li key={label} className="flex items-center gap-2">
                {up ? <CheckCircle2 className="size-4 text-[#1c673e]" /> : <XCircle className="size-4 text-slate-400" />}
                <span className="flex-1">{label}</span>
                <span className={up ? "text-[#1c673e]" : "text-slate-500"}>{up ? "On" : "Not set up"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-slate-500">API version {sys.version} · up {Math.floor(sys.uptimeSeconds / 3600)} h {Math.floor((sys.uptimeSeconds % 3600) / 60)} min</p>
        </Card>

        {o.security && (
          <Card title="Recent activity">
            {o.recentActivity.length === 0 ? <p className="text-sm text-slate-500">Nothing recorded yet.</p> : (
              <ul className="divide-y divide-slate-100">
                {o.recentActivity.map((a) => (
                  <li key={a.id} className="py-2.5 text-sm">
                    <p className="font-medium">{a.summary ?? a.action}</p>
                    <p className="text-xs text-slate-500">{a.actorName ?? "Someone"}{a.actorRole && ` (${a.actorRole})`} · {timeAgo(a.at)}</p>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/audit" className="mt-3 inline-block text-sm font-semibold text-[#007cc2] hover:underline">Open the full audit log</Link>
          </Card>
        )}
      </div>
    </div>
  );
}
