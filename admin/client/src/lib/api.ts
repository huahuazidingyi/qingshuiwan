import { serializeCatalogAsset } from "./assets";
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
      body: options.body === undefined ? undefined : JSON.stringify(options.body, (key, value) => (key === "image" || key === "cover") && typeof value === "string" ? serializeCatalogAsset(value) : value),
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
  snapshot: () => apiRequest<import("./admin-types").AdminSnapshot>("/admin/community/snapshot"),
  login: (username: string, password: string) =>
    apiRequest<{ admin: import("./admin-types").AdminPrincipal; expiresAt: string }>("/admin/auth/login", {
      method: "POST",
      body: { username, password },
      skipUnauthorizedEvent: true,
    }),
  me: () => apiRequest<{ admin: import("./admin-types").AdminPrincipal }>("/admin/auth/me"),
  logout: () => apiRequest<{ ok: boolean }>("/admin/auth/logout", { method: "POST" }),
};

export async function uploadAdminImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
    throw new Error('请选择 JPG、PNG、WebP 或 GIF 图片。');
  }
  if (file.size <= 0 || file.size > 10 * 1024 * 1024) throw new Error('图片大小须在 10 MB 以内。');
  const { uploadId, uploadUrl } = await apiRequest<{ uploadId: string; uploadUrl: string }>('/uploads/presign', {
    method: 'POST', body: { fileName: file.name, size: file.size, mimeType: file.type },
  });
  let response: Response;
  try {
    response = await fetch(uploadUrl, { method: 'PUT', credentials: 'omit', headers: { 'Content-Type': file.type }, body: file });
  } catch {
    throw new Error('无法连接图片存储服务，请检查网络或存储跨域配置。');
  }
  if (!response.ok) throw new Error(`图片上传失败 (${response.status})。`);
  const confirmed = await apiRequest<{ publicUrl: string }>(`/uploads/${encodeURIComponent(uploadId)}/confirm`, { method: 'POST' });
  return confirmed.publicUrl;
}
