# I miei turni

Tengo traccia dei turni da rider — incassi, consegne, mance e bonifici AppetEat. Gira sul mio server di casa, accessibile dall'iPhone via Cloudflare Tunnel.

---

## Screenshot

| Dashboard | Storico turni | Analitica |
|-----------|---------------|-----------|
| ![Dashboard](public/screenshots/storico.png) | ![Storico turni](public/screenshots/storico-turni.png) | ![Analitica](public/screenshots/analitica.png) |

| Nuovo turno | Nuovo posto | Bonifici |
|-------------|-------------|----------|
| ![Nuovo turno](public/screenshots/nuovo-turno.png) | ![Nuovo posto](public/screenshots/nuovo-turno-posto.png) | ![Bonifici](public/screenshots/bonifico.png) |

| Dropdown tema | Tema chiaro |
|---------------|-------------|
| ![Dropdown tema](public/screenshots/dropdown-tema.png) | ![Tema chiaro](public/screenshots/storico-light.png) |

---

## Cosa fa

- **Dashboard** — incassato netto o lordo, n° turni, consegne, mance e ritenuta del periodo selezionato
- **Storico** — lista turni filtrata per mese, con importo netto o lordo su ogni card
- **Nuovo turno** — posto di lavoro, data, orari, fisso, consegne, tariffa, mance; calcola il totale mentre compili
- **Bonifici** — per i posti con ritenuta (AppetEat): calcola lordo → −20% ritenuta → netto → wallet già incassato → bonifico previsto, mese per mese
- **Analitica** — media per giorno della settimana; filtri per posto/giorno/orario; scegli quali componenti includere (fisso, consegne, mance) e netto o lordo

---

## Stack

- Next.js 15 App Router, React 19, TypeScript
- Tailwind CSS v4, shadcn/ui
- Better Auth (email + password)
- Drizzle ORM + PostgreSQL 16 (Docker)

---

## Setup

### Requisiti

- Node.js 20+, pnpm, Docker

### Installazione

```bash
git clone https://github.com/lucadevivo/pizza-delivery-app.git
cd pizza-delivery-app
pnpm install
```

```bash
cp .env.example .env.local
# compila .env.local con i tuoi valori
```

### Database

```bash
docker run -d \
  --name turni-pg \
  -e POSTGRES_DB=turni_db \
  -e POSTGRES_USER=turni_user \
  -e POSTGRES_PASSWORD=turni_pass \
  -p 5433:5432 \
  postgres:16-alpine

pnpm drizzle-kit push
```

### Avvio

```bash
pnpm dev        # sviluppo
pnpm build && pnpm start   # produzione
```

Al primo avvio vai su `/sign-up` per creare l'account admin. Dopo di che la registrazione è disabilitata.

---

## Deploy

Con PM2:

```bash
pm2 start "pnpm start" --name turni && pm2 save
```

Con Cloudflare Tunnel per accedere da fuori casa:

```bash
cloudflared tunnel --url http://localhost:3000
```

Imposta `BETTER_AUTH_URL` al dominio fisso del tunnel in `.env.local`.

---

## Note

- Registrazione pubblica bloccata via middleware — solo l'admin può creare account dall'area admin
- Header HTTP di sicurezza inclusi nel config di Next.js
- `.env.local` non viene mai committato
