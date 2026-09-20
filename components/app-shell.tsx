"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import useSWR, { useSWRConfig } from "swr"
import { FormTurno } from "@/components/form-turno"
import { StoricoTurni } from "@/components/storico-turni"
import { Riepilogo } from "@/components/riepilogo"
import { BonificoAppetEat } from "@/components/bonifico-appeteat"
import { Analitica } from "@/components/analitica"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  getTurni,
  getPosti,
  getWallet,
  addTurno,
  deleteTurno,
  addPosto,
  setWallet as setWalletAction,
} from "@/app/actions/turni"
import { authClient } from "@/lib/auth-client"
import { type Turno, type Posto } from "@/lib/turni"
import { Pizza, X, LogOut, ShieldCheck } from "lucide-react"
import Link from "next/link"

export function AppShell({
  userName,
  isAdmin,
}: {
  userName: string
  isAdmin?: boolean
}) {
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const [formAperto, setFormAperto] = useState(false)
  const [activeTab, setActiveTab] = useState("storico")
  const [periodo, setPeriodo] = useState("mese")
  const [mostraLordo, setMostraLordo] = useState(false)

  const { data: turni = [], isLoading: loadingTurni } = useSWR<Turno[]>(
    "turni",
    getTurni,
  )
  const { data: posti = [], error: errorePosti } = useSWR<Posto[]>(
    "posti",
    getPosti,
  )
  const { data: wallet = {} } = useSWR<Record<string, number>>(
    "wallet",
    getWallet,
  )

  const aggiungiTurno = async (t: Turno) => {
    await addTurno(t)
    mutate("turni")
    setFormAperto(false)
  }

  const eliminaTurno = async (id: string) => {
    await deleteTurno(id)
    mutate("turni")
  }

  const aggiungiPosto = async (p: Posto) => {
    await addPosto(p)
    mutate("posti")
  }

  const impostaWallet = async (chiave: string, valore: number) => {
    await setWalletAction(chiave, valore)
    mutate("wallet")
  }

  const logout = async () => {
    await authClient.signOut()
    router.push("/sign-in")
    router.refresh()
  }

  return (
    <main className="min-h-screen">
      <header className="glass-overlay backdrop-blur-2xl backdrop-saturate-200 sticky top-0 z-20 border-0 border-b border-border/40">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary">
              <Pizza className="size-5 text-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold leading-tight text-foreground">
                I miei turni
              </h1>
              <p className="truncate text-xs text-muted-foreground">
                Ciao {userName}
              </p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex size-10 items-center justify-center rounded-2xl text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                aria-label="Pannello admin"
              >
                <ShieldCheck className="size-5" />
              </Link>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={logout}
              aria-label="Esci"
              className="size-10 rounded-2xl text-muted-foreground hover:text-destructive"
            >
              <LogOut className="size-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-5 sm:px-6 sm:py-6">
        {/* Riepilogo visibile solo nello Storico */}
        {activeTab === "storico" && (
          <Riepilogo
            turni={turni}
            onNuovoTurno={() => setFormAperto(true)}
            periodo={periodo}
            onPeriodoChange={setPeriodo}
            mostraLordo={mostraLordo}
            onToggleLordo={() => setMostraLordo((v) => !v)}
          />
        )}

        <Tabs defaultValue="storico" onValueChange={setActiveTab}>
          <TabsList className="glass w-full border-0">
            <TabsTrigger value="storico" className="flex-1 text-xs sm:text-sm">
              Storico
            </TabsTrigger>
            <TabsTrigger value="bonifico" className="flex-1 text-xs sm:text-sm">
              Bonifico
            </TabsTrigger>
            <TabsTrigger value="analitica" className="flex-1 text-xs sm:text-sm">
              Analitica
            </TabsTrigger>
          </TabsList>

          <TabsContent value="storico" className="mt-4">
            {loadingTurni ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Caricamento turni...
              </p>
            ) : (
              <StoricoTurni
                turni={turni}
                onDelete={eliminaTurno}
                periodo={periodo}
                mostraLordo={mostraLordo}
              />
            )}
          </TabsContent>

          <TabsContent value="bonifico" className="mt-4">
            <BonificoAppetEat
              turni={turni}
              posti={posti}
              wallet={wallet}
              onSetWallet={impostaWallet}
            />
          </TabsContent>

          <TabsContent value="analitica" className="mt-4">
            <Analitica turni={turni} posti={posti} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Overlay nuovo turno */}
      {formAperto && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background/60 backdrop-blur-xl">
          <div className="glass-overlay backdrop-blur-2xl backdrop-saturate-200 sticky top-0 z-10 border-0 border-b border-border/40">
            <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
              <h2 className="text-base font-bold text-foreground">Nuovo turno</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setFormAperto(false)}
                aria-label="Chiudi"
                className="size-10 rounded-2xl"
              >
                <X className="size-5" />
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6">
              {posti.length > 0 ? (
                <FormTurno
                  posti={posti}
                  onAdd={aggiungiTurno}
                  onAddPosto={aggiungiPosto}
                />
              ) : (
                // Senza posti il form non ha niente da mostrare: dirlo, invece di
                // lasciare una schermata vuota con il solo titolo.
                <p className="py-12 text-center text-sm text-muted-foreground">
                  {errorePosti
                    ? "Non riesco a caricare i posti di lavoro. Riprova tra poco."
                    : "Caricamento posti di lavoro..."}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
