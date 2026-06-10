import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { getUtenti } from "@/app/actions/admin"
import { AdminPanel } from "@/components/admin-panel"

export default async function AdminPage() {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session?.user || session.user.email !== process.env.ADMIN_EMAIL) {
    redirect("/")
  }

  const utenti = await getUtenti()

  return <AdminPanel utenti={utenti} />
}
