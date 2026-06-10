"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { user } from "@/lib/db/schema"
import { headers } from "next/headers"
import { asc } from "drizzle-orm"

async function verificaAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user || session.user.email !== process.env.ADMIN_EMAIL) {
    throw new Error("Non autorizzato")
  }
  return session.user
}

export async function getUtenti() {
  await verificaAdmin()
  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(asc(user.createdAt))
}

export async function creaUtente(nome: string, email: string, password: string) {
  await verificaAdmin()

  const baseUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000"
  const res = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-signup-secret": process.env.SIGNUP_SECRET ?? "",
    },
    body: JSON.stringify({ name: nome, email, password }),
  })

  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(
      data.message ?? data.error?.message ?? "Errore nella creazione dell'utente",
    )
  }

  return { ok: true }
}
