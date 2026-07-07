---
type: Service
title: Batch Processor
description: Splits valid CSV rows into batches and processes them concurrently with bounded parallelism.
tags: [service, batch, concurrency]
timestamp: 2026-07-07T00:00:00Z
---

# Batch Processor

## Description

Coordinates the end-to-end CSV processing pipeline: row validation, batch splitting, concurrent AI extraction, and result collection.

## Configuration

| Parameter | Value | Description |
|-----------|-------|-------------|
| `BATCH_SIZE` | 10 | Rows per AI batch |
| `MAX_CONCURRENT_BATCHES` | 3 | Max parallel AI calls |

## Flow

1. **Pre-validation**: Check each row for email or mobile presence
2. **Batching**: Group valid rows into chunks of 10
3. **Concurrent execution**: Process up to 3 batches simultaneously via custom `withConcurrencyLimit`
4. **Post-validation**: Validate each AI-extracted record against enums and formats
5. **Collection**: Merge processed records and skipped rows into final result

## Concurrency Limiter

Uses a semaphore-like approach — tracks in-flight promises and races them to free slots when the limit is reached.

```typescript
async function withConcurrencyLimit<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
): Promise<T[]>
```

## Related

- [AI Extractor](./ai-extractor.md) — Called per batch
- [Validation Pipeline](./validation-pipeline.md) — Pre and post validation
- [POST /api/csv/process](/api/csv-process.md) — Entry point
