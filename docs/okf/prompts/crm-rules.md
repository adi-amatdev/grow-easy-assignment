---
type: Rules
title: CRM Rules
description: Constraint definitions enforced in AI prompts and post-processing validation.
tags: [crm, rules, validation, enum]
timestamp: 2026-07-07T00:00:00Z
---

# CRM Rules

## Allowed CRM Status Values

| Value | When Used |
|-------|-----------|
| `GOOD_LEAD_FOLLOW_UP` | Qualified lead, needs follow-up |
| `DID_NOT_CONNECT` | Unable to reach the lead |
| `BAD_LEAD` | Does not meet ICP or budget |
| `SALE_DONE` | Lead converted to customer |

If none match, leave blank.

## Allowed Data Source Values

| Value | Project |
|-------|---------|
| `leads_on_demand` | Leads on Demand |
| `meridian_tower` | Meridian Tower |
| `eden_park` | Eden Park |
| `varah_swamy` | Varah Swamy |
| `sarjapur_plots` | Sarjapur Plots |

If none match, leave blank.

## Date Format

`created_at` must be parseable by `new Date(value)`.

## Multiple Contacts

- First email → primary `email` field, extras → `crm_note`
- First mobile → `mobile_without_country_code`, extras → `crm_note`

## Skip Rule

If a record has neither email nor mobile, skip it entirely.

## Related

- [AI Extraction Prompt](./extraction-prompt.md) — Where rules are embedded
- [Validation Pipeline](/services/validation-pipeline.md) — Where rules are enforced post-AI
