import { getToken } from "./token-storage"
import type { AuthResponse, Organization } from "./types"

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
}

// --- Super-admin endpoints ---

export function superAdminLogin(email: string, password: string) {
  return http.post<AuthResponse>("/api/auth/super-admin/login", {
    email,
    password,
  })
}

export function listOrganizations() {
  return http.get<Organization[]>("/api/organizations")
}

export function createOrganization(name: string) {
  return http.post<Organization>("/api/organizations", { name })
}
