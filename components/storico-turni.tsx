"use client"

import { useMemo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import {
  totaleTurno,
  ritenutaTurno,
  lordoTurno,
  formatEuro,
  formatData,
  meseDi,
  type Turno,
} from "@/lib/turni"
import { Button } from "@/components/ui/button"
import { Trash2, Pizza, Banknote, Coins, Clock } from "lucide-react"

type Props = {
  turni: Turno[]
  onDelete: (id: string) => void
  periodo: string
  mostraLordo: boolean
}

export function StoricoTurni({ turni, onDelete, periodo, mostraLordo }: Props) {
  const turniFiltrati = useMemo(() => {
    if (periodo === "tutto") return turni
    if (periodo === "mese") {
      const meseCorrente = new Date().toISOString().slice(0, 7)
      return turni.filter((t) => meseDi(t.data) === meseCorrente)
    }
    return turni.filter((t) => meseDi(t.data) === periodo)
  }, [turni, periodo])

  if (turniFiltrati.length === 0) {
    return (
      <Card className="glass border-0">
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-secondary">
            <Pizza className="size-6 text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">
            {turni.length === 0
              ? "Nessun turno registrato. Aggiungi il tuo primo turno!"
              : "Nessun turno in questo periodo."}
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {turniFiltrati.map((t) => {
        const importo = mostraLordo
          ? lordoTurno(t) + t.mance
          : totaleTurno(t)

        return (
          <Card key={t.id} className="glass border-0">
            <CardContent className="flex items-start justify-between gap-3 py-4">
              <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold capitalize text-foreground">
                    {formatData(t.data)}
                  </span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                    {t.postoNome}
                  </span>
                  {t.ritenuta && (
                    <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">
                      -20%
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {(t.oraInizio || t.oraFine) && (
                    <span className="flex items-center gap-1">
                      <Clock className="size-3.5" />
                      {t.oraInizio ?? "?"}–{t.oraFine ?? "?"}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Banknote className="size-3.5" />
                    Fisso {formatEuro(t.fisso)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Pizza className="size-3.5" />
                    {t.consegne} × {formatEuro(t.tariffaConsegna)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Coins className="size-3.5" />
                    Mance {formatEuro(t.mance)}
                  </span>
                </div>
                {t.note && (
                  <span className="text-xs italic text-muted-foreground">
                    {t.note}
                  </span>
                )}
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-lg font-bold text-primary">
                  {formatEuro(importo)}
                </span>
                {t.ritenuta && !mostraLordo && (
                  <span className="text-[11px] text-destructive">
                    −{formatEuro(ritenutaTurno(t))} rit.
                  </span>
                )}
                {t.ritenuta && mostraLordo && (
                  <span className="text-[11px] text-muted-foreground">
                    lordo
                  </span>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => onDelete(t.id)}
                  aria-label="Elimina turno"
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
