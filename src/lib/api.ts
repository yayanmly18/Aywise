// Alamat API berasal dari environment agar bisa dibedakan antara lokal dan server.
// VITE_API_BASE_URL is used by the project environment; keep VITE_API_URL as a
// backwards-compatible alias for existing local setups.
const API_BASE = (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1").replace(/\/$/, "");

// Opsi fetch yang menerima header khusus aplikasi.
type ApiOptions = Omit<RequestInit, "headers"> & { headers?: Record<string, string> };
// Menyatukan GET identik yang masih berjalan agar tidak mengirim permintaan ganda.
const pendingGetRequests = new Map<string, Promise<unknown>>();
const AUTH_TOKEN_KEY = "aywise-api-token";

// Token sesi biasa tersimpan sampai tab browser ditutup; sesi ingat saya disimpan lintas pembukaan browser.
export function getAuthToken(): string | null {
  return window.localStorage.getItem(AUTH_TOKEN_KEY) || window.sessionStorage.getItem(AUTH_TOKEN_KEY);
}

export function saveAuthToken(token: string, rememberMe: boolean): void {
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
  (rememberMe ? window.localStorage : window.sessionStorage).setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
}

// Mengirim request, memasang header autentikasi, dan mengubah error API menjadi pesan.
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

// Fungsi akses API yang dipakai halaman frontend; GET yang sama memakai request aktif.
export function apiRequest<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const token = getAuthToken();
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
