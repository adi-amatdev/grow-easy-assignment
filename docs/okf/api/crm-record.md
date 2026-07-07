---
type: Data Schema
title: CRM Record
description: Standardized CRM field schema that all CSV data is mapped into.
tags: [crm, schema, typescript]
timestamp: 2026-07-07T00:00:00Z
---

# CRM Record

## Schema

| Field | Type | Description |
|-------|------|-------------|
| `created_at` | string | Lead creation date (valid JS Date parse) |
| `name` | string | Lead name |
| `email` | string | Primary email address |
| `country_code` | string | Country code (e.g., +91, +1) |
| `mobile_without_country_code` | string | Mobile number without country code |
| `company` | string | Company name |
| `city` | string | City |
| `state` | string | State |
| `country` | string | Country |
| `lead_owner` | string | Lead owner/assignee |
| `crm_status` | string | Lead status (enum, see below) |
| `crm_note` | string | Notes, extra contacts, remarks |
| `data_source` | string | Source (enum, see below) |
| `possession_time` | string | Property possession time |
| `description` | string | Additional description |

## Enums

### CRM Status

| Value | Meaning |
|-------|---------|
| `GOOD_LEAD_FOLLOW_UP` | Qualified lead needing follow-up |
| `DID_NOT_CONNECT` | Could not reach the lead |
| `BAD_LEAD` | Not a fit (budget, ICP, etc.) |
| `SALE_DONE` | Converted |

### Data Source

| Value | Description |
|-------|-------------|
| `leads_on_demand` | Leads on Demand project |
| `meridian_tower` | Meridian Tower project |
| `eden_park` | Eden Park project |
| `varah_swamy` | Varah Swamy project |
| `sarjapur_plots` | Sarjapur Plots project |

## Validation Rules

- `crm_status` must be one of the 4 enum values or empty
- `data_source` must be one of the 5 enum values or empty
- `created_at` must be parseable by `new Date()`
- `email` must match standard email format
- If a record has neither email nor mobile, it is skipped

## Related

- [POST /api/csv/process](./csv-process.md) — Where CRM records are produced
- [Validation Pipeline](/services/validation-pipeline.md) — Post-AI validation
