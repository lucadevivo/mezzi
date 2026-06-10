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
import { Wallet, Pizza, Coins, ShieldMinus, Plus } from "lucide-react"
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

  const stats = [
    {
      label: mostraLordo ? "Incassato lordo" : "Incassato netto",
      value: formatEuro(mostraLordo ? totaleLordo : totaleNetto),
      icon: Wallet,
      highlight: true,
    },
    { label: "Consegne", value: String(totaleConsegne), icon: Pizza },
    { label: "Mance", value: formatEuro(totaleMance), icon: Coins },
    { label: "Ritenuta (recuperabile)", value: formatEuro(totaleRitenuta), icon: ShieldMinus },
  ]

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

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Card
            key={s.label}
            className={
              s.highlight
                ? "border-0 bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                : "glass border-0"
            }
          >
            <CardContent className="flex flex-col gap-2 py-4">
              <div className="flex items-center gap-2">
                <s.icon className="size-4 opacity-80" />
                <span className="text-xs font-medium opacity-90">{s.label}</span>
              </div>
              <span className="text-2xl font-bold tracking-tight">{s.value}</span>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
