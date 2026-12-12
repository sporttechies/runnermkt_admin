import type { OrderStatus } from "@/lib/api";

export const ORDER_LABEL: Record<OrderStatus, string> = { pending: "Waiting for seller", confirmed: "Awaiting drop-off", received: "Received", packed: "Packed", out_for_delivery: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled" };
export const ORDER_STYLE: Record<OrderStatus, string> = {
  pending: "bg-[#fff4dc] text-[#a36a00]", confirmed: "bg-sky-50 text-sky-700", received: "bg-cyan-50 text-cyan-700", packed: "bg-violet-50 text-violet-700",
  out_for_delivery: "bg-indigo-50 text-indigo-700", delivered: "bg-[#e6f4ec] text-[#17633e]", cancelled: "bg-slate-100 text-slate-600",
};
export const POINT_TYPE = { camp: "Camp", center: "Town centre", pickup: "Pickup station" } as const;
