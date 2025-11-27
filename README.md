# Caffe Tracker

Web app per tenere traccia dei caffe offerti nel tuo gruppo di lavoro.

## Funzionalita

- Registrazione e autenticazione utenti
- Creazione di gruppi caffe
- Invito membri tramite email o codice invito
- Registrazione caffe offerti
- Statistiche e classifiche (top offritore, bilancio membri)
- Cancellazione registrazioni errate
- UI responsive per mobile e desktop

## Stack Tecnologico

- **Frontend**: Next.js 16, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: Vercel Postgres (Drizzle ORM)
- **Autenticazione**: NextAuth.js
- **Deploy**: Vercel

## Sviluppo Locale

1. Clona il repository
2. Installa le dipendenze:
   ```bash
   npm install
   ```

3. Copia `.env.example` in `.env.local` e configura le variabili:
   ```
   POSTGRES_URL="postgres://..."
   NEXTAUTH_SECRET="genera-un-secret-sicuro"
   NEXTAUTH_URL="http://localhost:3000"
   ```

4. Crea le tabelle del database:
   ```bash
   npm run db:push
   ```

5. Avvia il server di sviluppo:
   ```bash
   npm run dev
   ```

6. Apri http://localhost:3000

## Deploy su Vercel

1. Crea un nuovo progetto su Vercel
2. Collega il repository GitHub
3. Aggiungi le variabili d'ambiente:
   - `POSTGRES_URL` - URL del database Vercel Postgres
   - `NEXTAUTH_SECRET` - Genera con `openssl rand -base64 32`
   - `NEXTAUTH_URL` - URL del tuo dominio Vercel

4. Crea un database Vercel Postgres dal dashboard
5. Deploy automatico ad ogni push

## Comandi Utili

```bash
npm run dev        # Avvia server sviluppo
npm run build      # Build produzione
npm run db:push    # Sincronizza schema database
npm run db:studio  # Apri Drizzle Studio
```
