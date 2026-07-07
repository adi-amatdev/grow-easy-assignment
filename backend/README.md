# GrowEasy CSV Processing Backend

AI-powered CSV-to-CRM field extraction service built with [Hono](https://hono.dev/) on [Cloudflare Workers](https://workers.cloudflare.com/) using [Workers AI](https://developers.cloudflare.com/workers-ai/).

## Stack

- **Runtime:** Cloudflare Workers
- **Framework:** Hono v4
- **AI:** Workers AI (`@cf/meta/llama-3.2-3b-instruct`)
- **Language:** TypeScript (strict)

## Setup

```bash
# Install dependencies
pnpm install

# Generate Cloudflare bindings types
pnpm run cf-typegen

# Start dev server
pnpm run dev

# Deploy
pnpm run deploy
```

Requires a [Cloudflare account with Workers AI enabled](https://developers.cloudflare.com/workers-ai/get-started/).

## API

### POST `/api/csv/process`

Accepts CSV content as JSON and returns extracted CRM records.

**Request:**

```json
{
  "csv": "name,email,phone\nJohn,john@test.com,1234567890",
  "filename": "leads.csv"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `csv` | string | yes | Raw CSV content (max 10MB) |
| `filename` | string | no | Original filename (for logging) |

**Response (200):**

```json
{
  "success": true,
  "data": {
    "processed": [
      {
        "created_at": "2026-05-13 15:34:00",
        "name": "Neha Joshi",
        "email": "neha.joshi@example.com",
        "country_code": "+91",
        "mobile_without_country_code": "9876543219",
        "company": "BlueSky Corp",
        "city": "Pune",
        "state": "Maharashtra",
        "country": "India",
        "lead_owner": "test@gmail.com",
        "crm_status": "DID_NOT_CONNECT",
        "crm_note": "Number busy, scheduled for automated retry",
        "data_source": "",
        "possession_time": "",
        "description": ""
      }
    ],
    "skipped": [
      { "row": 5, "reason": "No email or mobile number found" }
    ],
    "summary": {
      "total": 50,
      "processed": 48,
      "skipped": 2,
      "errors": 0,
      "processing_time_ms": 3200
    }
  }
}
```

**Error Responses:**

| Status | Meaning |
|--------|---------|
| 400 | Missing/invalid CSV, empty data, or validation error |
| 413 | CSV exceeds 10MB limit |
| 500 | Internal server error |

### GET `/health`

Health check endpoint.

```json
{ "status": "ok", "timestamp": "2026-07-07T..." }
```

## Architecture

```
src/
├── index.ts                 # Entry point, Hono app, CORS, routes
├── routes/
│   └── csv.route.ts         # POST /api/csv/process
├── controller/
│   └── csv.controller.ts    # Request parsing, validation, response formatting
├── services/
│   ├── csv.parser.ts        # CSV string -> structured rows (RFC 4180 compliant)
│   ├── ai.extractor.ts      # Workers AI call with exponential backoff
│   └── batch.processor.ts   # Batch splitting + concurrent processing
├── validators/
│   ├── record.validator.ts  # Row-level: email/mobile presence check
│   └── output.validator.ts  # AI output: enum values, date format, email format
├── interfaces/
│   └── crm.types.ts         # TypeScript types, enums, interfaces
└── utils/
    ├── retry.ts             # Exponential backoff helper
    └── errors.ts            # Typed error classes
```

## Batch Processing

- Rows are validated (email/mobile required) and grouped into batches of 10
- Up to 3 batches process concurrently via Workers AI
- AI response is validated against allowed enums, date format, and email format
- Invalid records are reported in `skipped` with reasons
- AI calls use exponential backoff (1s → 2s → 4s, max 3 retries)

## CRM Fields

| Field | Description |
|-------|-------------|
| `created_at` | Lead creation date |
| `name` | Lead name |
| `email` | Primary email |
| `country_code` | Country code |
| `mobile_without_country_code` | Mobile number |
| `company` | Company name |
| `city` | City |
| `state` | State |
| `country` | Country |
| `lead_owner` | Lead owner/assignee |
| `crm_status` | Lead status (enum) |
| `crm_note` | Notes, extra contacts |
| `data_source` | Source (enum) |
| `possession_time` | Property possession time |
| `description` | Additional description |

### Allowed CRM Status Values

- `GOOD_LEAD_FOLLOW_UP`
- `DID_NOT_CONNECT`
- `BAD_LEAD`
- `SALE_DONE`

### Allowed Data Source Values

- `leads_on_demand`
- `meridian_tower`
- `eden_park`
- `varah_swamy`
- `sarjapur_plots`

## Prompt Versioning

Prompts are stored in `prompts/` as versioned directories:

```
prompts/
├── v1/
│   ├── extraction.md    # Main extraction prompt
│   └── rules.md         # CRM rules and constraints
└── loader.ts            # Prompt loader with version selection
```

To add a new prompt version:

1. Create `prompts/v2/extraction.md` and `prompts/v2/rules.md`
2. Add the version to `prompts/loader.ts`
3. Pass the version string to the extractor

Frontend can specify a prompt version via request parameter (not yet implemented).

## Development

```bash
pnpm run dev        # Start wrangler dev server
pnpm run deploy     # Deploy to Cloudflare Workers
pnpm run cf-typegen # Regenerate Cloudflare types
```
