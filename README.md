# I miei turni 🛵

Webapp mobile-first per tracciare i turni di lavoro da rider — incassi, consegne, mance e bonifici. Pensata per uso personale, gira su server locale dietro Cloudflare Tunnel ed è ottimizzata per iPhone.

---

## Screenshot

| Dashboard | Turni | Nuovo turno |
|-----------|-------|-------------|
| ![Dashboard](public/screenshots/storico.png) | ![Storico turni](public/screenshots/storico-turni.png) | ![Nuovo turno](public/screenshots/nuovo-turno.png) |

| Bonifici | Analitica |
|----------|-----------|
| ![Bonifici](public/screenshots/bonifico.png) | ![Analitica](public/screenshots/analitica.png) |

---

## Funzionalità

- **Storico turni** — lista filtrata per mese, con toggle netto / lordo
- **Riepilogo** — incassato totale, consegne, mance e ritenuta del periodo selezionato
- **Nuovo turno** — form con posto di lavoro, data, orari, fisso, consegne, tariffa e mance; anteprima importo in tempo reale
- **Bonifici (AppetEat)** — calcolo automatico del bonifico previsto per ogni mese: lordo → ritenuta 20% → netto → wallet già incassato
- **Analitica** — media giornaliera per giorno della settimana; filtri per posto, giorno e orario; componenti selezionabili (fisso / consegne / mance); toggle netto/lordo per posti con ritenuta
- **Multi-posto** — supporto a più datori di lavoro con tariffe e ritenuta indipendenti
- **Admin panel** — creazione account da interfaccia (registrazione pubblica bloccata)
- **Dark mode** — tema scuro di default, toggle chiaro/scuro

---

## Stack

| Layer | Tecnologia |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| UI | React 19, Tailwind CSS v4, shadcn/ui |
| Auth | Better Auth |
| ORM | Drizzle ORM |
| Database | PostgreSQL 16 (Docker) |
| Deploy | Server personale + Cloudflare Tunnel |

---

## Setup

### Requisiti

- Node.js 20+
- pnpm
- Docker (per PostgreSQL)

### 1. Clona e installa

```bash
git clone https://github.com/lucadevivo/pizza-delivery-app.git
cd pizza-delivery-app
pnpm install
```

### 2. Configura l'ambiente

```bash
cp .env.example .env.local
```

Modifica `.env.local`:

```env
DATABASE_URL=postgresql://turni_user:turni_pass@localhost:5433/turni_db
BETTER_AUTH_URL=http://localhost:3000          # o il tuo dominio pubblico
BETTER_AUTH_SECRET=<stringa casuale lunga>     # openssl rand -hex 32
ADMIN_EMAIL=tua@email.com
SIGNUP_SECRET=<stringa casuale lunga>          # openssl rand -hex 32
```

### 3. Avvia il database

```bash
docker run -d \
  --name turni-pg \
  -e POSTGRES_DB=turni_db \
  -e POSTGRES_USER=turni_user \
  -e POSTGRES_PASSWORD=turni_pass \
  -p 5433:5432 \
  postgres:16-alpine
```

### 4. Migrazioni

```bash
pnpm drizzle-kit push
```

### 5. Avvia in sviluppo

```bash
pnpm dev
```

Apri [http://localhost:3000](http://localhost:3000) e registra l'account admin al primo accesso.

---

## Deploy su server personale

### Build di produzione

```bash
pnpm build
pnpm start
```

### Con PM2

```bash
pm2 start "pnpm start" --name turni
pm2 save
```

### Cloudflare Tunnel (accesso da iPhone)

```bash
cloudflared tunnel --url http://localhost:3000
```

Imposta `BETTER_AUTH_URL` al tuo dominio tunnel fisso nel `.env.local`.

---

## Sicurezza

- Registrazione pubblica disabilitata — solo l'admin può creare account
- Endpoint `/api/auth/sign-up/email` protetto da secret header (`x-signup-secret`)
- Header HTTP di sicurezza: `X-Frame-Options`, `X-Content-Type-Options`, `X-XSS-Protection`, `Referrer-Policy`
- `.env.local` escluso da git

---

## Struttura

```
app/
  page.tsx              # Home (redirect a /sign-in o app)
  sign-in/              # Login
  sign-up/              # Redirect a sign-in (disabilitata)
  admin/                # Panel admin (solo ADMIN_EMAIL)
  actions/              # Server actions (turni, posti, wallet, admin)
  api/auth/             # Better Auth handler

components/
  app-shell.tsx         # Layout principale, state globale
  riepilogo.tsx         # Dashboard con riepilogo del periodo
  storico-turni.tsx     # Lista turni filtrata
  form-turno.tsx        # Form aggiunta turno
  bonifico-appeteat.tsx # Calcolo bonifici con ritenuta
  analitica.tsx         # Grafici e medie per giorno
  ui/
    custom-select.tsx   # Select mobile-friendly (position:fixed)

lib/
  auth.ts               # Config Better Auth
  db/                   # Drizzle ORM + schema
  turni.ts              # Logica calcoli (netto/lordo/ritenuta)
```

---

## Licenza

Progetto personale — nessuna licenza.
