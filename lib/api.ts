const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4100";
const TOKEN_KEY = "runnermkt_admin_token";

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const getToken = () => (typeof window === "undefined" ? null : sessionStorage.getItem(TOKEN_KEY));
export const saveToken = (t: string) => sessionStorage.setItem(TOKEN_KEY, t);
export function signOut() {
  sessionStorage.removeItem(TOKEN_KEY);
  window.location.replace("/login");
}

async function request<T = any>(path: string, options: RequestInit = {}, base = "/api/admin"): Promise<T> {
  const token = getToken();
  let response: Response;
  try {
    response = await fetch(`${API_URL}${base}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token && !path.startsWith("/login")) signOut();
    throw new ApiError(data.message || "Something went wrong. Please try again.", response.status, data.code);
  }
  return data as T;
}
const send = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });
const qs = (p: Record<string, string | number | undefined | null | false>) => {
  const u = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && v !== false && u.set(k, String(v)));
  return u.toString() ? `?${u}` : "";
};

// ---- types
export type Role = "admin" | "owner";
export type Me = { id: string; email: string; name: string; role: Role };
export type Staff = { id: string; name: string; email: string; role: Role; status: "active" | "disabled"; lastLoginAt: string | null; createdAt: string; invitePending: boolean };
export type RoleInfo = { key: Role; label: string; description: string };

export type Overview = {
  accounts: Record<string, { total: number; active: number; unverified: number }>;
  signups: { day: string; count: number }[];
  needsAttention: Record<string, number>;
  recentActivity: { id: number; at: string; actorName: string | null; actorRole: string | null; summary: string | null; action: string }[];
  security: { failedLogins24h: number; staffChanges7d: number } | null;
  system: { database: string; mail: boolean; version: string; uptimeSeconds: number };
};

export type AccountType = "vendor" | "customer";
export type DirectoryAccount = {
  id: string; email: string; name: string; type: AccountType; typeLabel: string; status: "active" | "disabled";
  emailVerified: boolean; lastLoginAt: string | null; createdAt: string;
};

export type SellerStatus = "pending" | "approved" | "suspended" | "rejected";
export type Seller = {
  id: string; slug: string; name: string; description: string | null; contactName: string; contactEmail: string; contactPhone: string | null;
  country: string | null; city: string | null; address: string | null; websiteUrl: string | null; payoutDetails: string | null;
  status: SellerStatus; isOfficial: boolean; isVerified: boolean; commissionPercent: number; reviewNote: string | null; adminNotes: string | null; approvedAt: string | null; createdAt: string;
  accountStatus: "active" | "disabled"; emailVerified: boolean; lastLoginAt: string | null;
};
export type VerifyDoc = { kind: "business_certificate" | "kra_pin"; label: string; status: "missing" | "submitted" | "accepted" | "rejected"; filename?: string; note?: string | null; submittedAt?: string };
export type Verification = { verified: boolean; verifiedAt: string | null; documents: VerifyDoc[] };
export type SellerAction = "approve" | "reject" | "suspend" | "reinstate";

export type ProductStatus = "draft" | "pending_review" | "published" | "archived";
export type Variant = { id: string; sku: string | null; label: string; priceCents: number; compareAtCents: number | null; stock: number; trackStock: boolean; lowStock: boolean; active: boolean };
export type Product = {
  id: string; slug: string; name: string; categoryId: string | null; categoryName: string | null; summary: string | null; description: string | null; brand: string | null;
  currency: string; tags: string[]; featured: boolean; status: ProductStatus; reviewNote: string | null; publishedAt: string | null; createdAt: string; updatedAt: string;
  seller: { id: string; name: string; status: SellerStatus }; variants: Variant[]; images: { id: string; url: string; alt: string | null }[]; priceFromCents: number | null;
};
export type ProductRow = Omit<Product, "variants" | "images"> & { imageUrl: string | null; variantCount: number; stockTotal: number };
export type ReviewAction = "publish" | "send_back" | "unpublish";
export type Category = { id: string; slug: string; name: string; description: string | null; imageUrl: string | null; sortOrder: number; active: boolean; productCount: number };
export type CustomStatus = "new" | "contacted" | "with_seller" | "quoted" | "confirmed" | "in_progress" | "ready" | "completed" | "cancelled";
export type CustomRequest = {
  sellerQuote: { priceCents: number; days: number; quotedAt: string | null } | null;
  id: string; number: string; status: CustomStatus; statusLabel: string; itemType: string; itemLabel: string; quantity: number; description: string;
  imageUrl: string | null; estimatedDays: number; priceCents: number | null; message: string | null; createdAt: string; updatedAt: string;
  contact: { name: string; email: string; phone: string; country: string | null }; language: string | null; englishBrief: string | null;
  adminNote: string | null; sellerNote: string | null; seller: { id: string; name: string } | null; assignedAt: string | null;
};
export type CustomPatch = { englishBrief?: string | null; adminNote?: string | null; priceCents?: number | null; estimatedDays?: number; sellerId?: string | null };
export type Brand = { id: string; slug: string; name: string; imageUrl: string | null; sortOrder: number; active: boolean; productCount: number };
export type HeroSlide = { id: string; title: string; imageUrl: string; mobileImageUrl: string | null; linkUrl: string | null; sortOrder: number; active: boolean; startsAt: string | null; endsAt: string | null };
export type HeroSlideInput = { title: string; linkUrl: string | null; active: boolean; sortOrder?: number; startsAt: string | null; endsAt: string | null; imageDataUrl?: string; mobileImageDataUrl?: string; removeMobileImage?: boolean };
export type BrandInput = { name: string; sortOrder: number; active: boolean; imageDataUrl?: string; removeImage?: boolean };
export type CategoryInput = { name: string; description: string | null; sortOrder: number; active: boolean; imageDataUrl?: string; removeImage?: boolean };

export type AuditEntry = {
  id: number; at: string; actorId: string | null; actorName: string | null; actorEmail: string | null; actorRole: string | null; action: string;
  summary: string | null; entityType: string | null; entityId: string | null; method: string | null; path: string | null; status: number | null;
  meta: Record<string, unknown> | null; ip: string | null;
};
export type AuditFilters = { q?: string; role?: string; from?: string; to?: string; security?: boolean };

export type Settings = {
  announcement: { enabled: boolean; level: "info" | "warning" | "critical"; message: string };
  registrations: { customers: boolean; vendors: boolean };
  notifications: { adminEmails: string[] };
  returns: { windowDays: number };
  payments: PaymentSettings;
};
export type PaymentSettings = {
  methods: { cod: boolean; mpesa: boolean; paystack: boolean; invoice: boolean }; invoiceDueDays: number;
  bank: { bankName: string; accountName: string; accountNumber: string; branch: string; swift: string; paybill: string; paybillAccount: string; till: string; tillImageUrl: string; instructions: string };
};
export type PaymentRow = { id: string; kind: "charge" | "refund"; method: string; status: "pending" | "paid" | "failed" | "cancelled"; amountCents: number; phone: string | null; receipt: string | null; failure: string | null; createdAt: string; paidAt: string | null; orderId: string; orderNumber: string; currency: string; customerName: string };
export type AwaitingRow = { orderId: string; orderNumber: string; currency: string; customerName: string; method: "mpesa" | "paystack" | "invoice"; createdAt: string; invoiceNumber: string | null; dueAt: string | null; customerReference: string | null; reportedAt: string | null; claimMethod?: "mpesa" | "bank" | null; claimAmountCents?: number | null; dueCents: number };
export type OrderStatus = "pending" | "confirmed" | "received" | "packed" | "out_for_delivery" | "delivered" | "cancelled";
export type StepAction = "receive" | "pack" | "dispatch" | "deliver";
export type DeliveryPoint = { id: string; name: string; type: "camp" | "center" | "pickup"; feeCents: number; estimatedDays: string | null; description: string | null; latitude: number | null; longitude: number | null; active: boolean; sortOrder: number; orders: number };
export type Rider = { id: string; name: string; phone: string; phoneAlt: string | null; vehicle: "motorbike" | "car" | "bicycle" | "other"; plate: string | null; area: string | null; notes: string | null; active: boolean; createdAt: string };
export type RiderInput = Omit<Rider, "id" | "createdAt">;
export type DeliveryPointInput = { name: string; type: DeliveryPoint["type"]; feeCents: number; estimatedDays: string | null; description: string | null; latitude?: number | null; longitude?: number | null; active: boolean; sortOrder: number };
export type OrderRow = { id: string; number: string; paymentMethod: string; paymentStatus: string; createdAt: string; totalCents: number; currency: string; customerName: string; customerEmail: string; deliveryPoint: string | null; parts: { seller: string; status: OrderStatus }[] };
export type OrderItem = { id: string; name: string; label: string; imageUrl: string | null; unitPriceCents: number; quantity: number; lineTotalCents: number };
export type OrderFull = {
  id: string; number: string; currency: string; guest: boolean; paymentMethod: "cod" | "mpesa" | "paystack" | "invoice"; paymentStatus: "paid" | "unpaid"; paidAt: string | null; refundedCents: number; refundDueCents: number; payments: PaymentRow[]; invoice: { number: string; issuedAt?: string; dueAt: string; customerReference: string | null; reportedAt: string | null; claimMethod?: "mpesa" | "bank" | null; claimAmountCents?: number | null; claimPayer?: string | null } | null; paymentDetails?: PaymentSettings["bank"]; discountCents: number; couponCode: string | null; subtotalCents: number; shippingCents: number; totalCents: number; createdAt: string; note: string | null;
  contact: { name: string; email: string; phone: string };
  shipTo: { recipient: string; phone: string; line1: string; line2: string | null; city: string; region: string | null; postalCode: string | null; country: string };
  deliveryPoint: { id: string | null; name: string | null; type: "camp" | "center" | "pickup" | null };
  sellerOrders: { id: string; status: OrderStatus; receivedAt?: string | null; packedAt?: string | null; subtotalCents: number; shippingCents: number; totalCents: number; seller: { id: string; name: string }; cancelledBy: string | null; cancelReason: string | null; items: OrderItem[]; commissionBps?: number; commissionCents?: number | null; timeline: { status: OrderStatus; by: string | null; note: string | null; at: string }[] }[];
};

export type LedgerEntry = { id: number; kind: "commission" | "payment_in" | "payment_out" | "adjustment" | "coupon" | "return" | "sale"; amountCents: number; note: string | null; reference: string | null; orderNumber: string | null; createdAt: string };
export type FinanceRow = { id: string; name: string; status: SellerStatus; commissionPercent: number; balanceCents: number; commissionCents: number; salesCents: number; deliveredOrders: number };
export type FinanceSummary = { deliveredOrders: number; salesCents: number; commissionCents: number; netCents: number; openOrders: number; openValueCents: number; balanceCents: number };
export type EntryInput = { kind: "payment_in" | "payment_out" | "adjustment"; amountCents: number; note?: string | null; reference?: string | null };

export type Coupon = {
  id: string; code: string; description: string | null; kind: "percent" | "fixed"; value: number; minSubtotalCents: number; maxDiscountCents: number | null; maxUses: number | null; usedCount: number;
  oncePerCustomer: boolean; startsAt: string | null; expiresAt: string | null; active: boolean; createdAt: string;
};
export type CouponInput = Omit<Coupon, "id" | "usedCount" | "createdAt">;
export type ReturnStatus = "requested" | "approved" | "rejected" | "received" | "refunded";
export type ReturnRow = {
  id: string; status: ReturnStatus; reasonLabel: string; details: string | null; refundCents: number; responseNote: string | null; createdAt: string; currency: string; orderNumber: string; customerName: string; sellerName: string;
  items: { orderItemId: string; name: string; label: string; quantity: number }[];
};
export type ReviewRow = { id: string; productName: string; sellerName: string; orderNumber: string; author: string; rating: number; title: string | null; body: string | null; status: "published" | "hidden"; reply: string | null; createdAt: string };

export const adminApi = {
  payments: (page = 1) => request<{ data: PaymentRow[]; total: number; page: number; pages: number }>(`/payments?page=${page}`),
  awaitingPayments: () => request<{ data: AwaitingRow[] }>("/payments?filter=awaiting"),
  paymentStatus: () => request<{ mpesa: { configured: boolean; callbackUrl: string | null; environment: string }; paystack: { configured: boolean; webhookUrl: string } }>("/payments/status"),
  markPaid: (orderId: string, b: { reference?: string | null; note?: string | null }) => request(`/orders/${orderId}/payment`, send("POST", b)),
  refundOrder: (orderId: string, b: { amountCents: number; reference?: string | null; note?: string | null }) => request(`/orders/${orderId}/refund`, send("POST", b)),
  coupons: async () => (await request<{ data: Coupon[] }>("/coupons")).data,
  createCoupon: async (b: CouponInput) => (await request<{ data: Coupon }>("/coupons", send("POST", b))).data,
  updateCoupon: async (id: string, b: Partial<CouponInput>) => (await request<{ data: Coupon }>(`/coupons/${id}`, send("PATCH", b))).data,
  deleteCoupon: (id: string) => request(`/coupons/${id}`, send("DELETE")),
  returns: (status = "", page = 1) => request<{ data: ReturnRow[]; total: number; page: number; pages: number }>(`/returns?page=${page}${status ? `&status=${status}` : ""}`),
  returnAction: (id: string, b: { action: "approve" | "reject" | "receive" | "refund"; note?: string | null }) => request(`/returns/${id}/transition`, send("POST", b)),
  reviews: (status = "", page = 1) => request<{ data: ReviewRow[]; total: number; page: number; pages: number }>(`/reviews?page=${page}${status ? `&status=${status}` : ""}`),
  setReviewStatus: (id: string, status: "published" | "hidden") => request(`/reviews/${id}/status`, send("POST", { status })),
  riders: async () => (await request<{ data: Rider[] }>("/riders")).data,
  createRider: async (b: RiderInput) => (await request<{ data: Rider }>("/riders", send("POST", b))).data,
  updateRider: async (id: string, b: RiderInput) => (await request<{ data: Rider }>(`/riders/${id}`, send("PUT", b))).data,
  deleteRider: (id: string) => request(`/riders/${id}`, send("DELETE")),
  deliveryPoints: async () => (await request<{ data: DeliveryPoint[] }>("/delivery-points")).data,
  createDeliveryPoint: async (b: DeliveryPointInput) => (await request<{ data: DeliveryPoint }>("/delivery-points", send("POST", b))).data,
  updateDeliveryPoint: async (id: string, b: DeliveryPointInput) => (await request<{ data: DeliveryPoint }>(`/delivery-points/${id}`, send("PUT", b))).data,
  deleteDeliveryPoint: (id: string) => request(`/delivery-points/${id}`, send("DELETE")),
  stepOrder: async (orderId: string, sellerOrderId: string, action: StepAction) => (await request<{ data: OrderFull }>(`/orders/${orderId}/seller-orders/${sellerOrderId}/step`, send("POST", { action }))).data,
  stepOrderAll: async (orderId: string, action: StepAction) => (await request<{ data: OrderFull }>(`/orders/${orderId}/step`, send("POST", { action }))).data,
  cancelSellerOrder: async (orderId: string, sellerOrderId: string, reason: string) => (await request<{ data: OrderFull }>(`/orders/${orderId}/seller-orders/${sellerOrderId}/cancel`, send("POST", { reason }))).data,
  finance: () => request<{ data: FinanceRow[]; totals: { commissionCents: number; salesCents: number; owedToUsCents: number; weOweCents: number } }>("/finance"),
  financeSeller: (id: string, page = 1) => request<{ seller: { id: string; name: string; status: SellerStatus; commissionPercent: number; payoutDetails: string | null; contactEmail: string }; summary: FinanceSummary; entries: LedgerEntry[]; total: number; page: number; pages: number }>(`/finance/${id}?page=${page}`),
  addEntry: (id: string, b: EntryInput) => request<{ entry: LedgerEntry; summary: FinanceSummary }>(`/finance/${id}/entries`, send("POST", b)),
  orders: (p: { status?: string; q?: string; page?: number } = {}) => request<{ data: OrderRow[]; total: number; page: number; pages: number }>(`/orders${qs(p)}`),
  order: async (id: string) => (await request<{ data: OrderFull }>(`/orders/${id}`)).data,
  login: (email: string, password: string) => request<{ token: string; user: Me }>("/login", send("POST", { email, password, audience: "staff" }), "/api/auth"),
  me: async () => (await request<{ user: Me }>("/me", {}, "/api/auth")).user,
  changePassword: (currentPassword: string, newPassword: string) => request<{ token: string }>("/password", send("POST", { currentPassword, newPassword }), "/api/auth"),
  overview: async () => (await request<{ data: Overview }>("/overview")).data,

  customRequests: (p: { status?: string; q?: string } = {}) => request<{ data: CustomRequest[]; counts: Partial<Record<CustomStatus, number>> }>(`/custom-requests${qs(p)}`),
  customRequestSellers: async () => (await request<{ data: { id: string; name: string }[] }>("/custom-requests/sellers")).data,
  customRequest: async (id: string) => (await request<{ data: CustomRequest }>(`/custom-requests/${id}`)).data,
  updateCustomRequest: async (id: string, b: CustomPatch) => (await request<{ data: CustomRequest }>(`/custom-requests/${id}`, send("PATCH", b))).data,
  setCustomRequestStatus: async (id: string, b: { status: CustomStatus; message?: string }) => (await request<{ data: CustomRequest }>(`/custom-requests/${id}/status`, send("POST", b))).data,
  sellers: (p: { status?: string; q?: string } = {}) => request<{ data: Seller[]; counts: Partial<Record<SellerStatus, number>> }>(`/sellers${qs(p)}`),
  seller: async (id: string) => (await request<{ data: Seller }>(`/sellers/${id}`)).data,
  verification: async (id: string) => (await request<{ data: Verification }>(`/sellers/${id}/verification`)).data,
  reviewDocument: async (id: string, kind: string, decision: "accepted" | "rejected", note?: string) => (await request<{ data: Verification }>(`/sellers/${id}/verification/${kind}/review`, send("POST", { decision, note }))).data,
  revokeVerification: async (id: string, note: string) => (await request<{ data: Verification }>(`/sellers/${id}/verification/revoke`, send("POST", { note }))).data,
  openDocument: async (id: string, kind: string) => {
    const w = window.open("", "_blank");
    try {
      const r = await fetch(`${API_URL}/api/admin/sellers/${id}/verification/${kind}/file`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (!r.ok) throw new ApiError("Couldn't open the document.", r.status);
      const url = URL.createObjectURL(await r.blob());
      if (w) w.location.href = url; else window.location.href = url;
    } catch (e) { w?.close(); throw e; }
  },
  updateSeller: async (id: string, b: Partial<{ isOfficial: boolean; adminNotes: string | null; commissionPercent: number; payoutDetails: string | null }>) => (await request<{ data: Seller }>(`/sellers/${id}`, send("PATCH", b))).data,
  sellerAction: async (id: string, action: SellerAction, note?: string) => (await request<{ data: Seller }>(`/sellers/${id}/status`, send("POST", { action, note }))).data,

  categories: async () => (await request<{ data: Category[] }>("/categories")).data,
  createCategory: async (b: CategoryInput) => (await request<{ data: Category }>("/categories", send("POST", b))).data,
  updateCategory: async (id: string, b: Partial<CategoryInput>) => (await request<{ data: Category }>(`/categories/${id}`, send("PATCH", b))).data,
  deleteCategory: (id: string) => request(`/categories/${id}`, send("DELETE")),
  heroSlides: async () => (await request<{ data: HeroSlide[] }>("/hero-slides")).data,
  createHeroSlide: async (b: HeroSlideInput) => (await request<{ data: HeroSlide }>("/hero-slides", send("POST", b))).data,
  updateHeroSlide: async (id: string, b: Partial<HeroSlideInput>) => (await request<{ data: HeroSlide }>(`/hero-slides/${id}`, send("PATCH", b))).data,
  deleteHeroSlide: (id: string) => request(`/hero-slides/${id}`, send("DELETE")),
  brands: async () => (await request<{ data: Brand[] }>("/brands")).data,
  createBrand: async (b: BrandInput) => (await request<{ data: Brand }>("/brands", send("POST", b))).data,
  updateBrand: async (id: string, b: Partial<BrandInput>) => (await request<{ data: Brand }>(`/brands/${id}`, send("PATCH", b))).data,
  deleteBrand: (id: string) => request(`/brands/${id}`, send("DELETE")),
  products: (p: { status?: string; seller?: string; category?: string; q?: string; limit?: number; offset?: number } = {}) =>
    request<{ data: ProductRow[]; total: number; counts: Partial<Record<ProductStatus, number>> }>(`/products${qs(p)}`),
  product: async (id: string) => (await request<{ data: Product }>(`/products/${id}`)).data,
  reviewProduct: async (id: string, action: ReviewAction, note?: string) => (await request<{ data: Product }>(`/products/${id}/review`, send("POST", { action, note }))).data,
  updateProduct: async (id: string, b: { featured?: boolean; categoryId?: string | null }) => (await request<{ data: Product }>(`/products/${id}`, send("PATCH", b))).data,

  roles: async () => (await request<{ data: RoleInfo[] }>("/roles")).data,
  staff: async () => (await request<{ data: Staff[] }>("/staff")).data,
  createStaff: async (b: { name: string; email: string; role: Role; confirmPassword?: string }) => (await request<{ data: Staff }>("/staff", send("POST", b))).data,
  updateStaff: async (id: string, b: { name?: string; role?: Role; confirmPassword?: string }) => (await request<{ data: Staff }>(`/staff/${id}`, send("PATCH", b))).data,
  setStaffStatus: async (id: string, status: "active" | "disabled") => (await request<{ data: Staff }>(`/staff/${id}/status`, send("POST", { status }))).data,
  signOutStaff: (id: string) => request(`/staff/${id}/sign-out`, send("POST", {})),
  sendStaffLink: (id: string) => request<{ kind: "invite" | "reset" }>(`/staff/${id}/send-link`, send("POST", {})),

  accounts: (p: { type?: string; status?: string; q?: string; unverified?: boolean; limit?: number; offset?: number } = {}) =>
    request<{ data: DirectoryAccount[]; total: number; counts: Partial<Record<AccountType, number>> }>(`/accounts${qs({ ...p, unverified: p.unverified ? "1" : "" })}`),
  setAccountStatus: (id: string, status: "active" | "disabled") => request(`/accounts/${id}/status`, send("POST", { status })),
  sendAccountReset: (id: string) => request(`/accounts/${id}/send-reset`, send("POST", {})),

  audit: (f: AuditFilters & { limit?: number; offset?: number }) =>
    request<{ data: AuditEntry[]; total: number }>(`/audit${qs({ ...f, security: f.security ? "1" : "" })}`),
  auditCsv: async (f: AuditFilters) => {
    const token = getToken();
    const r = await fetch(`${API_URL}/api/admin/audit/export${qs({ ...f, security: f.security ? "1" : "" })}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!r.ok) throw new ApiError((await r.json().catch(() => ({}))).message || "Couldn't export the log", r.status);
    return r.blob();
  },

  setTillImage: async (b: { imageDataUrl: string } | { remove: true }) => (await request<{ data: PaymentSettings }>("/settings/payments/till-image", send("POST", b))).data,
  settings: async () => (await request<{ data: Settings }>("/settings")).data,
  saveSetting: async <K extends keyof Settings>(key: K, value: Settings[K]) => (await request<{ data: Settings[K] }>(`/settings/${key}`, send("PUT", value))).data,

  forgot: (email: string) => request("/password/forgot", send("POST", { email, audience: "staff" }), "/api/auth"),
  reset: (token: string, newPassword: string) => request("/password/reset", send("POST", { token, newPassword }), "/api/auth"),
};
