# GrowEasy CSV Processing Backend

AI-powered CSV-to-CRM field extraction service built with [Hono](https://hono.dev/) on [Cloudflare Workers](https://workers.cloudflare.com/) using the [OpenAI Batch API](https://platform.openai.com/docs/guides/batch) with `/v1/responses`.

## Stack

- **Runtime:** Cloudflare Workers
- **Framework:** Hono v4
- **AI:** OpenAI Batch API — GPT-4o-mini via `/v1/responses`
- **Language:** TypeScript (strict)

## How It Works

The backend uses OpenAI's **Batch API** for cost-efficient (50% cheaper) asynchronous processing:

1. CSV rows are validated (email/mobile required)
2. A `.jsonl` file is built with one `/v1/responses` request per valid row
3. The file is uploaded to OpenAI Files API
4. A batch job is created
5. The batch is polled until complete
6. Results are downloaded, parsed, validated, and returned

## Setup

```bash
pnpm install

# Set OpenAI API key for local dev
echo "OPENAI_API_KEY=sk-your-key-here" > .dev.vars

# Start dev server
pnpm run dev

# Deploy (set production secret first)
wrangler secret put OPENAI_API_KEY
pnpm run deploy
```

## API

### POST `/api/csv/process`

Creates a batch job. Returns SSE stream with progress events.

**Request:**
```json
{ "csv": "name,email\nJohn,john@test.com", "filename": "leads.csv" }
```

**SSE Response:**
```
event: progress
data: {"status":"uploading","completedRequests":0,"totalRequests":50,"phase":"uploading"}

event: progress
data: {"status":"in_progress","completedRequests":25,"totalRequests":50,"phase":"processing"}

event: complete
data: {"success":true,"data":{"processed":[...],"skipped":[...],"summary":{...}}}
```

### GET `/api/csv/batch/:batchId`

Poll batch status. Returns progress and results when complete.

**Response:**
```json
{
  "success": true,
  "status": "in_progress",
  "progress": { "completed": 25, "total": 50, "failed": 0 }
}
```

### GET `/health`

```json
{ "status": "ok", "timestamp": "..." }
```

## Architecture

```
src/
├── index.ts                 # Entry point, CORS, routes
├── routes/
│   └── csv.route.ts         # POST /process, GET /batch/:id
├── controller/
│   └── csv.controller.ts    # SSE streaming + batch status polling
├── services/
│   ├── csv.parser.ts        # RFC 4180 CSV parser
│   ├── ai.extractor.ts      # Batch API: create JSONL, upload, poll, download
│   └── batch.processor.ts   # Orchestration: validate → batch → poll → results
├── validators/
│   ├── record.validator.ts  # Pre-AI: email/mobile presence
│   └── output.validator.ts  # Post-AI: enums, dates, email format
├── interfaces/
│   └── crm.types.ts         # Types, enums, interfaces
└── utils/
    ├── retry.ts             # Exponential backoff
    └── errors.ts            # Typed error classes
```
