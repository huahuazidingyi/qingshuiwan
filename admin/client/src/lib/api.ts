const API_BASE = (import.meta.env.VITE_API_BASE_URL || "/api/v1").replace(/\/$/, "");

export type ApiErrorPayload = {
  status: number;
  code: string;
  message: string;
  details?: unknown;
  requestId?: string;
};

export class ApiError extends Error implements ApiErrorPayload {
  status: number;
  code: string;
  details?: unknown;
  requestId?: string;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "ApiError";
    this.status = payload.status;
    this.code = payload.code;
    this.details = payload.details;
    this.requestId = payload.requestId;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  skipUnauthorizedEvent?: boolean;
};

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function dispatchUnauthorized() {
  window.dispatchEvent(new CustomEvent("qsw:admin-unauthorized"));
}

export function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return "请求失败，请稍后重试。";
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (method !== "GET" && method !== "HEAD") {
    headers.set("Idempotency-Key", createIdempotencyKey());
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
      credentials: "include",
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "无法连接服务器，请检查网络后重试。",
    });
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const errorPayload = payload as
      | { error?: { code?: string; message?: string; details?: unknown }; requestId?: string; message?: string }
      | null;
    if (response.status === 401 && !options.skipUnauthorizedEvent) dispatchUnauthorized();
    throw new ApiError({
      status: response.status,
      code: errorPayload?.error?.code || `HTTP_${response.status}`,
      message: errorPayload?.error?.message || errorPayload?.message || "请求失败，请稍后重试。",
      details: errorPayload?.error?.details,
      requestId: errorPayload?.requestId,
    });
  }

  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

export const adminApi = {
  login: (username: string, password: string) =>
    apiRequest<{ admin: import("./admin-types").AdminPrincipal; expiresAt: string }>("/admin/auth/login", {
      method: "POST",
      body: { username, password },
      skipUnauthorizedEvent: true,
    }),
  me: () => apiRequest<{ admin: import("./admin-types").AdminPrincipal }>("/admin/auth/me"),
  logout: () => apiRequest<{ ok: boolean }>("/admin/auth/logout", { method: "POST" }),
};