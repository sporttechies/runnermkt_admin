import type { ProductStatus } from "@/lib/api";

export const PRODUCT_LABEL: Record<ProductStatus, string> = { draft: "Draft", pending_review: "In review", published: "Live", archived: "Hidden" };
export const PRODUCT_STYLE: Record<ProductStatus, string> = {
  draft: "bg-slate-100 text-slate-600", pending_review: "bg-[#fff4dc] text-[#a36a00]", published: "bg-[#eaf5ee] text-[#1c673e]", archived: "bg-slate-100 text-slate-400",
};
