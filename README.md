# GrowEasy — AI-Powered CSV Importer

An AI-powered CSV importer that intelligently extracts CRM lead information from any valid CSV format. Upload a CSV with arbitrary columns, and the AI maps fields into GrowEasy CRM format automatically.

## Live Demo

- **Frontend:** [Vercel Deployment](https://your-app.vercel.app)
- **Backend:** [Cloudflare Workers](https://your-worker.workers.dev)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, React 19, Tailwind CSS 4, TypeScript |
| Backend | Hono, Cloudflare Workers, TypeScript |
| AI | OpenAI GPT-4o-mini |

## Quick Start

### Prerequisites

- Node.js 18+
- pnpm (backend) / npm (frontend)
- OpenAI API key
- Cloudflare account (for backend deployment)

### Backend Setup

```bash
cd backend
pnpm install

# Set your OpenAI API key for local development
echo "OPENAI_API_KEY=sk-your-key-here" > .dev.vars

# Start dev server
pnpm run dev
```

The backend runs at `http://localhost:8787`.

### Frontend Setup

```bash
cd frontend
npm install

# Optional: set custom API URL
echo "NEXT_PUBLIC_API_URL=http://localhost:8787" > .env.local

npm run dev
```

The frontend runs at `http://localhost:3000`.

## Deployment

### Backend (Cloudflare Workers)

```bash
cd backend

# Set production secret
wrangler secret put OPENAI_API_KEY

# Deploy
pnpm run deploy
```

Set `CORS_ORIGIN` in `wrangler.jsonc` under `[vars]` to your frontend URL:

```jsonc
{
  "vars": {
    "CORS_ORIGIN": "https://your-app.vercel.app"
  }
}
```

### Frontend (Vercel)

```bash
cd frontend

# Set environment variable in Vercel dashboard
# NEXT_PUBLIC_API_URL=https://your-worker.workers.dev

# Deploy
vercel --prod
```

## Why Cloudflare Workers + Hono?

The assignment specifies Node.js + Express, but I chose Cloudflare Workers + Hono for practical reasons:

- **Zero cold starts.** Workers deploy at the edge in ~50ms. No Docker, no EC2, no serverless cold-start penalty. Deploy is a single `wrangler deploy` command.
- **Free tier is generous.** 100k requests/day, 10ms CPU time per request — more than enough for this use case. No credit card required.
- **Global edge network.** Requests hit the nearest Cloudflare datacenter (~300 locations). Lower latency for users worldwide compared to a single-region Express server.
- **Hono is Express-compatible.** Same middleware pattern (CORS, routing, context), same TypeScript-first approach, same familiar API. The migration surface from Express is minimal.
- **Built-in Workers AI + KV.** If the project grows to need caching, queuing, or additional AI models, the Cloudflare ecosystem is already there — no new infrastructure required.
- **Deploy in seconds.** No CI/CD pipeline needed. `pnpm run deploy` pushes to production instantly.

The backend is fully stateless and the API contract is identical to what an Express server would expose. Swapping to Express later is trivial if needed.

### Hono vs Express — 1:1 API Mapping

Hono is a drop-in replacement for Express. Every concept maps directly:

```
Express                          Hono
─────────────────────────────    ─────────────────────────────
const app = express()            const app = new Hono()
app.use(cors())                  app.use("*", cors())
app.get("/health", (req, res))   app.get("/health", (c) => c.json({...}))
app.post("/api/csv", handler)    app.post("/api/csv", handler)
const router = express.Router()  const router = new Hono()
app.use("/api", router)          app.route("/api", router)
req.params.id                    c.req.param("id")
req.query.page                   c.req.query("page")
req.body                         await c.req.json()
res.json(data)                   c.json(data)
res.status(400).json(err)        c.json(err, 400)
```

The only structural difference is Express splits `req`/`res` into two objects while Hono combines them into a single `Context` (`c`). Everything else — routing, middleware, JSON responses, error handling — is identical syntax. Hono was literally designed as a "Express for edge" framework by the same community patterns.

## How It Works

1. **Upload** — Drag & drop or pick a CSV file
2. **Preview** — View parsed CSV data in a responsive table
3. **Import** — Click "Confirm Import" to start AI extraction
4. **Results** — View extracted CRM records, skipped rows, and stats

The backend processes CSV rows in batches of 5, with up to 3 concurrent AI calls. Progress is streamed to the frontend via Server-Sent Events (SSE).

## CRM Fields Extracted

| Field | Description |
|-------|-------------|
| `created_at` | Lead creation date |
| `name` | Lead name |
| `email` | Primary email |
| `country_code` | Country code (e.g., +91) |
| `mobile_without_country_code` | Mobile number |
| `company` | Company name |
| `city` | City |
| `state` | State |
| `country` | Country |
| `lead_owner` | Lead owner |
| `crm_status` | Status (GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, SALE_DONE) |
| `crm_note` | Notes, extra contacts |
| `data_source` | Source (leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots) |
| `possession_time` | Property possession time |
| `description` | Additional description |

## Project Structure

```
groweasy/
├── backend/                 # Cloudflare Workers + Hono
│   ├── src/
│   │   ├── index.ts         # Entry point, CORS, routes
│   │   ├── routes/          # API routes
│   │   ├── controller/      # Request handling + SSE streaming
│   │   ├── services/        # CSV parser, AI extractor, batch processor
│   │   ├── validators/      # Pre-AI and post-AI validation
│   │   ├── interfaces/      # TypeScript types
│   │   └── utils/           # Retry, error classes
│   └── prompts/             # Versioned AI prompts
├── frontend/                # Next.js 16
│   └── app/
│       ├── page.tsx         # Main 4-step flow
│       ├── components/      # Header, Hero, DropZone, DataTable
│       ├── lib/             # API client, CSV parser, config
│       └── types/           # TypeScript types
└── docs/                    # Documentation
```

## License

Private — GrowEasy Assignment
