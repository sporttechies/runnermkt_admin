"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Landmark, Smartphone } from "lucide-react";
import type { PaymentSettings } from "@/lib/api";
import { formatCents } from "@/lib/format";

type Bank = PaymentSettings["bank"];
const DEFAULT_STICKER = "/till-sticker.jpg";

/** The text a phone shows when someone scans the QR code: everything needed to make the transfer. */
export function bankQrText(bank: Bank, reference: string, amount: string) {
  return [
    "Bank transfer to RunnerMKT",
    bank.bankName && `Bank: ${bank.bankName}`, bank.accountName && `Account name: ${bank.accountName}`, bank.accountNumber && `Account number: ${bank.accountNumber}`,
    bank.branch && `Branch: ${bank.branch}`, bank.swift && `SWIFT: ${bank.swift}`, `Amount: ${amount}`, `Reference: ${reference}`,
  ].filter(Boolean).join("\n");
}

function Qr({ text }: { text: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => { QRCode.toDataURL(text, { width: 240, margin: 1, errorCorrectionLevel: "M" }).then(setSrc).catch(() => setSrc("")); }, [text]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="QR code with the bank transfer details" className="size-32 rounded-lg border border-slate-200 bg-white p-1 sm:size-36" /> : <span className="grid size-32 place-items-center rounded-lg bg-slate-100 text-xs text-slate-400 sm:size-36">QR…</span>;
}

/** "How to pay" for an invoice: a bank transfer card (with a QR code) and a Lipa na M-Pesa card. Only what the admin has set up is shown. */
export function InvoicePay({ bank, reference, amountCents, currency }: { bank: Bank; reference: string; amountCents: number; currency: string }) {
  const amount = formatCents(amountCents, currency);
  const hasBank = !!(bank.bankName || bank.accountNumber);
  const hasMpesa = !!(bank.till || bank.paybill || bank.tillImageUrl);
  const rows = [["Bank", bank.bankName], ["Account name", bank.accountName], ["Account number", bank.accountNumber], ["Branch", bank.branch], ["SWIFT code", bank.swift]].filter(([, v]) => v);
  return (
    <div className="space-y-4">
      {hasBank && (
        <section className="rounded-xl border border-slate-200 p-4 break-inside-avoid">
          <h3 className="flex items-center gap-2 font-bold"><Landmark className="size-4 text-[#007cc2]" />Pay by bank transfer</h3>
          <div className="mt-3 flex flex-wrap items-start gap-5">
            <dl className="min-w-[220px] flex-1 space-y-1.5 text-sm">
              {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Amount</dt><dd className="font-semibold">{amount}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500">Reference</dt><dd className="font-semibold">{reference}</dd></div>
            </dl>
            <div className="mx-auto text-center sm:mx-0"><Qr text={bankQrText(bank, reference, amount)} /><p className="mt-1 max-w-36 text-[11px] leading-4 text-slate-500">Scan with your phone camera to get the bank details</p></div>
          </div>
        </section>
      )}
      {hasMpesa && (
        <section className="rounded-xl border border-slate-200 p-4 break-inside-avoid">
          <h3 className="flex items-center gap-2 font-bold"><Smartphone className="size-4 text-[#12a150]" />Lipa na M-Pesa</h3>
          {(bank.till || bank.tillImageUrl) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={bank.tillImageUrl || DEFAULT_STICKER} alt={`Lipa na M-Pesa till sticker${bank.till ? `, Buy Goods till number ${bank.till}` : ""}`} className="mx-auto mt-3 w-full max-w-md rounded-xl" />
          )}
          <dl className="mx-auto mt-3 max-w-md space-y-1.5 text-sm">
            {bank.till && <div className="flex justify-between gap-3"><dt className="text-slate-500">Buy Goods till</dt><dd className="font-semibold">{bank.till}</dd></div>}
            {bank.paybill && <div className="flex justify-between gap-3"><dt className="text-slate-500">Paybill</dt><dd className="font-semibold">{bank.paybill}</dd></div>}
            {bank.paybill && bank.paybillAccount && <div className="flex justify-between gap-3"><dt className="text-slate-500">Account</dt><dd className="font-semibold">{bank.paybillAccount}</dd></div>}
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Amount</dt><dd className="font-semibold">{amount}</dd></div>
          </dl>
        </section>
      )}
      {bank.instructions && <p className="text-sm text-slate-600">{bank.instructions}</p>}
    </div>
  );
}
