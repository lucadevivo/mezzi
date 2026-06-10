"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { creaUtente } from "@/app/actions/admin"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { UserPlus, Users } from "lucide-react"

type Utente = {
  id: string
  name: string
  email: string
  createdAt: Date
}

export function AdminPanel({ utenti: utentiIniziali }: { utenti: Utente[] }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errore, setErrore] = useState<string | null>(null)
  const [successo, setSuccesso] = useState<string | null>(null)

  const handleCrea = (e: React.FormEvent) => {
    e.preventDefault()
    setErrore(null)
    setSuccesso(null)

    startTransition(async () => {
      try {
        await creaUtente(nome.trim(), email.trim(), password)
        setSuccesso(`Account creato per ${nome.trim()} (${email.trim()})`)
        setNome("")
        setEmail("")
        setPassword("")
        router.refresh()
      } catch (err: unknown) {
        setErrore(err instanceof Error ? err.message : "Errore sconosciuto")
      }
    })
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pannello admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Crea e gestisci gli account degli utenti.
          </p>
        </div>

        {/* Form creazione utente */}
        <Card className="glass border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserPlus className="size-4 text-primary" />
              Crea nuovo account
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCrea} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="nome">Nome</Label>
                <Input
                  id="nome"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  placeholder="Nome e cognome"
                  autoComplete="off"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="nome@esempio.it"
                  autoComplete="off"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="password">Password temporanea</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Almeno 8 caratteri"
                  autoComplete="new-password"
                />
              </div>

              {errore && (
                <p className="text-sm text-destructive" role="alert">
                  {errore}
                </p>
              )}
              {successo && (
                <p className="text-sm text-green-600 dark:text-green-400" role="status">
                  ✓ {successo}
                </p>
              )}

              <Button type="submit" disabled={isPending} className="w-full">
                {isPending ? "Creazione in corso..." : "Crea account"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Lista utenti */}
        <Card className="glass border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="size-4 text-primary" />
              Utenti registrati ({utentiIniziali.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {utentiIniziali.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-lg bg-secondary/50 px-4 py-3"
              >
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">{u.name}</span>
                  <span className="text-xs text-muted-foreground">{u.email}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(u.createdAt).toLocaleDateString("it-IT")}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <a
          href="/"
          className="text-center text-sm text-muted-foreground hover:text-foreground"
        >
          ← Torna all'app
        </a>
      </div>
    </main>
  )
}
