---
type: API Endpoint
title: POST /api/csv/process
description: Accepts raw CSV content and returns structured CRM records extracted via AI.
tags: [api, csv, ai, crm]
timestamp: 2026-07-07T00:00:00Z
---

# POST /api/csv/process

## Description

Accepts a raw CSV string in a JSON body, parses it, sends rows in batches to Workers AI for field extraction, and returns structured CRM records.

## Request

```json
{
  "csv": "name,email,phone\nJohn,john@test.com,1234567890",
  "filename": "leads.csv"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `csv` | string | yes | Raw CSV content (max 10MB) |
| `filename` | string | no | Original filename for logging |

## Response (200)

```json
{
  "success": true,
  "data": {
    "processed": [{ "name": "...", "email": "...", "crm_status": "GOOD_LEAD_FOLLOW_UP" }],
    "skipped": [{ "row": 5, "reason": "No email or mobile number found" }],
    "summary": { "total": 50, "processed": 48, "skipped": 2, "errors": 0, "processing_time_ms": 3200 }
  }
}
```

## Errors

| Status | Meaning |
|--------|---------|
| 400 | Invalid CSV, missing field, or validation error |
| 413 | CSV exceeds 10MB limit |
| 500 | Internal server error |

## Processing Flow

1. Parse JSON body → extract CSV string
2. Parse CSV string into structured rows
3. Validate each row (must have email or mobile)
4. Split valid rows into batches of 10
5. Process up to 3 batches concurrently via Workers AI
6. Validate AI output against allowed enums and formats
7. Return processed records + skipped rows + summary

## Related

- [CRM Record](./crm-record.md) — Output schema
- [Batch Processor](/services/batch-processor.md) — Concurrent processing
- [AI Extractor](/services/ai-extractor.md) — AI integration
