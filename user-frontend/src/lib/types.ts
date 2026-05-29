// Shared domain + API types. These mirror the backend responses.

export type Role = "super_admin" | "org_admin" | "end_user"

export interface Organization {
  id: number
  name: string
  created_at: string
}

/** The trimmed shape returned by GET /api/organizations/public. */
export interface PublicOrganization {
  id: number
  name: string
}

export interface FeatureFlag {
  id: number
  organization_id: number
  feature_key: string
  enabled: boolean
  updated_at: string
}

export interface AuthUser {
  id: number
  email: string
  role: Role
  organizationId?: number | null
}

/** Response shape for all login/signup endpoints. */
export interface AuthResponse {
  token: string
  user: AuthUser
}

export interface FlagCheckResponse {
  enabled: boolean
}
