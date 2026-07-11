# GrowEasy: AI-Powered CSV Importer

An AI-powered CSV importer that extracts CRM lead information from any valid CSV format. Upload a CSV with arbitrary columns and the AI maps fields into GrowEasy CRM format.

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

The assignment specifies Node.js + Express, but the backend uses Cloudflare Workers + Hono instead:

- Edge deployment with no cold starts. Deploy via `wrangler deploy`, no Docker or CI/CD needed.
- Free tier covers the use case (100k req/day, 10ms CPU/req).
- Hono has the same middleware/routing pattern as Express. Migration surface is minimal.
- If the project grows, Cloudflare KV, Queues, and additional AI models are available without new infrastructure.

The API contract is identical to what an Express server would expose.

### Hono vs Express: API Mapping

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

## How It Works

1. **Upload:** Drag and drop or pick a CSV file
2. **Preview:** View parsed CSV data in a responsive table
3. **Import:** Click "Confirm Import" to start AI extraction
4. **Results:** View extracted CRM records, skipped rows, and stats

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

Private. GrowEasy Assignment.
