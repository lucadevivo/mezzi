"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ALIQUOTA_RITENUTA,
  formatEuro,
  giornoSettimana,
  NOMI_GIORNI,
  type Posto,
  type Turno,
} from "@/lib/turni"
import { BarChart3, Trophy } from "lucide-react"
import { CustomSelect } from "@/components/ui/custom-select"
import { cn } from "@/lib/utils"

type Props = {
  turni: Turno[]
  posti: Posto[]
}

const ORDINE_GIORNI = [1, 2, 3, 4, 5, 6, 0] // Lun → Dom

export function Analitica({ turni, posti }: Props) {
  const [postoFiltro, setPostoFiltro] = useState("")
  const [giornoFiltro, setGiornoFiltro] = useState("")
  const [orarioFiltro, setOrarioFiltro] = useState("")

  // Componenti da includere nel calcolo
  const [inclFisso, setInclFisso] = useState(true)
  const [inclConsegne, setInclConsegne] = useState(true)
  const [inclMance, setInclMance] = useState(true)

  // Netto (true) = applica ritenuta sui turni AppetEat; Lordo (false) = non applicarla
  const [isNetto, setIsNetto] = useState(true)

  const mostraOrarioFiltro = postoFiltro === "appeteat"

  const cambiaPostoFiltro = (v: string) => {
    setPostoFiltro(v)
    setOrarioFiltro("")
  }

  // Mostra il toggle netto/lordo solo se tra i turni filtrati per posto ci sono AppetEat
  const hasTurniConRitenuta = useMemo(() => {
    if (!postoFiltro) return turni.some((t) => t.ritenuta)
    return turni.some((t) => t.postoId === postoFiltro && t.ritenuta)
  }, [turni, postoFiltro])

  const orariAppeteat = useMemo(() => {
    const s = new Set<string>()
    for (const t of turni) {
      if (t.postoId === "appeteat" && t.oraInizio) {
        s.add(t.oraFine ? `${t.oraInizio} – ${t.oraFine}` : t.oraInizio)
      }
    }
    return Array.from(s).sort()
  }, [turni])

  const postoOptions = useMemo(() => [
    { value: "", label: "Tutti i posti" },
    ...posti.map((p) => ({ value: p.id, label: p.nome })),
  ], [posti])

  const giornoOptions = useMemo(() => [
    { value: "", label: "Tutti i giorni" },
    ...ORDINE_GIORNI.map((g) => ({ value: String(g), label: NOMI_GIORNI[g] })),
  ], [])

  const orarioOptions = useMemo(() => [
    { value: "", label: "Tutti gli orari" },
    ...orariAppeteat.map((o) => ({ value: o, label: o })),
  ], [orariAppeteat])

  // Quando è selezionato un posto specifico, le consegne vengono contate
  // come numero puro (non moltiplicate per la tariffa).
  // Con "tutti i posti" si usano gli euro (tariffe diverse tra posti).
  const consegneIsCount = postoFiltro !== ""

  // True solo quando l'unica metrica selezionata è il conteggio consegne
  const isCountMode = consegneIsCount && inclConsegne && !inclFisso && !inclMance

  const formatVal = (n: number) =>
    isCountMode
      ? n.toLocaleString("it-IT", { maximumFractionDigits: 1 })
      : formatEuro(n)

  const turniFiltrati = useMemo(() => {
    return turni.filter((t) => {
      if (postoFiltro && t.postoId !== postoFiltro) return false
      if (giornoFiltro !== "" && giornoSettimana(t.data) !== Number(giornoFiltro)) return false
      if (mostraOrarioFiltro && orarioFiltro) {
        const chiave = t.oraFine ? `${t.oraInizio} – ${t.oraFine}` : t.oraInizio
        if (chiave !== orarioFiltro) return false
      }
      return true
    })
  }, [turni, postoFiltro, giornoFiltro, orarioFiltro, mostraOrarioFiltro])

  const gruppi = useMemo(() => {
    const perData = new Map<string, number>()
    for (const t of turniFiltrati) {
      // La ritenuta si applica solo ai turni con ritenuta=true (AppetEat), e solo in modalità netto
      const aliquota = (t.ritenuta && isNetto) ? ALIQUOTA_RITENUTA : 0
      let v = 0
      if (inclFisso) v += t.fisso * (1 - aliquota)
      if (inclConsegne) {
        if (consegneIsCount) {
          v += t.consegne                                            // conteggio puro
        } else {
          v += t.consegne * t.tariffaConsegna * (1 - aliquota)      // valore in €
        }
      }
      if (inclMance) v += t.mance  // le mance non hanno ritenuta
      perData.set(t.data, (perData.get(t.data) ?? 0) + v)
    }

    const perGiorno = new Map<number, { totale: number; giorni: number }>()
    for (const [data, valore] of perData.entries()) {
      const g = giornoSettimana(data)
      const cur = perGiorno.get(g) ?? { totale: 0, giorni: 0 }
      cur.totale += valore
      cur.giorni += 1
      perGiorno.set(g, cur)
    }

    return ORDINE_GIORNI.map((g) => {
      const v = perGiorno.get(g)
      return {
        giorno: g,
        nome: NOMI_GIORNI[g],
        media: v && v.giorni ? v.totale / v.giorni : null,
        giorni: v?.giorni ?? 0,
      }
    }).filter((g) => g.giorni > 0)
  }, [turniFiltrati, inclFisso, inclConsegne, inclMance, isNetto, consegneIsCount])

  const max = useMemo(() => Math.max(0, ...gruppi.map((g) => g.media ?? 0)), [gruppi])

  const migliore = useMemo(() => {
    if (!gruppi.length) return null
    return gruppi.reduce((best, g) => ((g.media ?? 0) > (best.media ?? 0) ? g : best))
  }, [gruppi])

  const labelAnalisi = useMemo(() => {
    const parti = [
      inclFisso ? "fisso" : null,
      inclConsegne ? (consegneIsCount ? "consegne (n°)" : "consegne (€)") : null,
      inclMance ? "mance" : null,
    ].filter(Boolean).join(" + ") || "—"
    if (hasTurniConRitenuta && (inclFisso || (!consegneIsCount && inclConsegne))) {
      return `${parti} · ${isNetto ? "netto" : "lordo"}`
    }
    return parti
  }, [inclFisso, inclConsegne, inclMance, isNetto, hasTurniConRitenuta, consegneIsCount])

  if (turni.length === 0) {
    return (
      <Card className="glass border-0">
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-secondary">
            <BarChart3 className="size-6 text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">
            Registra qualche turno per vedere le analisi.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="glass-strong border-0">
        <CardContent className="flex flex-col gap-4 py-4">
          {/* Riga 1: posto + giorno */}
          <div className="grid grid-cols-2 gap-3">
            <CustomSelect
              label="Posto di lavoro"
              value={postoFiltro}
              onChange={cambiaPostoFiltro}
              options={postoOptions}
            />
            <CustomSelect
              label="Giorno della settimana"
              value={giornoFiltro}
              onChange={setGiornoFiltro}
              options={giornoOptions}
            />
          </div>

          {/* Orario (solo AppetEat) */}
          {mostraOrarioFiltro && (
            <CustomSelect
              label="Orario (AppetEat)"
              value={orarioFiltro}
              onChange={setOrarioFiltro}
              options={orarioOptions}
            />
          )}

          {/* Separatore */}
          <div className="h-px bg-border/50" />

          {/* Cosa analizzare */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="px-1 text-xs font-medium text-muted-foreground">
                Cosa analizzare
              </span>
              {/* Toggle netto/lordo — solo se ci sono turni AppetEat */}
              {hasTurniConRitenuta && (
                <div className="glass flex rounded-full p-0.5">
                  {(["Netto", "Lordo"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setIsNetto(m === "Netto")}
                      className={cn(
                        "rounded-full px-3 py-1 text-[11px] font-semibold transition-all",
                        (m === "Netto") === isNetto
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground",
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Chip componenti — combinabili liberamente */}
            <div className="flex flex-wrap gap-2">
              {([
                { key: "fisso",    label: "Fisso",         active: inclFisso,    toggle: () => setInclFisso((v) => !v) },
                { key: "consegne", label: consegneIsCount ? "Consegne (n°)" : "Consegne (€)", active: inclConsegne, toggle: () => setInclConsegne((v) => !v) },
                { key: "mance",    label: "Mance",         active: inclMance,    toggle: () => setInclMance((v) => !v) },
              ] as const).map(({ key, label, active, toggle }) => (
                <button
                  key={key}
                  type="button"
                  onClick={toggle}
                  className={cn(
                    "rounded-full px-4 py-2 text-xs font-semibold transition-all",
                    active
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                      : "glass text-muted-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Migliore */}
      {migliore && (migliore.media ?? 0) > 0 && gruppi.length > 1 && (
        <Card className="glass-strong border-0">
          <CardContent className="flex items-center gap-3 py-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary shadow-lg shadow-primary/30">
              <Trophy className="size-5 text-primary-foreground" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-muted-foreground">
                Miglior giorno · {labelAnalisi}
              </span>
              <span className="text-base font-bold text-foreground">
                {migliore.nome} · {formatVal(migliore.media ?? 0)}
              </span>
              <span className="text-xs text-muted-foreground">
                media su {migliore.giorni}{" "}
                {migliore.giorni === 1 ? "giorno" : "giorni"}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Barre */}
      {gruppi.length === 0 ? (
        <Card className="glass border-0">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Nessun turno trovato con questi filtri.
          </CardContent>
        </Card>
      ) : (
        <Card className="glass border-0">
          <CardHeader className="gap-1">
            <CardTitle className="text-base">Media per giorno</CardTitle>
            <span className="text-xs text-muted-foreground">
              {labelAnalisi} · media per giorno lavorato
            </span>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {gruppi.map((g) => {
              const pct = max > 0 ? ((g.media ?? 0) / max) * 100 : 0
              const isMax = migliore?.giorno === g.giorno && (g.media ?? 0) > 0
              return (
                <div key={g.giorno} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">{g.nome}</span>
                    <span className={isMax ? "font-bold text-primary" : "font-medium text-foreground"}>
                      {formatVal(g.media ?? 0)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        isMax ? "bg-primary" : "bg-muted-foreground/40",
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    su {g.giorni} {g.giorni === 1 ? "giorno" : "giorni"}
                  </span>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
