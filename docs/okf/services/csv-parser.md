---
type: Service
title: CSV Parser
description: RFC 4180-compliant CSV string parser with no external dependencies.
tags: [service, csv, parser]
timestamp: 2026-07-07T00:00:00Z
---

# CSV Parser

## Description

Custom CSV parser that converts a raw CSV string into structured `{ headers, rows }` objects. Fully handles RFC 4180 edge cases without any external library.

## Capabilities

- Quoted fields with embedded commas
- Escaped quotes (`""` → `"`)
- CRLF and LF line endings
- Empty trailing lines
- Variable-length rows (missing values → empty string)

## Implementation

```typescript
interface ParseResult {
  headers: string[]
  rows: Record<string, string>[]
}

parseCsv(csvText: string): ParseResult
```

Two-phase parsing:
1. `splitLines` — Splits text on unquoted newlines, handling CRLF
2. `parseLine` — Splits a single line on unquoted commas

## Error Handling

| Condition | Error |
|-----------|-------|
| Empty CSV | `CsvParseError` |
| Only header row, no data | `CsvParseError` |
| Empty header row | `CsvParseError` |

## Related

- [Batch Processor](./batch-processor.md) — Consumes parsed rows
- [POST /api/csv/process](/api/csv-process.md) — Entry point
