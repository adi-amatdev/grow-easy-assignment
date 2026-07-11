---
type: Service
title: Batch Processor
description: Orchestrates CSV processing with fast (sync) and batch (async) modes, bounded concurrency, and two-phase validation.
tags: [service, batch, concurrency]
timestamp: 2026-07-11T00:00:00Z
---

# Batch Processor

## Description

Coordinates the end-to-end CSV processing pipeline: row validation, batch splitting, AI extraction, and result collection. Supports two processing modes.

## Configuration

| Parameter | Value | Description |
|-----------|-------|-------------|
| `BATCH_SIZE` | 5 | Rows per AI batch |
| `MAX_CONCURRENT_BATCHES` | 3 | Max parallel AI calls (fast mode) |

## Modes

### Fast (processFast)

1. Validate each row for email/mobile presence
2. Group valid rows into batches of 5
3. Process up to 3 batches concurrently via `withConcurrencyLimit`
4. Each batch calls `extractBatchSync` (OpenAI chat completions)
5. Post-validate each record against CRM enums and formats
6. Stream progress via SSE after each batch completes

### Batch (processBatchAPI)

1. Validate each row for email/mobile presence
2. Build a `.jsonl` file with one OpenAI `/v1/responses` request per valid row
3. Upload the file to OpenAI Files API
4. Create a batch job
5. Poll until complete (progress streamed via SSE)
6. Download results, post-validate, return

## Concurrency Limiter

Semaphore-like approach using `withConcurrencyLimit`. Tracks in-flight promises and races them to free slots when the limit is reached.

```typescript
async function withConcurrencyLimit<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
  onTaskComplete?: (index: number, result: T) => void,
): Promise<T[]>
```

## Public Entry Point

```typescript
processRows(env, headers, rows, mode, onProgress):
  { result?: ProcessResult; batchId?: string }
```

Returns `result` for fast mode, `batchId` for batch mode.

## Related

- [AI Extractor](./ai-extractor.md) - Called per batch
- [Validation Pipeline](./validation-pipeline.md) - Pre and post validation
- [POST /api/csv/process](../api/csv-process.md) - Entry point
