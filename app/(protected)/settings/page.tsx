"use client";

import { useEffect, useState } from "react";
import { adminApi, type Settings } from "@/lib/api";
import { ErrorNote, Notice, areaCls, errMsg, inputCls, primaryBtn } from "@/components/modal";

type Key = keyof Settings;

function Section({ title, hint, children, onSave, busy, saved }: { title: string; hint: string; children: React.ReactNode; onSave: () => void; busy: boolean; saved: boolean }) {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
      <div><h2 className="text-lg font-bold">{title}</h2><p className="mt-1 text-sm text-slate-600">{hint}</p></div>
      {children}
      <div className="flex items-center gap-3">
        <button onClick={onSave} disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save"}</button>
        {saved && <span role="status" className="text-sm font-medium text-[#1c673e]">Saved</span>}
      </div>
    </section>
  );
}

const SIGNUPS: { key: keyof Settings["registrations"]; label: string }[] = [
  { key: "vendors", label: "Sellers" }, { key: "customers", label: "Customers" },
];

export default function SettingsPage() {
  const [s, setS] = useState<Settings | null>(null);
  const [emails, setEmails] = useState("");
  const [ship, setShip] = useState({ fee: "0", free: "" });
  const [days, setDays] = useState("7");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<Key | "">("");
  const [saved, setSaved] = useState<Key | "">("");

  useEffect(() => {
    adminApi.settings().then((v) => { setS(v); setEmails(v.notifications.adminEmails.join(", ")); setDays(String(v.returns.windowDays)); setShip({ fee: String(v.checkout.shippingCents / 100), free: v.checkout.freeOverCents == null ? "" : String(v.checkout.freeOverCents / 100) }); }).catch((e) => setError(errMsg(e)));
  }, []);

  async function save<K extends Key>(key: K, value: Settings[K]) {
    setBusy(key); setSaved(""); setError("");
    try {
      const out = await adminApi.saveSetting(key, value);
      setS((p) => (p ? { ...p, [key]: out } : p));
      if (key === "notifications") setEmails((out as Settings["notifications"]).adminEmails.join(", "));
      setSaved(key);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy("");
    }
  }

  if (!s) return error ? <ErrorNote message={error} /> : <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>;
  const a = s.announcement;

  return (
    <div className="max-w-3xl space-y-6">
      <ErrorNote message={error} />

      <Section title="Site notice" busy={busy === "announcement"} saved={saved === "announcement"} onSave={() => save("announcement", a)}
        hint="A short message the store and seller app can show to everyone, such as planned maintenance or a delay.">
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-[#007cc2]" checked={a.enabled} onChange={(e) => setS({ ...s, announcement: { ...a, enabled: e.target.checked } })} />Show the notice</label>
        <label className="block text-sm font-semibold">Style
          <select value={a.level} onChange={(e) => setS({ ...s, announcement: { ...a, level: e.target.value as Settings["announcement"]["level"] } })} className={inputCls}>
            <option value="info">Information</option><option value="warning">Warning</option><option value="critical">Urgent</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">Message <span className="font-normal text-slate-500">({a.message.length}/300)</span>
          <textarea rows={3} maxLength={300} value={a.message} onChange={(e) => setS({ ...s, announcement: { ...a, message: e.target.value } })} className={areaCls} />
        </label>
      </Section>

      <Section title="Sign-ups" busy={busy === "registrations"} saved={saved === "registrations"} onSave={() => save("registrations", s.registrations)}
        hint="Pause new sign-ups for any group. People who already have an account are not affected, and you can still invite staff.">
        <ul className="space-y-2">
          {SIGNUPS.map((r) => (
            <li key={r.key}>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" className="size-4 accent-[#007cc2]" checked={s.registrations[r.key]} onChange={(e) => setS({ ...s, registrations: { ...s.registrations, [r.key]: e.target.checked } })} />
                {r.label} can sign up
                {!s.registrations[r.key] && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">Paused</span>}
              </label>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Delivery fee" busy={busy === "checkout"} saved={saved === "checkout"}
        onSave={() => {
          const fee = Number(ship.fee), free = ship.free.trim() === "" ? null : Number(ship.free);
          if (!Number.isFinite(fee) || fee < 0 || (free !== null && (!Number.isFinite(free) || free < 0))) return setError("Enter the amounts as plain numbers, for example 300 or 2500.50.");
          save("checkout", { shippingCents: Math.round(fee * 100), freeOverCents: free === null ? null : Math.round(free * 100) });
        }}
        hint="Charged once for each seller in an order. Set the second box to make delivery free once a seller's items reach that amount. Leave it empty for no free delivery.">
        <label className="block text-sm font-semibold">Fee per seller<input inputMode="decimal" value={ship.fee} onChange={(e) => setShip({ ...ship, fee: e.target.value })} className={inputCls} /></label>
        <label className="block text-sm font-semibold">Free delivery from <span className="font-normal text-slate-500">(optional)</span><input inputMode="decimal" value={ship.free} onChange={(e) => setShip({ ...ship, free: e.target.value })} placeholder="No free delivery" className={inputCls} /></label>
      </Section>

      <Section title="Returns" busy={busy === "returns"} saved={saved === "returns"}
        onSave={() => { const d = Number(days); if (!Number.isInteger(d) || d < 0 || d > 90) return setError("Enter a whole number of days from 0 to 90."); save("returns", { windowDays: d }); }}
        hint="How many days after delivery a customer can ask to return items. Use 0 to switch returns off.">
        <label className="block text-sm font-semibold">Return period (days)<input inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} className={inputCls} /></label>
      </Section>

      <Section title="Notification emails" busy={busy === "notifications"} saved={saved === "notifications"}
        onSave={() => save("notifications", { adminEmails: emails.split(/[,\s;]+/).map((x) => x.trim()).filter(Boolean) })}
        hint="Who receives “new seller”, “new order” and similar notices. Separate addresses with commas. Leave empty to use the server setting, then every active admin and owner.">
        <label className="block text-sm font-semibold">Email addresses
          <textarea rows={2} value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="ops@runnermkt.com, sellers@runnermkt.com" className={areaCls} />
        </label>
      </Section>
    </div>
  );
}
