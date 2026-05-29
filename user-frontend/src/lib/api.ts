import type { FlagCheckResponse, PublicOrganization } from "./types"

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

// This app is unauthenticated, so the client never attaches a token.
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }

  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...options, headers })
  } catch {
    throw new ApiError(0, "Cannot reach the server. Is the backend running?")
  }

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const message =
      (data && (data.error || data.message)) || `Request failed (${res.status})`
    throw new ApiError(res.status, message)
  }
  return data as T
}

/** Public org list for the dropdown (no auth required). */
export function listPublicOrganizations() {
  return request<PublicOrganization[]>("/api/organizations/public")
}

/**
 * Check whether a feature is enabled for an organization. The backend returns
 * { enabled: false } when the flag doesn't exist for that org — not an error.
 */
export function checkFlag(organizationId: number, featureKey: string) {
  return request<FlagCheckResponse>("/api/flags/check", {
    method: "POST",
    body: JSON.stringify({
      organizationId,
      feature_key: featureKey,
    }),
  })
}
