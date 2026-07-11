---
type: API Endpoint
title: POST /api/csv/process
description: Accepts raw CSV content and returns structured CRM records extracted via AI. Supports fast (sync) and batch modes.
tags: [api, csv, ai, crm]
timestamp: 2026-07-11T00:00:00Z
---

# POST /api/csv/process

## Description

Accepts a raw CSV string in a JSON body, parses it, sends rows to OpenAI for field extraction, and returns structured CRM records. Supports two processing modes via SSE streaming.

## Request

```json
{
  "csv": "name,email,phone\nJohn,john@test.com,1234567890",
  "filename": "leads.csv",
  "mode": "fast"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `csv` | string | yes | Raw CSV content (max 10MB) |
| `filename` | string | no | Original filename for logging |
| `mode` | string | no | `"fast"` (default) or `"batch"` |

## Processing Modes

### Fast (default)

Uses OpenAI `chat.completions` for real-time synchronous extraction. Rows are batched in groups of 5, up to 3 concurrent AI calls. Progress is streamed via SSE.

### Batch

Uses OpenAI Batch API (`/v1/responses`) for 50% cheaper asynchronous processing. Returns a `batchId` that the client polls via `GET /api/csv/batch/:batchId`.

## Response

### Fast mode (SSE stream)

```
event: progress
data: {"status":"batch 1/3","completedRequests":5,"totalRequests":15,"phase":"processing","mode":"fast"}

event: complete
data: {"success":true,"data":{"processed":[...],"skipped":[...],"summary":{...}}}
```

### Batch mode (SSE stream)

```
event: complete
data: {"success":true,"data":null,"batchId":"batch_abc123"}
```

### Error

```
event: error
data: {"success":false,"error":"CSV content exceeds maximum size of 10MB"}
```

## Errors

| Status | Meaning |
|--------|---------|
| 400 | Invalid JSON, missing csv field, or CSV parse error |
| 413 | CSV exceeds 10MB limit |
| 500 | Internal server error during processing |

## Processing Flow

1. Parse JSON body, extract CSV string
2. Parse CSV into structured rows (RFC 4180 compliant)
3. Validate each row (must have email or mobile)
4. Split valid rows into batches of 5
5. **Fast mode:** Process up to 3 batches concurrently via OpenAI chat completions
6. **Batch mode:** Build JSONL, upload to OpenAI, create batch job, return batchId
7. Validate AI output against allowed enums and formats
8. Return processed records + skipped rows + summary

## Related

- [CRM Record](./crm-record.md) - Output schema
- [Batch Processor](../services/batch-processor.md) - Orchestration
- [AI Extractor](../services/ai-extractor.md) - AI integration
- [GET /api/csv/batch/:batchId](#get-apicsvbatchbatchid) - Batch status polling
