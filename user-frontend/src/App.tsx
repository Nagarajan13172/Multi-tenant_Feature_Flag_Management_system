import { useEffect, useState } from "react"
import { toast } from "sonner"
import { CheckCircle2, Flag, Loader2, MinusCircle, Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ApiError, checkFlag, listPublicOrganizations } from "@/lib/api"
import type { PublicOrganization } from "@/lib/types"

interface CheckResult {
  enabled: boolean
  featureKey: string
  orgName: string
}

export default function App() {
  const [orgs, setOrgs] = useState<PublicOrganization[]>([])
  const [loadingOrgs, setLoadingOrgs] = useState(true)
  const [organizationId, setOrganizationId] = useState("")
  const [featureKey, setFeatureKey] = useState("")
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<CheckResult | null>(null)

  useEffect(() => {
    listPublicOrganizations()
      .then(setOrgs)
      .catch((err) =>
        toast.error(
          err instanceof ApiError ? err.message : "Failed to load organizations"
        )
      )
      .finally(() => setLoadingOrgs(false))
  }, [])

  const noOrgs = !loadingOrgs && orgs.length === 0

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    const key = featureKey.trim()
    if (!organizationId) {
      toast.error("Please select an organization")
      return
    }
    if (!key) {
      toast.error("Please enter a feature key")
      return
    }

    setChecking(true)
    setResult(null)
    try {
      const res = await checkFlag(Number(organizationId), key)
      const orgName =
        orgs.find((o) => String(o.id) === organizationId)?.name ?? "organization"
      setResult({ enabled: res.enabled, featureKey: key, orgName })
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Check failed")
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="min-h-svh bg-muted/40">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 max-w-xl items-center gap-2 px-4">
          <Flag className="size-5" />
          <span className="font-semibold">Feature Flags</span>
          <span className="text-muted-foreground text-sm">/ Feature Check</span>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle>Check a feature</CardTitle>
            <CardDescription>
              Pick your organization and enter a feature key to see if it's
              enabled.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="grid gap-4">
              <div className="grid gap-2">
                <label htmlFor="org" className="text-sm font-medium">
                  Organization
                </label>
                <Select
                  value={organizationId}
                  onValueChange={setOrganizationId}
                  disabled={loadingOrgs || noOrgs}
                >
                  <SelectTrigger id="org" className="w-full">
                    <SelectValue
                      placeholder={
                        loadingOrgs ? "Loading…" : "Select an organization"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {orgs.map((org) => (
                      <SelectItem key={org.id} value={String(org.id)}>
                        {org.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {noOrgs && (
                  <p className="text-muted-foreground text-sm">
                    No organizations are available yet.
                  </p>
                )}
              </div>

              <div className="grid gap-2">
                <label htmlFor="feature-key" className="text-sm font-medium">
                  Feature key
                </label>
                <Input
                  id="feature-key"
                  placeholder="new-dashboard"
                  value={featureKey}
                  onChange={(e) => setFeatureKey(e.target.value)}
                />
              </div>

              <Button type="submit" disabled={checking || loadingOrgs || noOrgs}>
                {checking ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Search className="size-4" />
                )}
                Check feature
              </Button>
            </form>

            {result && (
              <div className="mt-6 rounded-lg border p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-muted-foreground text-sm">
                      {result.orgName}
                    </p>
                    <p className="truncate font-medium">{result.featureKey}</p>
                  </div>
                  {result.enabled ? (
                    <Badge variant="success" className="gap-1">
                      <CheckCircle2 className="size-3" />
                      Enabled
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="gap-1">
                      <MinusCircle className="size-3" />
                      Disabled
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
