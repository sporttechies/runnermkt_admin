import type { OrderStatus } from "@/lib/api";

export const ORDER_LABEL: Record<OrderStatus, string> = { pending: "New", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
export const ORDER_STYLE: Record<OrderStatus, string> = { pending: "bg-[#fff4dc] text-[#a36a00]", confirmed: "bg-sky-50 text-sky-700", shipped: "bg-indigo-50 text-indigo-700", delivered: "bg-[#e6f4ec] text-[#17633e]", cancelled: "bg-slate-100 text-slate-600" };
