const API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1").replace(/\/$/, "");

type ApiOptions = Omit<RequestInit, "headers"> & { headers?: Record<string, string> };
const pendingGetRequests = new Map<string, Promise<unknown>>();

async function sendRequest<T>(url: string, token: string | null, options: ApiOptions): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const validationMessage = payload?.errors ? Object.values(payload.errors).flat()[0] : undefined;
    throw new Error(payload?.message || validationMessage || `Permintaan gagal (${response.status}).`);
  }
  return payload as T;
}

export function apiRequest<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const token = window.sessionStorage.getItem("aywise-api-token");
  const url = `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  const method = (options.method || "GET").toUpperCase();
  if (method !== "GET") return sendRequest<T>(url, token, options);

  const key = `${url}:${token || "anonymous"}`;
  const pending = pendingGetRequests.get(key);
  if (pending) return pending as Promise<T>;

  const request = sendRequest<T>(url, token, options);
  pendingGetRequests.set(key, request);
  void request.then(() => pendingGetRequests.delete(key), () => pendingGetRequests.delete(key));
  return request;
}
