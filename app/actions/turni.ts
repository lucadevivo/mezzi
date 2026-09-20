"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { turni, posti, wallet } from "@/lib/db/schema"
import { POSTI_DEFAULT, type Turno, type Posto } from "@/lib/turni"
import { and, asc, desc, eq } from "drizzle-orm"
import { headers } from "next/headers"
import { revalidatePath } from "next/cache"

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error("Non autorizzato")
  return session.user.id
}

// ---- POSTI ----

// Garantisce che l'utente abbia i posti predefiniti al primo accesso
async function assicuraPostiDefault(userId: string) {
  const esistenti = await db
    .select({ nome: posti.nome })
    .from(posti)
    .where(eq(posti.userId, userId))

  // Il confronto è sul nome, non sull'id: l'id di POSTI_DEFAULT è fisso ed è la chiave
  // primaria della tabella, quindi lo può avere un utente solo.
  const nomiEsistenti = new Set(esistenti.map((p) => p.nome))
  const mancanti = POSTI_DEFAULT.filter((p) => !nomiEsistenti.has(p.nome))

  if (mancanti.length > 0) {
    await db.insert(posti).values(
      mancanti.map((p) => ({
        // Un id per utente: con quello fisso il secondo utente andava in conflitto sulla
        // primary key, l'azione falliva e la schermata "Nuovo turno" restava vuota.
        id: `${userId}-${p.id}`,
        userId,
        nome: p.nome,
        fissoDefault: p.fissoDefault,
        tariffaDefault: p.tariffaDefault,
        ritenuta: p.ritenuta,
        oraInizioDefault: p.oraInizioDefault ?? null,
        oraFineDefault: p.oraFineDefault ?? null,
        predefinito: true,
        colore: p.colore ?? null,
      })),
    )
  }
}

export async function getPosti(): Promise<Posto[]> {
  const userId = await getUserId()
  await assicuraPostiDefault(userId)
  const rows = await db
    .select()
    .from(posti)
    .where(eq(posti.userId, userId))
    .orderBy(desc(posti.predefinito), asc(posti.createdAt))

  return rows.map((r) => ({
    id: r.id,
    nome: r.nome,
    fissoDefault: r.fissoDefault,
    tariffaDefault: r.tariffaDefault,
    ritenuta: r.ritenuta,
    oraInizioDefault: r.oraInizioDefault ?? undefined,
    oraFineDefault: r.oraFineDefault ?? undefined,
    predefinito: r.predefinito,
    colore: r.colore ?? undefined,
  }))
}

export async function addPosto(p: Posto) {
  const userId = await getUserId()
  await db.insert(posti).values({
    id: p.id,
    userId,
    nome: p.nome,
    fissoDefault: p.fissoDefault,
    tariffaDefault: p.tariffaDefault,
    ritenuta: p.ritenuta,
    oraInizioDefault: p.oraInizioDefault ?? null,
    oraFineDefault: p.oraFineDefault ?? null,
    predefinito: false,
    colore: p.colore ?? null,
  })
  revalidatePath("/")
}

// ---- TURNI ----

export async function getTurni(): Promise<Turno[]> {
  const userId = await getUserId()
  const rows = await db
    .select()
    .from(turni)
    .where(eq(turni.userId, userId))
    .orderBy(desc(turni.data))

  return rows.map((r) => ({
    id: r.id,
    data: r.data,
    postoId: r.postoId,
    postoNome: r.postoNome,
    fisso: r.fisso,
    consegne: r.consegne,
    tariffaConsegna: r.tariffaConsegna,
    mance: r.mance,
    oraInizio: r.oraInizio ?? undefined,
    oraFine: r.oraFine ?? undefined,
    ritenuta: r.ritenuta,
    note: r.note ?? undefined,
  }))
}

export async function addTurno(t: Turno) {
  const userId = await getUserId()
  await db.insert(turni).values({
    id: t.id,
    userId,
    data: t.data,
    postoId: t.postoId,
    postoNome: t.postoNome,
    fisso: t.fisso,
    consegne: t.consegne,
    tariffaConsegna: t.tariffaConsegna,
    mance: t.mance,
    oraInizio: t.oraInizio ?? null,
    oraFine: t.oraFine ?? null,
    ritenuta: t.ritenuta,
    note: t.note ?? null,
  })
  revalidatePath("/")
}

export async function deleteTurno(id: string) {
  const userId = await getUserId()
  await db.delete(turni).where(and(eq(turni.id, id), eq(turni.userId, userId)))
  revalidatePath("/")
}

// ---- WALLET ----

export async function getWallet(): Promise<Record<string, number>> {
  const userId = await getUserId()
  const rows = await db
    .select()
    .from(wallet)
    .where(eq(wallet.userId, userId))
  const map: Record<string, number> = {}
  for (const r of rows) map[r.chiave] = r.valore
  return map
}

export async function setWallet(chiave: string, valore: number) {
  const userId = await getUserId()
  const esistente = await db
    .select()
    .from(wallet)
    .where(and(eq(wallet.userId, userId), eq(wallet.chiave, chiave)))

  if (esistente.length > 0) {
    await db
      .update(wallet)
      .set({ valore })
      .where(and(eq(wallet.userId, userId), eq(wallet.chiave, chiave)))
  } else {
    await db.insert(wallet).values({ userId, chiave, valore })
  }
  revalidatePath("/")
}
