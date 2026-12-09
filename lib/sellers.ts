import type { SellerStatus } from "@/lib/api";

export const STATUS_LABEL: Record<SellerStatus, string> = { pending: "Pending", approved: "Approved", suspended: "Suspended", rejected: "Rejected" };
export const STATUS_STYLE: Record<SellerStatus, string> = {
  pending: "bg-[#fff4dc] text-[#a36a00]", approved: "bg-[#eaf5ee] text-[#1c673e]", suspended: "bg-red-50 text-red-700", rejected: "bg-slate-100 text-slate-500",
};
