import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { AppShell } from "@/components/app-shell"

export default async function Page() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/sign-in")

  const isAdmin = session.user.email === process.env.ADMIN_EMAIL
  return <AppShell userName={session.user.name} isAdmin={isAdmin} />
}
