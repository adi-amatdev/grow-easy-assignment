---
type: Prompt
title: AI Extraction Prompt
description: Versioned LLM prompt instructing the AI to map arbitrary CSV columns to CRM fields.
tags: [prompt, ai, llm, extraction]
timestamp: 2026-07-07T00:00:00Z
---

# AI Extraction Prompt

## Description

The system prompt sent to Workers AI for each batch of rows. Instructs the model to analyze column names and values, then extract/infer CRM fields.

## Prompt Structure

Combined by `prompts/loader.ts` from two files:

1. **extraction.md** — Core instructions: field descriptions, handling messy data, splitting phone numbers, multiple emails/phones
2. **rules.md** — CRM constraints: allowed enums, date format, skip logic, CSV compatibility

## Versioning

Prompts are stored as versioned directories:

```
prompts/
├── v1/
│   ├── extraction.md
│   └── rules.md
└── loader.ts
```

To add a new version:
1. Create `v2/extraction.md` and `v2/rules.md`
2. Register in `loader.ts`
3. Pass version string to `buildExtractionPrompt()`

## Prompt Content (v1)

The extraction prompt includes:
- Role definition: "CRM data extraction assistant"
- Complete field list with descriptions
- Instructions for messy data handling
- Column name variance examples
- Country code splitting logic

## Related

- [CRM Rules](./crm-rules.md) — Constraint definitions
- [AI Extractor](/services/ai-extractor.md) — Prompt consumer
