import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react"

import {
  clearToken,
  getToken,
  isTokenValid,
  setToken as persistToken,
} from "./token-storage"

interface AuthContextValue {
  token: string | null
  isAuthenticated: boolean
  login: (token: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(() => {
    const existing = getToken()
    return isTokenValid(existing) ? existing : null
  })

  const login = useCallback((next: string) => {
    persistToken(next)
    setTokenState(next)
  }, [])

  const logout = useCallback(() => {
    clearToken()
    setTokenState(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{ token, isAuthenticated: isTokenValid(token), login, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider")
  return ctx
}
