import { useNavigate } from "react-router-dom"
import { Flag, LogOut } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/auth"

/** App header: product mark + role label on the left, logout on the right. */
export function Header({ subtitle }: { subtitle: string }) {
  const { logout } = useAuth()
  const navigate = useNavigate()

  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Flag className="size-5" />
          <span className="font-semibold">Feature Flags</span>
          <span className="text-muted-foreground text-sm">/ {subtitle}</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            logout()
            navigate("/login")
          }}
        >
          <LogOut className="size-4" />
          Log out
        </Button>
      </div>
    </header>
  )
}
