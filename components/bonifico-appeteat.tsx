"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  lordoTurno,
  ritenutaTurno,
  nettoTurno,
  formatEuro,
  formatMese,
  meseDi,
  chiaveWallet,
  type Posto,
  type Turno,
} from "@/lib/turni"
import { Banknote, Landmark, Wallet, ShieldMinus, Check } from "lucide-react"

type Props = {
  turni: Turno[]
  posti: Posto[]
  wallet: Record<string, number>
  onSetWallet: (chiave: string, valore: number) => void
}

const num = (v: string) => {
  const n = Number.parseFloat(v.replace(",", "."))
  return Number.isFinite(n) ? n : 0
}

export function BonificoAppetEat({ turni, posti, wallet, onSetWallet }: Props) {
  // posti con ritenuta = quelli che pagano a bonifico
  const postiBonifico = useMemo(() => posti.filter((p) => p.ritenuta), [posti])

  // raggruppo i turni con ritenuta per posto + mese (tutti i mesi precedenti)
  const gruppi = useMemo(() => {
    const map = new Map<
      string,
      { postoId: string; postoNome: string; mese: string; turni: Turno[] }
    >()
    for (const t of turni) {
      if (!t.ritenuta) continue
      const mese = meseDi(t.data)
      const key = `${t.postoId}|${mese}`
      if (!map.has(key)) {
        map.set(key, { postoId: t.postoId, postoNome: t.postoNome, mese, turni: [] })
      }
      map.get(key)!.turni.push(t)
    }
    return Array.from(map.values()).sort((a, b) => b.mese.localeCompare(a.mese))
  }, [turni])


  if (postiBonifico.length === 0 || gruppi.length === 0) {
    return (
      <Card className="glass border-0">
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-secondary">
            <Landmark className="size-6 text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">
            Nessun turno con ritenuta registrato. I bonifici (es. AppetEat)
            appariranno qui, raggruppati per mese.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {gruppi.map((g) => {
        const key = chiaveWallet(g.postoId, g.mese)
        const lordo = g.turni.reduce((s, t) => s + lordoTurno(t), 0)
        const ritenuta = g.turni.reduce((s, t) => s + ritenutaTurno(t), 0)
        const netto = g.turni.reduce((s, t) => s + nettoTurno(t), 0)
        const walletVal = wallet[key] ?? 0
        const bonifico = netto - walletVal

        return (
          <Card key={key} className="glass border-0">
            <CardHeader className="gap-1">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base capitalize">
                  {formatMese(g.mese)}
                </CardTitle>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                  {g.postoNome}
                </span>
              </div>
              <span className="text-xs text-muted-foreground">
                {g.turni.length} turni · {g.turni.reduce((s, t) => s + t.consegne, 0)}{" "}
                consegne
              </span>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Riga
                icon={Banknote}
                label="Lordo (fisso + consegne)"
                value={formatEuro(lordo)}
              />
              <Riga
                icon={ShieldMinus}
                label="Ritenuta d'acconto 20%"
                value={`− ${formatEuro(ritenuta)}`}
                tone="destructive"
              />
              <Riga
                icon={Landmark}
                label="Netto dopo ritenuta"
                value={formatEuro(netto)}
              />

              <WalletMese
                mese={g.mese}
                valore={walletVal}
                onSalva={(v) => onSetWallet(key, v)}
              />

              <div className="flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-primary-foreground shadow-lg shadow-primary/30">
                <span className="text-sm font-semibold">Bonifico previsto</span>
                <span className="text-xl font-bold">{formatEuro(bonifico)}</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Bonifico = netto dopo ritenuta − wallet già incassato. Le mance
                sono contanti a parte. La ritenuta di {formatEuro(ritenuta)} ti
                verrà restituita con la dichiarazione dei redditi.
              </p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

function WalletMese({
  mese,
  valore,
  onSalva,
}: {
  mese: string
  valore: number
  onSalva: (v: number) => void
}) {
  const [val, setVal] = useState(valore ? String(valore) : "")
  const [salvato, setSalvato] = useState(false)

  // se cambia il valore esterno (es. ricarico), aggiorno l'input
  const [ultimoEsterno, setUltimoEsterno] = useState(valore)
  if (valore !== ultimoEsterno) {
    setUltimoEsterno(valore)
    setVal(valore ? String(valore) : "")
  }

  const corrente = num(val)
  const modificato = corrente !== valore

  const handleSalva = () => {
    onSalva(corrente)
    setSalvato(true)
    setTimeout(() => setSalvato(false), 1500)
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-secondary/50 p-3">
      <Label
        htmlFor={`wallet-${mese}`}
        className="flex items-center gap-1.5 text-xs font-medium text-foreground"
      >
        <Wallet className="size-3.5" />
        Wallet già incassato (contanti durante le consegne)
      </Label>
      <div className="flex gap-2">
        <Input
          id={`wallet-${mese}`}
          inputMode="decimal"
          placeholder="0,00"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="bg-card"
        />
        <Button
          type="button"
          onClick={handleSalva}
          disabled={!modificato && !salvato}
          className="gap-1.5"
        >
          {salvato ? <Check className="size-4" /> : null}
          {salvato ? "Salvato" : "Salva"}
        </Button>
      </div>
    </div>
  )
}

function Riga({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  tone?: "destructive"
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4" />
        {label}
      </span>
      <span
        className={
          tone === "destructive"
            ? "font-medium text-destructive"
            : "font-medium text-foreground"
        }
      >
        {value}
      </span>
    </div>
  )
}
