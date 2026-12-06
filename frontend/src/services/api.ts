import type {
  AuditActionFilter,
  AuditLogEntry,
  BorrowRequestRecord,
  DashboardStats,
  EquipmentItem,
  EquipmentStatusFilter,
  InventoryListResponse,
  ProgramPrefix,
  StudentTrackingResponse,
  SystemStatusResponse,
} from "../types";

const TOKEN_STORAGE_KEY = "dceee_admin_token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function getAdminToken(): string {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY) || "";
}

export function setAdminToken(token: string): void {
  if (token) {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  auth?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (options.auth) {
    const token = getAdminToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const response = await fetch(path, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json().catch(() => ({
    ok: false,
    error: "Invalid server response.",
  }));

  if (!response.ok || data.ok === false) {
    throw new ApiError(data.error || `Request failed (${response.status})`, response.status);
  }

  return data as T;
}

export const api = {
  getSystemStatus: (): Promise<SystemStatusResponse> =>
    request<SystemStatusResponse>("/api/system/status"),

  // Public / Student Endpoints
  getInventory: (params: {
    q?: string;
    program?: ProgramPrefix;
    status?: EquipmentStatusFilter;
  } = {}): Promise<InventoryListResponse> => {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.program) qs.set("program", params.program);
    if (params.status) qs.set("status", params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<InventoryListResponse>(`/api/inventory${suffix}`);
  },

  lookupItem: (
    code: string
  ): Promise<{ ok: true; item: EquipmentItem; complexity: string }> =>
    request(`/api/inventory/${encodeURIComponent(code)}`),

  submitBorrowRequest: (payload: {
    borrower_id: string;
    borrower_name: string;
    intended_borrow_date: string;
    intended_borrow_time: string;
    items: Array<{ item_id: string; quantity: number }>;
  }): Promise<{ ok: true; message: string; request: BorrowRequestRecord }> =>
    request("/api/requests", { method: "POST", body: payload }),

  getQueue: (): Promise<{
    ok: true;
    queue: BorrowRequestRecord[];
    count: number;
  }> => request("/api/queue"),

  trackStudent: (studentId: string): Promise<StudentTrackingResponse> =>
    request(`/api/student/track/${encodeURIComponent(studentId)}`),

  // Admin Auth
  adminLogin: (
    password: string
  ): Promise<{ ok: true; token: string; message: string }> =>
    request("/api/admin/login", { method: "POST", body: { password } }),

  adminLogout: (): Promise<{ ok: true; message: string }> =>
    request("/api/admin/logout", { method: "POST", auth: true }),

  // Admin Protected Endpoints
  getAdminStats: (): Promise<{ ok: true; stats: DashboardStats }> =>
    request("/api/admin/stats", { auth: true }),

  processQueue: (
    decision: "approve" | "deny"
  ): Promise<{ ok: true; message: string }> =>
    request("/api/admin/queue/process", {
      method: "POST",
      auth: true,
      body: { decision },
    }),

  getCheckouts: (
    q = ""
  ): Promise<{ ok: true; checkouts: BorrowRequestRecord[]; count: number }> => {
    const suffix = q ? `?q=${encodeURIComponent(q)}` : "";
    return request(`/api/admin/checkouts${suffix}`, { auth: true });
  },

  processReturn: (payload: {
    borrower_id: string;
    request_id: string;
    damaged_items: Record<string, number>;
  }): Promise<{ ok: true; message: string }> =>
    request("/api/admin/returns", { method: "POST", auth: true, body: payload }),

  addEquipment: (payload: {
    program: string;
    item_code: string;
    name: string;
    specifications: string;
    available_quantity: number;
  }): Promise<{ ok: true; message: string; item: EquipmentItem }> =>
    request("/api/admin/inventory", { method: "POST", auth: true, body: payload }),

  updateEquipment: (
    code: string,
    payload: {
      name: string;
      specifications: string;
      available_quantity: number;
      damaged_quantity: number;
    }
  ): Promise<{ ok: true; message: string; item: EquipmentItem }> =>
    request(`/api/admin/inventory/${encodeURIComponent(code)}`, {
      method: "PUT",
      auth: true,
      body: payload,
    }),

  deleteEquipment: (code: string): Promise<{ ok: true; message: string }> =>
    request(`/api/admin/inventory/${encodeURIComponent(code)}`, {
      method: "DELETE",
      auth: true,
    }),

  getNextCode: (prefix: string): Promise<{ ok: true; next_code: string }> =>
    request(`/api/admin/inventory/next-code/${encodeURIComponent(prefix)}`, {
      auth: true,
    }),

  getLogs: (params: {
    action?: AuditActionFilter;
    q?: string;
  } = {}): Promise<{ ok: true; logs: AuditLogEntry[]; count: number }> => {
    const qs = new URLSearchParams();
    if (params.action && params.action !== "ALL") qs.set("action", params.action);
    if (params.q) qs.set("q", params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request(`/api/admin/logs${suffix}`, { auth: true });
  },
};
