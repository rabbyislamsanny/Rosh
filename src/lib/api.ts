import type {
  AdminUser,
  Customer,
  FaqItem,
  MediaAsset,
  NotificationSettings,
  Order,
  OverviewMetrics,
  OwnershipTransferLog,
  Product,
  StorefrontPayload,
  Testimonial,
  WebsiteSettings,
} from '../types';

// Session token held strictly in memory (never localStorage or sessionStorage)
let inMemoryAdminToken: string | null = null;

export function setAdminToken(token: string | null) {
  inMemoryAdminToken = token;
}

export function getAdminToken(): string | null {
  return inMemoryAdminToken;
}

async function requestJson<T>(url: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (auth && inMemoryAdminToken) {
    headers.set('Authorization', `Bearer ${inMemoryAdminToken}`);
  }

  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || 'Unexpected server response' };
  }

  if (!res.ok) {
    const errObj = data as { error?: string; message?: string; errors?: Record<string, string> };
    const error = new Error(errObj.error || errObj.message || `HTTP ${res.status}`) as Error & {
      status?: number;
      fieldErrors?: Record<string, string>;
    };
    error.status = res.status;
    error.fieldErrors = errObj.errors;
    throw error;
  }

  return data as T;
}

export const api = {
  // Public storefront
  getStorefront: () => requestJson<StorefrontPayload>('/api/storefront'),
  getProductBySlug: (slug: string) =>
    requestJson<{ product: Product }>(`/api/products/${encodeURIComponent(slug)}`),
  createOrder: (payload: Record<string, unknown>) =>
    requestJson<{ order: Order; duplicate: boolean; message: string }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin Auth
  getAdminAuthStatus: () =>
    requestJson<{ needsSetup: boolean; ownerEmail: string }>('/api/admin/auth/status'),
  claimOwner: (email: string, password: string) =>
    requestJson<{ token: string; admin: AdminUser }>('/api/admin/auth/claim-owner', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  loginAdmin: (email: string, password: string) =>
    requestJson<{ token: string; admin: AdminUser }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  getMe: () => requestJson<{ admin: AdminUser }>('/api/admin/auth/me', {}, true),
  logoutAdmin: () => requestJson<{ ok: boolean }>('/api/admin/auth/logout', { method: 'POST' }, true),
  changePassword: (currentPassword: string, newPassword: string) =>
    requestJson<{ ok: boolean; message: string }>(
      '/api/admin/auth/change-password',
      { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) },
      true
    ),
  updateProfile: (payload: { displayName: string; email: string; currentPassword?: string }) =>
    requestJson<{ admin: AdminUser }>(
      '/api/admin/auth/update-profile',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),

  // Admin Overview
  getOverview: () => requestJson<OverviewMetrics>('/api/admin/overview', {}, true),

  // Admin Products
  getAdminProducts: () =>
    requestJson<{ products: Product[]; categories: StorefrontPayload['categories'] }>(
      '/api/admin/products',
      {},
      true
    ),
  createProduct: (payload: Record<string, unknown>) =>
    requestJson<{ product: Product }>(
      '/api/admin/products',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
  updateProduct: (id: string, payload: Record<string, unknown>) =>
    requestJson<{ product: Product }>(
      `/api/admin/products/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    ),
  deleteProduct: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  // Admin Orders
  getOrders: (params?: { search?: string; status?: string; date?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    if (params?.date) qs.set('date', params.date);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<{ orders: Order[] }>(`/api/admin/orders${suffix}`, {}, true);
  },
  updateOrder: (id: string, patch: Record<string, unknown>) =>
    requestJson<{ order: Order }>(
      `/api/admin/orders/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      true
    ),
  deleteOrder: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),
  downloadOrdersCsv: async (status?: string) => {
    const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
    const res = await fetch(`/api/admin/orders/export/csv${qs}`, {
      headers: inMemoryAdminToken ? { Authorization: `Bearer ${inMemoryAdminToken}` } : {},
    });
    if (!res.ok) throw new Error('CSV ডাউনলোড করা যায়নি।');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rosh-factory-orders.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  // Admin Customers
  getCustomers: () => requestJson<{ customers: Customer[] }>('/api/admin/customers', {}, true),

  // Admin Content
  getContent: () =>
    requestJson<{ settings: WebsiteSettings; testimonials: Testimonial[]; faqs: FaqItem[] }>(
      '/api/admin/content',
      {},
      true
    ),
  updateSettings: (patch: Partial<WebsiteSettings>) =>
    requestJson<{ settings: WebsiteSettings }>(
      '/api/admin/content/settings',
      { method: 'PUT', body: JSON.stringify(patch) },
      true
    ),
  saveTestimonial: (payload: Partial<Testimonial>) =>
    requestJson<{ testimonial: Testimonial }>(
      '/api/admin/content/testimonials',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
  deleteTestimonial: (id: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/content/testimonials/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),
  saveFaq: (payload: Partial<FaqItem>) =>
    requestJson<{ faq: FaqItem }>(
      '/api/admin/content/faqs',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
  deleteFaq: (id: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/content/faqs/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    ),

  // Admin Media
  getMedia: () => requestJson<{ media: MediaAsset[] }>('/api/admin/media', {}, true),
  uploadMedia: (payload: { filename: string; dataUrl: string; mimeType: string }) =>
    requestJson<{ asset: MediaAsset }>(
      '/api/admin/media',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
  deleteMedia: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/media/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),

  // Settings & Discord
  getAdminSettings: () =>
    requestJson<{ settings: WebsiteSettings; notifications: NotificationSettings }>(
      '/api/admin/settings',
      {},
      true
    ),
  updateDiscordSettings: (payload: {
    discord_enabled: boolean;
    discord_webhook_url: string;
    notify_on_new_order: boolean;
  }) =>
    requestJson<{ notifications: NotificationSettings }>(
      '/api/admin/settings/discord',
      { method: 'PUT', body: JSON.stringify(payload) },
      true
    ),
  testDiscordWebhook: (discord_webhook_url?: string) =>
    requestJson<{ ok: boolean; message: string }>(
      '/api/admin/discord/test',
      { method: 'POST', body: JSON.stringify({ discord_webhook_url }) },
      true
    ),
  downloadProjectZip: async () => {
    const res = await fetch('/api/admin/export-zip', {
      headers: inMemoryAdminToken ? { Authorization: `Bearer ${inMemoryAdminToken}` } : {},
    });
    if (!res.ok) throw new Error('প্রজেক্ট জিপ ডাউনলোড করা যায়নি।');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rosh-factory.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  // Team & Ownership Transfer
  getTeam: () =>
    requestJson<{ members: AdminUser[]; transferLogs: OwnershipTransferLog[] }>(
      '/api/admin/team',
      {},
      true
    ),
  inviteTeamMember: (payload: {
    email: string;
    displayName: string;
    role: 'ADMIN' | 'MANAGER';
    password: string;
  }) =>
    requestJson<{ member: AdminUser }>(
      '/api/admin/team/invite',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
  updateTeamMember: (id: string, patch: { role?: 'ADMIN' | 'MANAGER'; is_active?: boolean }) =>
    requestJson<{ member: AdminUser }>(
      `/api/admin/team/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      true
    ),
  deleteTeamMember: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/team/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),
  transferOwnership: (payload: {
    currentPassword: string;
    confirmationPhrase: string;
    targetEmail: string;
    targetDisplayName?: string;
    targetPassword?: string;
    previousOwnerAction: 'demoted' | 'removed';
    note?: string;
  }) =>
    requestJson<{ newOwner: AdminUser; log: OwnershipTransferLog }>(
      '/api/admin/ownership/transfer',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
};
