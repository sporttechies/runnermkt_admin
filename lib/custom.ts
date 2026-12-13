import type { CustomStatus } from "@/lib/api";

export const CUSTOM_STATUSES: CustomStatus[] = ["new", "contacted", "with_seller", "quoted", "confirmed", "in_progress", "ready", "completed", "cancelled"];
export const CUSTOM_LABEL: Record<CustomStatus, string> = { new: "New", contacted: "Contacted", with_seller: "Asked seller", quoted: "Seller replied", confirmed: "Confirmed", in_progress: "In progress", ready: "Ready", completed: "Completed", cancelled: "Cancelled" };
export const CUSTOM_STYLE: Record<CustomStatus, string> = {
  new: "bg-[#fff4dc] text-[#a36a00]", contacted: "bg-sky-50 text-sky-700", with_seller: "bg-violet-50 text-violet-700", quoted: "bg-fuchsia-50 text-fuchsia-700", confirmed: "bg-emerald-50 text-emerald-700", in_progress: "bg-blue-50 text-blue-700",
  ready: "bg-[#eaf5ee] text-[#1c673e]", completed: "bg-slate-100 text-slate-600", cancelled: "bg-red-50 text-red-700",
};
