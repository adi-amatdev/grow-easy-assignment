---
type: Service
title: AI Extractor
description: OpenAI GPT-4o-mini integration with sync chat completions and Batch API support.
tags: [service, ai, openai, llm]
timestamp: 2026-07-11T00:00:00Z
---

# AI Extractor

## Description

Sends batches of CSV rows to OpenAI GPT-4o-mini with a structured prompt, then parses the JSON response. Supports two modes: synchronous chat completions and the Batch API.

## Model

`gpt-4o-mini` via OpenAI API.

## Modes

### Fast (Synchronous)

Uses `chat.completions.create()` with `response_format: { type: "json_object" }`. Returns results immediately.

### Batch (Asynchronous)

Uses OpenAI Batch API via `/v1/responses`:
1. Build a `.jsonl` file with one request per row
2. Upload via Files API
3. Create a batch job
4. Poll until complete (with exponential backoff)
5. Download and parse results

50% cheaper than synchronous calls. Batch timeout: 24 hours.

## Prompt Construction

Combines three parts via `prompts/loader.ts`:
1. **extraction.md** - How to map arbitrary columns to CRM fields, with few-shot column mapping examples
2. **rules.md** - CRM constraints: allowed enums, date format, skip logic
3. **Input data** - JSON-serialized headers + rows

## Response Parsing

Parses the model's JSON response directly (no regex extraction needed since `response_format` enforces JSON).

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

- [Batch Processor](./batch-processor.md) - Calls this service
- [Exponential Backoff](./exponential-backoff.md) - Retry implementation
- [AI Extraction Prompt](../prompts/extraction-prompt.md) - Prompt content
