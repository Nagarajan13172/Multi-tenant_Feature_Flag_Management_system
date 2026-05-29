import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Loader2, Plus, Trash2 } from "lucide-react"

import { Header } from "@/components/Header"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  ApiError,
  createFlag,
  deleteFlag,
  listFlags,
  updateFlag,
} from "@/lib/api"
import type { FeatureFlag } from "@/lib/types"

const createSchema = z.object({
  feature_key: z.string().min(1, "Feature key is required"),
  enabled: z.boolean(),
})
type CreateValues = z.infer<typeof createSchema>

export default function DashboardPage() {
  const [flags, setFlags] = useState<FeatureFlag[]>([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [togglingId, setTogglingId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const form = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { feature_key: "", enabled: false },
  })

  async function load() {
    setLoading(true)
    try {
      setFlags(await listFlags())
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to load flags"
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function onCreate(values: CreateValues) {
    const featureKey = values.feature_key.trim()
    setSubmitting(true)
    try {
      const created = await createFlag(featureKey, values.enabled)
      setFlags((prev) =>
        [...prev, created].sort((a, b) =>
          a.feature_key.localeCompare(b.feature_key)
        )
      )
      toast.success(`Created "${created.feature_key}"`)
      form.reset()
      setCreateOpen(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to create flag")
    } finally {
      setSubmitting(false)
    }
  }

  async function onToggle(flag: FeatureFlag, next: boolean) {
    setTogglingId(flag.id)
    try {
      const updated = await updateFlag(flag.id, next)
      setFlags((prev) => prev.map((f) => (f.id === flag.id ? updated : f)))
      toast.success(
        `"${flag.feature_key}" ${next ? "enabled" : "disabled"}`
      )
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update flag")
      void load() // resync on failure
    } finally {
      setTogglingId(null)
    }
  }

  async function onDelete(flag: FeatureFlag) {
    setDeletingId(flag.id)
    try {
      await deleteFlag(flag.id)
      setFlags((prev) => prev.filter((f) => f.id !== flag.id))
      toast.success(`Deleted "${flag.feature_key}"`)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete flag")
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="min-h-svh bg-muted/40">
      <Header subtitle="Admin" />
      <main className="mx-auto max-w-5xl space-y-6 p-4 py-8">
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
            <div className="space-y-1.5">
              <CardTitle>Feature flags</CardTitle>
              <CardDescription>
                Flags for your organization. Toggle to enable or disable.
              </CardDescription>
            </div>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="size-4" />
                  New flag
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create feature flag</DialogTitle>
                  <DialogDescription>
                    Add a new flag for your organization.
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form
                    id="create-flag-form"
                    onSubmit={form.handleSubmit(onCreate)}
                    className="grid gap-4"
                    noValidate
                  >
                    <FormField
                      control={form.control}
                      name="feature_key"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Feature key</FormLabel>
                          <FormControl>
                            <Input placeholder="new-dashboard" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="enabled"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>Enabled</FormLabel>
                            <FormDescription>
                              Turn the feature on at creation.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </form>
                </Form>
                <DialogFooter>
                  <Button
                    type="submit"
                    form="create-flag-form"
                    disabled={submitting}
                  >
                    {submitting && <Loader2 className="size-4 animate-spin" />}
                    Create flag
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="text-muted-foreground flex items-center justify-center py-10">
                <Loader2 className="size-5 animate-spin" />
              </div>
            ) : flags.length === 0 ? (
              <p className="text-muted-foreground py-10 text-center text-sm">
                No feature flags yet. Create your first one with “New flag”.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Feature key</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {flags.map((flag) => (
                    <TableRow key={flag.id}>
                      <TableCell className="font-medium">
                        {flag.feature_key}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={flag.enabled}
                            disabled={togglingId === flag.id}
                            onCheckedChange={(next) => onToggle(flag, next)}
                            aria-label={`Toggle ${flag.feature_key}`}
                          />
                          <Badge
                            variant={flag.enabled ? "success" : "secondary"}
                          >
                            {flag.enabled ? "Enabled" : "Disabled"}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={deletingId === flag.id}
                              aria-label={`Delete ${flag.feature_key}`}
                            >
                              {deletingId === flag.id ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <Trash2 className="size-4" />
                              )}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete flag?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This permanently deletes “{flag.feature_key}”.
                                This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-white hover:bg-destructive/90"
                                onClick={() => onDelete(flag)}
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
