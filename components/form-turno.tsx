"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ALIQUOTA_RITENUTA,
  lordoTurno,
  nettoTurno,
  ritenutaTurno,
  totaleTurno,
  formatEuro,
  type Posto,
  type Turno,
} from "@/lib/turni"
import { Plus, Clock, Store } from "lucide-react"

type Props = {
  posti: Posto[]
  onAdd: (t: Turno) => void
  onAddPosto: (p: Posto) => void
}

const oggiISO = () => new Date().toISOString().slice(0, 10)

const num = (v: string) => {
  const n = Number.parseFloat(v.replace(",", "."))
  return Number.isFinite(n) ? n : 0
}

export function FormTurno({ posti, onAdd, onAddPosto }: Props) {
  const [postoId, setPostoId] = useState(posti[0]?.id ?? "")
  const [data, setData] = useState(oggiISO())
  const [fisso, setFisso] = useState(String(posti[0]?.fissoDefault ?? ""))
  const [consegne, setConsegne] = useState("")
  const [tariffaConsegna, setTariffaConsegna] = useState(
    String(posti[0]?.tariffaDefault ?? "2"),
  )
  const [mance, setMance] = useState("")
  const [oraInizio, setOraInizio] = useState(posti[0]?.oraInizioDefault ?? "")
  const [oraFine, setOraFine] = useState(posti[0]?.oraFineDefault ?? "")
  const [note, setNote] = useState("")

  // form nuovo posto
  const [nuovoPostoOpen, setNuovoPostoOpen] = useState(false)
  const [npNome, setNpNome] = useState("")
  const [npFisso, setNpFisso] = useState("")
  const [npTariffa, setNpTariffa] = useState("")
  const [npRitenuta, setNpRitenuta] = useState(false)
  const [npInizio, setNpInizio] = useState("")
  const [npFine, setNpFine] = useState("")

  const postoSel = useMemo(
    () => posti.find((p) => p.id === postoId),
    [posti, postoId],
  )

  // la ritenuta è una proprietà del posto: obbligatoria se il posto la prevede
  const ritenuta = postoSel?.ritenuta ?? false

  // quando cambio posto, applico i suoi default
  const selezionaPosto = (id: string | null) => {
    const p = posti.find((x) => x.id === id)
    if (!p) return
    setPostoId(p.id)
    setFisso(String(p.fissoDefault))
    setTariffaConsegna(String(p.tariffaDefault))
    setOraInizio(p.oraInizioDefault ?? "")
    setOraFine(p.oraFineDefault ?? "")
  }

  const turnoAnteprima: Turno = {
    id: "",
    data,
    postoId,
    postoNome: postoSel?.nome ?? "",
    fisso: num(fisso),
    consegne: num(consegne),
    tariffaConsegna: num(tariffaConsegna),
    mance: num(mance),
    ritenuta,
  }

  const handleSave = () => {
    if (!data || !postoSel) return
    onAdd({
      id: crypto.randomUUID(),
      data,
      postoId,
      postoNome: postoSel.nome,
      fisso: num(fisso),
      consegne: Math.round(num(consegne)),
      tariffaConsegna: num(tariffaConsegna),
      mance: num(mance),
      oraInizio: oraInizio || undefined,
      oraFine: oraFine || undefined,
      ritenuta,
      note: note.trim() || undefined,
    })
    setConsegne("")
    setMance("")
    setNote("")
    setData(oggiISO())
  }

  const salvaNuovoPosto = () => {
    if (!npNome.trim()) return
    const nuovo: Posto = {
      id: crypto.randomUUID(),
      nome: npNome.trim(),
      fissoDefault: num(npFisso),
      tariffaDefault: num(npTariffa),
      ritenuta: npRitenuta,
      oraInizioDefault: npInizio || undefined,
      oraFineDefault: npFine || undefined,
      colore: "var(--chart-4)",
    }
    onAddPosto(nuovo)
    setNuovoPostoOpen(false)
    setNpNome("")
    setNpFisso("")
    setNpTariffa("")
    setNpRitenuta(false)
    setNpInizio("")
    setNpFine("")
    selezionaPosto(nuovo.id)
  }

  return (
    <Card className="glass border-0">
      <CardContent className="pt-6">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSave()
          }}
          className="flex flex-col gap-4"
        >
          {/* Posto di lavoro */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="posto">Posto di lavoro</Label>
            <div className="flex gap-2">
              <Select value={postoId} onValueChange={selezionaPosto}>
                <SelectTrigger id="posto" className="flex-1">
                  <SelectValue placeholder="Scegli un posto">
                    {(value: string) =>
                      posti.find((p) => p.id === value)?.nome ?? "Scegli un posto"
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {posti.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Aggiungi posto di lavoro"
                onClick={() => setNuovoPostoOpen((v) => !v)}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </div>

          {/* Pannello nuovo posto */}
          {nuovoPostoOpen && (
            <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border bg-secondary/40 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Store className="size-4 text-primary" />
                Nuovo posto di lavoro
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="np-nome">Nome</Label>
                <Input
                  id="np-nome"
                  placeholder="es. Pizzeria da Mario"
                  value={npNome}
                  onChange={(e) => setNpNome(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="np-fisso">Fisso default (€)</Label>
                  <Input
                    id="np-fisso"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={npFisso}
                    onChange={(e) => setNpFisso(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="np-tariffa">€ / consegna</Label>
                  <Input
                    id="np-tariffa"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={npTariffa}
                    onChange={(e) => setNpTariffa(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="np-inizio">Inizio default</Label>
                  <Input
                    id="np-inizio"
                    type="time"
                    value={npInizio}
                    onChange={(e) => setNpInizio(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="np-fine">Fine default</Label>
                  <Input
                    id="np-fine"
                    type="time"
                    value={npFine}
                    onChange={(e) => setNpFine(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-md bg-card px-3 py-2">
                <Label htmlFor="np-ritenuta" className="text-sm">
                  Applica ritenuta d&apos;acconto 20%
                </Label>
                <Switch
                  id="np-ritenuta"
                  checked={npRitenuta}
                  onCheckedChange={setNpRitenuta}
                />
              </div>
              <Button type="button" onClick={salvaNuovoPosto} className="w-full">
                Crea posto
              </Button>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="data">Data</Label>
            <Input
              id="data"
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              required
            />
          </div>

          {/* Orari */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="ora-inizio" className="flex items-center gap-1.5">
                <Clock className="size-3.5" /> Inizio
              </Label>
              <Input
                id="ora-inizio"
                type="time"
                value={oraInizio}
                onChange={(e) => setOraInizio(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="ora-fine" className="flex items-center gap-1.5">
                <Clock className="size-3.5" /> Fine
              </Label>
              <Input
                id="ora-fine"
                type="time"
                value={oraFine}
                onChange={(e) => setOraFine(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="fisso">Fisso turno (€)</Label>
              <Input
                id="fisso"
                inputMode="decimal"
                placeholder="0,00"
                value={fisso}
                onChange={(e) => setFisso(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="mance">Mance (€)</Label>
              <Input
                id="mance"
                inputMode="decimal"
                placeholder="0,00"
                value={mance}
                onChange={(e) => setMance(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="consegne">N° consegne</Label>
              <Input
                id="consegne"
                inputMode="numeric"
                placeholder="0"
                value={consegne}
                onChange={(e) => setConsegne(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="tariffa">€ / consegna</Label>
              <Input
                id="tariffa"
                inputMode="decimal"
                placeholder="2,00"
                value={tariffaConsegna}
                onChange={(e) => setTariffaConsegna(e.target.value)}
              />
            </div>
          </div>

          {/* Stato ritenuta (derivato dal posto, non modificabile) */}
          {ritenuta && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3">
              <div className="flex flex-col">
                <span className="text-sm font-medium text-foreground">
                  Ritenuta d&apos;acconto 20%
                </span>
                <span className="text-xs text-muted-foreground">
                  Obbligatoria per {postoSel?.nome} · su fisso + consegne
                </span>
              </div>
              <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive">
                Applicata
              </span>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="note">Note (facoltativo)</Label>
            <Input
              id="note"
              placeholder="es. pioggia, festivo..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {/* Anteprima */}
          <div className="flex flex-col gap-2 rounded-lg bg-secondary px-4 py-3">
            <div className="flex items-center justify-between text-xs text-secondary-foreground">
              <span>Lordo (fisso + consegne)</span>
              <span className="font-medium">
                {formatEuro(lordoTurno(turnoAnteprima))}
              </span>
            </div>
            {ritenuta && (
              <div className="flex items-center justify-between text-xs text-destructive">
                <span>Ritenuta {Math.round(ALIQUOTA_RITENUTA * 100)}%</span>
                <span className="font-medium">
                  − {formatEuro(ritenutaTurno(turnoAnteprima))}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between text-xs text-secondary-foreground">
              <span>Mance (contanti)</span>
              <span className="font-medium">
                {formatEuro(turnoAnteprima.mance)}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between border-t border-border pt-2">
              <span className="text-sm font-semibold text-secondary-foreground">
                Totale incassato
              </span>
              <span className="text-xl font-bold text-primary">
                {formatEuro(totaleTurno(turnoAnteprima))}
              </span>
            </div>
            {ritenuta && (
              <p className="text-[11px] text-muted-foreground">
                Netto da bonifico: {formatEuro(nettoTurno(turnoAnteprima))} (le
                mance sono contanti a parte)
              </p>
            )}
          </div>

          <Button type="submit" className="w-full gap-2">
            <Plus className="size-4" />
            Salva turno
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
