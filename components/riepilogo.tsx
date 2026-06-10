"use client"

import { useMemo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import {
  totaleTurno,
  ritenutaTurno,
  lordoTurno,
  formatEuro,
  formatMese,
  meseDi,
  type Turno,
} from "@/lib/turni"
import { Wallet, Pizza, Coins, ShieldMinus, Plus, CalendarDays } from "lucide-react"
import { CustomSelect } from "@/components/ui/custom-select"
import { cn } from "@/lib/utils"

type Props = {
  turni: Turno[]
  onNuovoTurno: () => void
  periodo: string
  onPeriodoChange: (v: string) => void
  mostraLordo: boolean
  onToggleLordo: () => void
}

export function Riepilogo({
  turni,
  onNuovoTurno,
  periodo,
  onPeriodoChange,
  mostraLordo,
  onToggleLordo,
}: Props) {
  // Mesi disponibili, ordinati dal più recente
  const mesiDisponibili = useMemo(() => {
    const set = new Set(turni.map((t) => meseDi(t.data)))
    return Array.from(set).sort().reverse()
  }, [turni])

  const periodoOptions = useMemo(() => {
    const meseCorrente = new Date().toISOString().slice(0, 7)
    return [
      { value: "tutto", label: "Tutto il periodo" },
      { value: "mese",  label: "Questo mese" },
      ...mesiDisponibili
        .filter((m) => m !== meseCorrente)
        .map((m) => ({ value: m, label: formatMese(m) })),
    ]
  }, [mesiDisponibili])

  const turniFiltrati = useMemo(() => {
    if (periodo === "tutto") return turni
    if (periodo === "mese") {
      const meseCorrente = new Date().toISOString().slice(0, 7)
      return turni.filter((t) => meseDi(t.data) === meseCorrente)
    }
    return turni.filter((t) => meseDi(t.data) === periodo)
  }, [turni, periodo])

  const totaleNetto  = turniFiltrati.reduce((s, t) => s + totaleTurno(t), 0)
  const totaleMance  = turniFiltrati.reduce((s, t) => s + t.mance, 0)
  const totaleConsegne = turniFiltrati.reduce((s, t) => s + t.consegne, 0)
  const totaleRitenuta = turniFiltrati.reduce((s, t) => s + ritenutaTurno(t), 0)
  const totaleLordo  = turniFiltrati.reduce((s, t) => s + lordoTurno(t) + t.mance, 0)

  return (
    <div className="flex flex-col gap-3">
      {/* Riga: periodo + toggle lordo/netto + nuovo turno */}
      <div className="flex items-center gap-2">
        <CustomSelect
          value={periodo}
          onChange={onPeriodoChange}
          options={periodoOptions}
          variant="pill"
          className="flex-1 min-w-0"
        />

        {/* Segmented control lordo / netto */}
        <div className="glass flex shrink-0 rounded-full p-0.5">
          {(["Netto", "Lordo"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={onToggleLordo}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all",
                (m === "Lordo") === mostraLordo
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Pulsante nuovo turno */}
        <button
          type="button"
          onClick={onNuovoTurno}
          aria-label="Crea nuovo turno"
          className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30"
        >
          <Plus className="size-5" />
        </button>
      </div>

      {/* Stat cards — incassato full-width, poi 2×2 */}
      <div className="grid grid-cols-2 gap-3">
        {/* Incassato — riga intera */}
        <Card className="col-span-2 border-0 bg-primary text-primary-foreground shadow-lg shadow-primary/30">
          <CardContent className="flex items-center justify-between py-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Wallet className="size-4 opacity-80" />
                <span className="text-xs font-medium opacity-90">
                  {mostraLordo ? "Incassato lordo" : "Incassato netto"}
                </span>
              </div>
              <span className="text-3xl font-bold tracking-tight">
                {formatEuro(mostraLordo ? totaleLordo : totaleNetto)}
              </span>
            </div>
            <div className="flex flex-col items-end gap-1">
              <CalendarDays className="size-4 opacity-60" />
              <span className="text-2xl font-bold tracking-tight">{turniFiltrati.length}</span>
              <span className="text-xs opacity-75">
                {turniFiltrati.length === 1 ? "turno" : "turni"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Consegne */}
        <Card className="glass border-0">
          <CardContent className="flex flex-col gap-2 py-4">
            <div className="flex items-center gap-2">
              <Pizza className="size-4 opacity-80" />
              <span className="text-xs font-medium text-muted-foreground">Consegne</span>
            </div>
            <span className="text-2xl font-bold tracking-tight text-foreground">{totaleConsegne}</span>
          </CardContent>
        </Card>

        {/* Mance */}
        <Card className="glass border-0">
          <CardContent className="flex flex-col gap-2 py-4">
            <div className="flex items-center gap-2">
              <Coins className="size-4 opacity-80" />
              <span className="text-xs font-medium text-muted-foreground">Mance</span>
            </div>
            <span className="text-2xl font-bold tracking-tight text-foreground">{formatEuro(totaleMance)}</span>
          </CardContent>
        </Card>

        {/* Ritenuta */}
        <Card className="glass col-span-2 border-0">
          <CardContent className="flex items-center justify-between py-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <ShieldMinus className="size-4" />
              <span className="text-xs font-medium">Ritenuta (recuperabile)</span>
            </div>
            <span className="text-base font-bold text-foreground">{formatEuro(totaleRitenuta)}</span>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
