# GrowEasy CSV Processing Backend

AI-powered CSV-to-CRM field extraction service built with [Hono](https://hono.dev/) on [Cloudflare Workers](https://workers.cloudflare.com/) using OpenAI GPT-4o-mini.

## Stack

- **Runtime:** Cloudflare Workers
- **Framework:** Hono v4
- **AI:** OpenAI GPT-4o-mini (sync chat completions + Batch API)
- **Language:** TypeScript (strict)

## Processing Modes

**Fast (default):** Uses `chat.completions` for real-time synchronous extraction. Rows are batched in groups of 5, up to 3 concurrent AI calls. Results stream back via SSE.

**Batch:** Uses OpenAI Batch API (`/v1/responses`) for 50% cheaper asynchronous processing. A `.jsonl` file is built, uploaded, and polled until complete. Better for large datasets where cost matters more than speed.

## Setup

```bash
pnpm install

# Set OpenAI API key for local dev
echo "OPENAI_API_KEY=sk-your-key-here" > .dev.vars

# Start dev server
pnpm run dev

# Run tests
pnpm test

# Deploy (set production secret first)
wrangler secret put OPENAI_API_KEY
pnpm run deploy
```

## API

### POST `/api/csv/process`

Accepts CSV content and processes it. Returns SSE stream with progress events.

**Request:**
```json
{ "csv": "name,email\nJohn,john@test.com", "filename": "leads.csv", "mode": "fast" }
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `csv` | string | yes | Raw CSV content (max 10MB) |
| `filename` | string | no | Original filename |
| `mode` | string | no | `"fast"` (default) or `"batch"` |

**SSE Response (fast mode):**
```
event: progress
data: {"status":"batch 1/3","completedRequests":5,"totalRequests":15,"phase":"processing","mode":"fast"}

event: complete
data: {"success":true,"data":{"processed":[...],"skipped":[...],"summary":{...}}}
```

**SSE Response (batch mode):**
```
event: complete
data: {"success":true,"data":null,"batchId":"batch_abc123"}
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
│   ├── ai.extractor.ts      # OpenAI: sync completions + batch API
│   └── batch.processor.ts   # Orchestration: validate, batch, process
├── validators/
│   ├── record.validator.ts  # Pre-AI: email/mobile presence
│   └── output.validator.ts  # Post-AI: enums, dates, email format
├── interfaces/
│   └── crm.types.ts         # Types, enums, interfaces
└── utils/
    ├── retry.ts             # Exponential backoff
    └── errors.ts            # Typed error classes
```

## Tests

```bash
# Run all tests
pnpm test

# Run tests in watch mode (re-runs on file changes)
pnpm run test:watch
```

**91 tests** across 5 test files:

| File | Tests | Covers |
|------|-------|--------|
| `csv.parser.test.ts` | 18 | RFC 4180 parsing, quoted fields, escaped quotes, CRLF/LF, Unicode, long fields, edge cases |
| `record.validator.test.ts` | 35 | Email detection (lead_owner exclusion), mobile detection, multiple phone/email columns, skip logic, Unicode |
| `output.validator.test.ts` | 17 | CRM status enums, data source enums, date validation, email format, Unicode preservation |
| `loader.test.ts` | 16 | Prompt loading, field mapping, enum values, Unicode/truncation/invalid-data/multi-phone instructions |
| `retry.test.ts` | 5 | Exponential backoff, retry success, max retries |
