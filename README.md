# EcoBuzz — AI Investment Intelligence for Kenya

Next.js application providing AI-powered financial analysis tools for NSE investors.

---

## Module Status

| Module | Route | AI Engine | Auth Required | Backend |
|---|---|---|---|---|
| Home | `/` | — | No | — |
| Sentiment Analysis | `/sentiment` | FinBERT (Python) | Yes | Python/Colab (pending) |
| CBK Bond Analyzer | `/bonds` → Analyzer | Gemini 1.5 Pro | Yes | ✅ Built-in |
| Bond Calculator | `/bonds` → Calculator | Client math | Yes | ✅ Built-in |
| FinBot Chat | `/chat` | Gemini 1.5 Flash | Yes | ✅ Built-in |
| Stock Predictor | `/stocks` | LSTM (Python) | Yes | Python/Railway (pending) |
| Admin Dashboard | `/admin` | — | Admin only | — |

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Browser (Next.js)                 │
│  / · /sentiment · /bonds · /chat · /stocks · /admin │
└──────────────┬──────────────────────────────────────┘
               │ HTTPS
┌──────────────▼──────────────────────────────────────┐
│             Next.js App (Vercel)                     │
│                                                      │
│  middleware.ts ──► Clerk auth + role checks          │
│                                                      │
│  /api/chat          ──► Gemini 1.5 Flash (streaming) │
│  /api/bonds/analyze ──► Gemini 1.5 Pro               │
│  /api/chat/history  ──► Supabase CRUD                │
│  /api/admin/stats   ──► Supabase (admin only)        │
│                                                      │
│  /api/sentiment     ──► Python API (pending)         │
│  /api/stocks        ──► Python API (pending)         │
└──────┬──────────────────────────────────────────────┘
       │
  ┌────▼──────┐    ┌───────────────┐    ┌────────────┐
  │  Supabase │    │  Upstash Redis│    │ Groq AI    │
  │ (Postgres)│    │ (rate limits) │    │  (Llama)   │
  │  chat,    │    │  20/min chat  │    │            │
  │  bonds,   │    │  10/min bonds │    │            │
  │  users    │    └───────────────┘    └────────────┘
  └───────────┘
       │ (future)
  ┌────▼──────────────┐
  │  Python API       │
  │  (Railway/Render) │
  │  FinBERT (BERT)   │
  │  LSTM (stocks)    │
  └───────────────────┘
```

---

## Setup Guide

### 1. Install dependencies

```bash
npm install
```

### 2. Create environment file

```bash
cp .env.local.example .env.local
```

Fill in all values (see below for where to get each key).

### 3. Set up Clerk (Authentication)

1. Create account at [clerk.com](https://clerk.com) → Create application
2. Copy **Publishable Key** and **Secret Key** into `.env.local`
3. In Clerk Dashboard → Sessions → set JWT Template if needed

**To make a user an admin:**
- Clerk Dashboard → Users → select user → Metadata
- Add to Public Metadata: `{ "role": "admin" }`

### 4. Set up Supabase (Database)

1. Create project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** → **New Query**
3. Paste and run the contents of `supabase/schema.sql`
4. Copy URL, anon key, and service role key into `.env.local`

### 5. Set up Gemini (AI)

1. Go to [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Create an API key — **one key covers both FinBot and Bond Analyzer**
3. Add to `.env.local` as `GOOGLE_GENERATIVE_AI_API_KEY`

### 6. Set up Upstash Redis (Rate Limiting)

1. Create account at [console.upstash.com](https://console.upstash.com)
2. Create a Redis database → REST API tab
3. Copy URL and token into `.env.local`
4. If you skip this step, rate limiting is gracefully disabled

### 7. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## API Reference

### Internal API Routes (Next.js)

| Route | Method | Auth | Description |
|---|---|---|---|
| `/api/chat` | POST | User | Stream FinBot response from Gemini. Body: `{ message, sessionId? }` |
| `/api/chat/history` | GET | User | List sessions or get messages. Query: `?id=UUID` |
| `/api/chat/history` | DELETE | User | Delete a session. Query: `?id=UUID` |
| `/api/bonds/analyze` | POST | User | Analyze PDF. Form: `file` (PDF ≤ 10MB) |
| `/api/admin/stats` | GET | Admin | Platform statistics |

### Python ML Routes (future — connect when ready)

| Route | Description |
|---|---|
| `/api/sentiment` | Proxies to Python FinBERT service |
| `/api/stocks` | Proxies to Python LSTM service |

---

## Security Measures

| Layer | Measure |
|---|---|
| **Authentication** | Clerk JWT on all protected routes |
| **Authorisation** | Middleware role checks (user/admin) |
| **Rate Limiting** | Upstash Redis — 20 msg/min (chat), 10/min (bonds) |
| **Input Validation** | Zod schemas on every API route |
| **Prompt Injection** | Detection regex with server-side logging |
| **Database** | Supabase RLS — users read/write only their own rows |
| **File Upload** | Type check (PDF only), 10MB cap |
| **HTTP Headers** | X-Frame-Options, CSP, nosniff, referrer policy |
| **Secrets** | All API keys server-side only, never in client bundle |

---

## Database Schema

Four tables in Supabase (Postgres):

- **`user_profiles`** — user metadata synced from Clerk (`id`, `email`, `role`)
- **`chat_sessions`** — one row per conversation (`id`, `user_id`, `title`)
- **`chat_messages`** — every message (`session_id`, `user_id`, `role`, `content`)
- **`bond_analyses`** — PDF analysis history (`user_id`, `doc_type`, `summary`, `positives`, `negatives`)

Row Level Security ensures users only access their own rows. Admins use the `service_role` key which bypasses RLS.

---

## Rate Limiting Explained

Rate limiting controls how many API requests a user can make in a time window.

**Why it matters:** Without it, one user could send 1,000 messages to Gemini in a minute, exhausting your free quota and generating unexpected costs.

**How it works:**
- Each request is identified by the user's Clerk `userId`
- Upstash Redis tracks the count using a sliding window algorithm
- If the count exceeds the limit, the API returns HTTP 429 with a `Retry-After` header
- The frontend shows a friendly "please wait" message

**Current limits:**
- Chat: 20 messages per minute per user
- Bond analysis: 10 analyses per minute per user

---

## Deployment (Vercel)

1. Push to GitHub
2. Import project at [vercel.com](https://vercel.com)
3. Add all `.env.local` variables as Environment Variables in Vercel dashboard
4. Deploy — Vercel auto-detects Next.js

**Python models (when ready):**
- Deploy to [Railway](https://railway.app) (recommended) or Render
- Set `PYTHON_API_URL` in Vercel environment variables
- Railway provides a persistent server unlike Colab

---

## Project Structure

```
ecobuzz/
├── app/
│   ├── layout.tsx                    # ClerkProvider wrapper
│   ├── globals.css                   # Design tokens + shared styles
│   ├── page.tsx                      # Home / landing
│   ├── sentiment/page.tsx            # Sentiment dashboard (Python pending)
│   ├── bonds/page.tsx                # Bond Analyzer + Calculator
│   ├── chat/page.tsx                 # FinBot chat (Gemini)
│   ├── stocks/page.tsx               # Stock predictor (Python pending)
│   ├── admin/page.tsx                # Admin dashboard
│   ├── sign-in/[[...sign-in]]/       # Clerk sign-in
│   ├── sign-up/[[...sign-up]]/       # Clerk sign-up
│   └── api/
│       ├── chat/route.ts             # FinBot API (Gemini streaming)
│       ├── chat/history/route.ts     # Chat history CRUD
│       ├── bonds/analyze/route.ts    # Bond PDF analyzer (Gemini)
│       └── admin/stats/route.ts      # Admin statistics
├── components/
│   ├── Navbar.tsx                    # Nav with Clerk auth buttons
│   ├── Footer.tsx
│   ├── StatusPill.tsx
│   └── BondCalculator.tsx            # Standard + Re-Opening calculators
├── lib/
│   ├── api.ts                        # Python ML API client
│   ├── supabase.ts                   # Supabase client instances
│   ├── database.types.ts             # TypeScript DB schema types
│   ├── ratelimit.ts                  # Upstash rate limiters
│   └── validation.ts                 # Zod schemas + sanitization
├── supabase/
│   └── schema.sql                    # Run once in Supabase SQL editor
├── middleware.ts                     # Auth + role-based route protection
└── next.config.js                    # Security headers, pdf-parse config
```

---

*© 2025 EcoBuzz · Educational purposes only · Not financial advice*
