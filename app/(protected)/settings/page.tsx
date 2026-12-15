"use client";

import { useEffect, useState } from "react";
import { adminApi, type PaymentSettings, type Settings } from "@/lib/api";
import { ErrorNote, Notice, areaCls, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { photoToDataUrl } from "@/lib/photo";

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
  const [days, setDays] = useState("7");
  const [pay, setPay] = useState<PaymentSettings | null>(null);
  const [dueDays, setDueDays] = useState("3");
  const [prov, setProv] = useState<Awaited<ReturnType<typeof adminApi.paymentStatus>> | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<Key | "">("");
  const [tillBusy, setTillBusy] = useState(false);
  const [saved, setSaved] = useState<Key | "">("");

  useEffect(() => {
    adminApi.settings().then((v) => { setS(v); setEmails(v.notifications.adminEmails.join(", ")); setDays(String(v.returns.windowDays)); setPay(v.payments); setDueDays(String(v.payments.invoiceDueDays)); }).catch((e) => setError(errMsg(e)));
  }, []);
  useEffect(() => { adminApi.paymentStatus().then(setProv).catch(() => {}); }, []);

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

      {pay && (
        <>
          <Section title="Ways to pay" busy={busy === "payments"} saved={saved === "payments"}
            onSave={() => { const d = Number(dueDays); if (!Number.isInteger(d) || d < 1 || d > 30) return setError("Enter the invoice due days as a whole number from 1 to 30."); save("payments", { ...pay, invoiceDueDays: d }); }}
            hint="Choose which payment methods customers can use at checkout. M-Pesa and Paystack also need their keys in the server's .env file; the status line shows whether the server is ready.">
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {([["cod", "Pay on delivery", "The seller collects the cash and owes you the commission."], ["mpesa", "M-Pesa (STK push)", prov ? (prov.mpesa.configured ? `Server ready (${prov.mpesa.environment}).` : "Server keys are missing in .env, so customers won't see it yet.") : ""], ["paystack", "Paystack (card, M-Pesa, bank)", prov ? (prov.paystack.configured ? "Server ready." : "Server key is missing in .env, so customers won't see it yet.") : ""], ["invoice", "Invoice (bank, paybill, till)", "Customers get an invoice with the details below; you confirm the payment."]] as const).map(([k, l, h]) => (
                <li key={k}><label className="flex cursor-pointer items-start gap-3 px-4 py-3 text-sm"><input type="checkbox" className="mt-1 size-4 accent-[#007cc2]" checked={pay.methods[k]} onChange={(e) => setPay({ ...pay, methods: { ...pay.methods, [k]: e.target.checked } })} /><span><span className="block font-semibold">{l}</span><span className="block text-slate-500">{h}</span></span></label></li>
              ))}
            </ul>
            <label className="block text-sm font-semibold">Invoice due after (days)<input inputMode="numeric" value={dueDays} onChange={(e) => setDueDays(e.target.value)} className={inputCls} /></label>
            <p className="text-xs text-slate-500">Unpaid invoice orders are cancelled and the items go back on the shelf once the due date passes. Unpaid M-Pesa and Paystack orders are cancelled after an hour.</p>
            {prov && prov.paystack.configured && <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">Paystack webhook address (paste it in your Paystack dashboard under Settings, API Keys &amp; Webhooks):<br /><span className="font-mono font-semibold">{prov.paystack.webhookUrl}</span></p>}
          </Section>

          <Section title="Bank and paybill details" busy={busy === "payments"} saved={saved === "payments"} onSave={() => save("payments", { ...pay, invoiceDueDays: Number(dueDays) || pay.invoiceDueDays })}
            hint="Printed on invoices and sent in the order email when a customer chooses to pay by invoice. Leave out anything you don't use.">
            <div className="grid gap-3 sm:grid-cols-2">
              {([["bankName", "Bank"], ["accountName", "Account name"], ["accountNumber", "Account number"], ["branch", "Branch"], ["swift", "SWIFT code"], ["paybill", "M-Pesa paybill number"], ["paybillAccount", "Paybill account name"], ["till", "M-Pesa till number"]] as const).map(([k, l]) => (
                <label key={k} className="block text-sm font-semibold">{l}<input value={pay.bank[k]} onChange={(e) => setPay({ ...pay, bank: { ...pay.bank, [k]: e.target.value } })} maxLength={80} className={inputCls} /></label>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-sm font-semibold">Lipa na M-Pesa till sticker</p>
              <p className="mt-0.5 text-xs text-slate-500">The picture customers see on invoices next to the till number. Upload a clear photo or scan of your own sticker; it is saved as soon as you choose it.</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {pay.bank.tillImageUrl ? <img src={pay.bank.tillImageUrl} alt="Till sticker" className="mt-2 max-h-48 rounded-lg border border-slate-200" /> : <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-500">Using the built-in sample sticker. Upload yours so customers see the correct till.</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                <label className={`${ghostBtn} cursor-pointer ${tillBusy ? "pointer-events-none opacity-60" : ""}`}>{tillBusy ? "Saving…" : pay.bank.tillImageUrl ? "Replace picture" : "Upload picture"}
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => {
                    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
                    setTillBusy(true); setError("");
                    try { const next = await adminApi.setTillImage({ imageDataUrl: await photoToDataUrl(f, 1400) }); setPay((p) => (p ? { ...p, bank: { ...p.bank, tillImageUrl: next.bank.tillImageUrl } } : p)); } catch (err) { setError(errMsg(err)); } finally { setTillBusy(false); }
                  }} /></label>
                {pay.bank.tillImageUrl && <button type="button" disabled={tillBusy} className={ghostBtn} onClick={async () => { setTillBusy(true); setError(""); try { await adminApi.setTillImage({ remove: true }); setPay((p) => (p ? { ...p, bank: { ...p.bank, tillImageUrl: "" } } : p)); } catch (err) { setError(errMsg(err)); } finally { setTillBusy(false); } }}>Use the sample again</button>}
              </div>
            </div>
            <label className="block text-sm font-semibold">Extra instructions <span className="font-normal text-slate-500">(optional)</span><textarea rows={2} maxLength={500} value={pay.bank.instructions} onChange={(e) => setPay({ ...pay, bank: { ...pay.bank, instructions: e.target.value } })} placeholder="Use the order number as the payment reference." className={areaCls} /></label>
          </Section>
        </>
      )}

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
