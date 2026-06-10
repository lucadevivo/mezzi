export type Posto = {
  id: string
  nome: string
  fissoDefault: number
  tariffaDefault: number // euro per consegna
  ritenuta: boolean // applica ritenuta d'acconto 20%
  oraInizioDefault?: string // formato HH:MM
  oraFineDefault?: string
  predefinito?: boolean // posti di sistema non eliminabili
  colore?: string // token css per badge
}

export type Turno = {
  id: string
  data: string // formato YYYY-MM-DD
  postoId: string
  postoNome: string // snapshot del nome al momento del salvataggio
  fisso: number // paga fissa del turno
  consegne: number // numero di consegne
  tariffaConsegna: number // euro per consegna
  mance: number // totale mance
  oraInizio?: string // HH:MM
  oraFine?: string // HH:MM
  ritenuta: boolean // se applicare il 20% su fisso + consegne
  note?: string
}

export const ALIQUOTA_RITENUTA = 0.2

// ---- Posti di lavoro predefiniti ----

export const POSTI_DEFAULT: Posto[] = [
  {
    id: "desy-pizza",
    nome: "Desy Pizza",
    fissoDefault: 25,
    tariffaDefault: 1,
    ritenuta: false,
    oraInizioDefault: "18:30",
    oraFineDefault: "21:30",
    predefinito: true,
    colore: "var(--chart-1)",
  },
  {
    id: "appeteat",
    nome: "AppetEat",
    fissoDefault: 25,
    tariffaDefault: 2,
    ritenuta: true,
    oraInizioDefault: "18:30",
    oraFineDefault: "22:30",
    predefinito: true,
    colore: "var(--chart-2)",
  },
]

// Wallet per posto + mese: ogni mese ha il suo valore, salvato e modificabile
// anche per i mesi passati. (chiave: postoId|YYYY-MM)
export function chiaveWallet(postoId: string, mese: string) {
  return `${postoId}|${mese}`
}

// Giorno della settimana (0 = domenica ... 6 = sabato)
export function giornoSettimana(iso: string): number {
  return new Date(iso + "T00:00:00").getDay()
}

export const NOMI_GIORNI = [
  "Domenica",
  "Lunedì",
  "Martedì",
  "Mercoledì",
  "Giovedì",
  "Venerdì",
  "Sabato",
]

// Fascia oraria di inizio turno (es. "Pranzo", "Pomeriggio", "Sera")
export function fasciaOraria(oraInizio?: string): string {
  if (!oraInizio) return "Sconosciuta"
  const h = Number.parseInt(oraInizio.slice(0, 2), 10)
  if (h < 12) return "Mattina"
  if (h < 15) return "Pranzo"
  if (h < 18) return "Pomeriggio"
  return "Sera"
}

// ---- Calcoli ----

// Lordo del turno = fisso + consegne (le mance sono sempre contanti a parte)
export function lordoTurno(t: Turno): number {
  return t.fisso + t.consegne * t.tariffaConsegna
}

// Ritenuta del turno (20% su fisso + consegne), solo se attiva
export function ritenutaTurno(t: Turno): number {
  return t.ritenuta ? lordoTurno(t) * ALIQUOTA_RITENUTA : 0
}

// Netto del turno dopo ritenuta (escluse le mance)
export function nettoTurno(t: Turno): number {
  return lordoTurno(t) - ritenutaTurno(t)
}

// Totale incassato dal turno (netto + mance in contanti)
export function totaleTurno(t: Turno): number {
  return nettoTurno(t) + t.mance
}

// ---- Formattazione ----

export function formatEuro(n: number): string {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
  }).format(n)
}

export function formatData(iso: string): string {
  const d = new Date(iso + "T00:00:00")
  return new Intl.DateTimeFormat("it-IT", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(d)
}

export function meseDi(iso: string): string {
  return iso.slice(0, 7) // YYYY-MM
}

export function formatMese(meseISO: string): string {
  const d = new Date(meseISO + "-01T00:00:00")
  return new Intl.DateTimeFormat("it-IT", {
    month: "long",
    year: "numeric",
  }).format(d)
}
