// JWT persistence for the super-admin app.
//
// NOTE: For this exercise we store the JWT in localStorage for simplicity.
// In production the more secure approach is an httpOnly, Secure, SameSite
// cookie set by the server — it is not readable by JavaScript, which mitigates
// token theft via XSS. localStorage is intentionally simple here, not ideal.

const TOKEN_KEY = "ff_super_admin_token"

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

/** Decode a JWT payload's `exp` (seconds since epoch), or null if unreadable. */
function getTokenExpiry(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1])) as { exp?: number }
    return typeof payload.exp === "number" ? payload.exp : null
  } catch {
    return null
  }
}

/** A token is valid if it exists, decodes, and has not expired. */
export function isTokenValid(token: string | null): boolean {
  if (!token) return false
  const exp = getTokenExpiry(token)
  if (exp === null) return false
  return Date.now() < exp * 1000
}
