---
type: Service
title: CSV Parser
description: RFC 4180-compliant CSV string parser with no external dependencies.
tags: [service, csv, parser]
timestamp: 2026-07-11T00:00:00Z
---

# CSV Parser

## Description

Custom CSV parser that converts a raw CSV string into structured `{ headers, rows }` objects. Handles RFC 4180 edge cases without any external library.

## Capabilities

- Quoted fields with embedded commas
- Escaped quotes (`""` -> `"`)
- CRLF and LF line endings
- Empty trailing lines (filtered out)
- Variable-length rows (missing values -> empty string)

## Implementation

```typescript
interface ParseResult {
  headers: string[]
  rows: Record<string, string>[]
}

parseCsv(csvText: string): ParseResult
```

Two-phase parsing:
1. `splitLines` - Splits text on unquoted newlines, handling CRLF. Tracks quote state without modifying content.
2. `parseLine` - Splits a single line on unquoted commas. Handles RFC 4180 escaped quote unescaping.

## Error Handling

| Condition | Error |
|-----------|-------|
| Empty CSV | `CsvParseError` |
| Only header row, no data | `CsvParseError` |
| Empty header row | `CsvParseError` |

## Related

- [Batch Processor](./batch-processor.md) - Consumes parsed rows
- [POST /api/csv/process](../api/csv-process.md) - Entry point
