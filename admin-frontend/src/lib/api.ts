import { getToken } from "./token-storage"
import type { AuthResponse, FeatureFlag, PublicOrganization } from "./types"

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000"

/** A typed error thrown for any non-2xx response (or network failure). */
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

/**
 * Thin fetch wrapper: attaches the JWT as a Bearer token, JSON-encodes bodies,
 * and throws a typed ApiError on failure so callers can branch on status.
 */
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }
  const token = getToken()
  if (token) headers.set("Authorization", `Bearer ${token}`)

  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...options, headers })
  } catch {
    throw new ApiError(0, "Cannot reach the server. Is the backend running?")
  }

  if (res.status === 204) return undefined as T

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const message =
      (data && (data.error || data.message)) || `Request failed (${res.status})`
    throw new ApiError(res.status, message)
  }
  return data as T
}

const http = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PATCH",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
}

// --- Auth ---

export function adminSignup(
  email: string,
  password: string,
  organizationId: number
) {
  return http.post<AuthResponse>("/api/auth/admin/signup", {
    email,
    password,
    organizationId,
  })
}

export function adminLogin(email: string, password: string) {
  return http.post<AuthResponse>("/api/auth/admin/login", { email, password })
}

/** Public org list for the signup dropdown (no auth required). */
export function listPublicOrganizations() {
  return http.get<PublicOrganization[]>("/api/organizations/public")
}

// --- Feature flags (scoped to the caller's org server-side) ---

export function listFlags() {
  return http.get<FeatureFlag[]>("/api/flags")
}

export function createFlag(featureKey: string, enabled: boolean) {
  return http.post<FeatureFlag>("/api/flags", {
    feature_key: featureKey,
    enabled,
  })
}

export function updateFlag(id: number, enabled: boolean) {
  return http.patch<FeatureFlag>(`/api/flags/${id}`, { enabled })
}

export function deleteFlag(id: number) {
  return http.del<void>(`/api/flags/${id}`)
}
