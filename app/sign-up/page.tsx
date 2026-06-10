import { redirect } from "next/navigation"

// Registrazione pubblica disabilitata. Gli account vengono creati dall'admin.
export default function SignUpPage() {
  redirect("/sign-in")
}
