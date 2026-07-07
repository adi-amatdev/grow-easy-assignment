---
type: Utility
title: Exponential Backoff
description: Generic retry utility with configurable exponential backoff for transient failures.
tags: [utility, retry, resilience]
timestamp: 2026-07-07T00:00:00Z
---

# Exponential Backoff

## Description

Generic async retry wrapper that re-executes a function on failure with exponentially increasing delays.

## Configuration

| Parameter | Default | Description |
|-----------|---------|-------------|
| `maxRetries` | 3 | Maximum retry attempts |
| `baseDelayMs` | 1000 | Initial delay in milliseconds |
| `maxDelayMs` | 10000 | Cap on per-attempt delay |

## Retry Schedule

| Attempt | Delay | Cumulative |
|---------|-------|------------|
| 0 (initial) | 0 | 0s |
| 1 | 1,000ms | 1s |
| 2 | 2,000ms | 3s |
| 3 | 4,000ms | 7s |

Formula: `min(baseDelayMs * 2^attempt, maxDelayMs)`

## Usage

```typescript
const result = await withExponentialBackoff(
  () => env.AI.run(model, options),
  { maxRetries: 3, baseDelayMs: 1000 }
)
```

## Related

- [AI Extractor](./ai-extractor.md) — Primary consumer of this utility
