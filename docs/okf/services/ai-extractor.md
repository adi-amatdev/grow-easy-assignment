---
type: Service
title: AI Extractor
description: Cloudflare Workers AI integration with prompt construction and exponential backoff retry.
tags: [service, ai, workers-ai, llm]
timestamp: 2026-07-07T00:00:00Z
---

# AI Extractor

## Description

Sends batches of CSV rows to Cloudflare Workers AI (`@cf/meta/llama-3.2-3b-instruct`) with a structured prompt, then parses the JSON response.

## Model

`@cf/meta/llama-3.2-3b-instruct` — Meta's Llama 3.2 3B instruction-tuned model, available via Cloudflare Workers AI.

## Prompt Construction

Combines three parts via `prompts/loader.ts`:
1. **Extraction instructions** — How to map arbitrary columns to CRM fields
2. **CRM rules** — Enum constraints, date format, skip logic
3. **Input data** — JSON-serialized headers + rows

## Response Parsing

Extracts JSON from the model's text response using regex (`/\{[\s\S]*\}/`), then parses via `JSON.parse`.

```typescript
interface AiExtractionResponse {
  records: CrmRecord[]
  errors?: { row: number; reason: string }[]
}
```

## Retry

Uses exponential backoff via `withExponentialBackoff`:

| Attempt | Delay |
|---------|-------|
| 1 | 1s |
| 2 | 2s |
| 3 | 4s |

Max 3 retries before failing the batch.

## Related

- [Batch Processor](./batch-processor.md) — Calls this service
- [Exponential Backoff](./exponential-backoff.md) — Retry implementation
- [AI Extraction Prompt](/prompts/extraction-prompt.md) — Prompt content
