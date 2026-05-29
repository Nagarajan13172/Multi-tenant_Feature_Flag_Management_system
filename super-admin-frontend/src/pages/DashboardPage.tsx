import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Loader2, Plus } from "lucide-react"

import { Header } from "@/components/Header"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ApiError, createOrganization, listOrganizations } from "@/lib/api"
import type { Organization } from "@/lib/types"

const schema = z.object({
  name: z.string().min(1, "Organization name is required"),
})
type Values = z.infer<typeof schema>

export default function DashboardPage() {
  const [orgs, setOrgs] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "" },
  })

  async function load() {
    setLoading(true)
    try {
      setOrgs(await listOrganizations())
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to load organizations"
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function onSubmit(values: Values) {
    const name = values.name.trim()
    setSubmitting(true)
    try {
      await createOrganization(name)
      toast.success(`Created "${name}"`)
      form.reset()
      await load()
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to create organization"
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-svh bg-muted/40">
      <Header subtitle="Super Admin" />
      <main className="mx-auto max-w-5xl space-y-6 p-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Create organization</CardTitle>
            <CardDescription>
              Add a new tenant. Org admins can then sign up into it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="flex flex-col gap-3 sm:flex-row sm:items-start"
                noValidate
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel className="sr-only">
                        Organization name
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Acme Inc" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                  Create
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Organizations</CardTitle>
            <CardDescription>All tenants in the system.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-muted-foreground flex items-center justify-center py-10">
                <Loader2 className="size-5 animate-spin" />
              </div>
            ) : orgs.length === 0 ? (
              <p className="text-muted-foreground py-10 text-center text-sm">
                No organizations yet. Create your first one above.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orgs.map((org) => (
                    <TableRow key={org.id}>
                      <TableCell className="text-muted-foreground">
                        {org.id}
                      </TableCell>
                      <TableCell className="font-medium">{org.name}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(org.created_at).toLocaleString()}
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
