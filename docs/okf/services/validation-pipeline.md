---
type: Service
title: Validation Pipeline
description: Two-phase validation system with pre-AI record presence checks and post-AI format/enum validation.
tags: [service, validation, crm]
timestamp: 2026-07-11T00:00:00Z
---

# Validation Pipeline

## Description

Validates records at two stages of the processing pipeline to catch invalid data before and after AI extraction.

## Phase 1: Pre-AI (Record Validator)

Checks each row before sending to the AI model. A row is skipped if it has neither an email address nor a mobile number.

```typescript
validateRow(record, rowIndex):
  { valid: true }
  | { valid: false, skipped: { row, reason, data } }
```

Heuristics:
- **Email detection:** Tests each field value against `/[^\s@]+@[^\s@]+\.[^\s@]+/` (no anchors, finds emails embedded in field values)
- **Mobile detection:** Tests each field value for 4+ consecutive digits after stripping non-digit characters

## Phase 2: Post-AI (Output Validator)

Validates each AI-extracted record against the CRM schema constraints:

| Check | Rule |
|-------|------|
| CRM Status | Must be one of 4 allowed enum values or empty |
| Data Source | Must be one of 5 allowed enum values or empty |
| Date | `created_at` must pass `new Date(value)` parse |
| Email | Must match standard email regex |

```typescript
validateExtractedRecord(record, rowIndex): ValidationError[]
```

Invalid records are added to `skipped` with the specific field errors.

## Related

- [CRM Record](../api/crm-record.md) - Schema being validated against
- [Batch Processor](./batch-processor.md) - Orchestrates both phases
