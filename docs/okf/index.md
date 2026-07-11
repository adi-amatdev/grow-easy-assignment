---
okf_version: "0.2"
---

# GrowEasy Knowledge Bundle

Knowledge base for the AI-powered CSV-to-CRM importer. Maps arbitrary CSV exports (Facebook, Google Ads, Excel, etc.) into structured CRM records using OpenAI GPT-4o-mini.

## API

- [POST /api/csv/process](./api/csv-process.md) - Upload CSV, receive CRM records
- [GET /health](./api/health.md) - Health check endpoint

## Services

- [Batch Processor](./services/batch-processor.md) - Fast and batch mode orchestration
- [CSV Parser](./services/csv-parser.md) - RFC 4180 CSV string parser
- [AI Extractor](./services/ai-extractor.md) - OpenAI integration (sync + batch API)
- [Validation Pipeline](./services/validation-pipeline.md) - Two-phase record validation
- [Exponential Backoff](./services/exponential-backoff.md) - Retry utility

## Frontend

- [User Flow](./frontend/user-flow.md) - 4-step import workflow with mode selection
- [DropZone Component](./frontend/dropzone.md) - Drag-and-drop file upload
- [DataTable Component](./frontend/datatable.md) - Virtualized table for large datasets
- [Dark Mode](./frontend/dark-mode.md) - Theme system

## Prompts

- [AI Extraction Prompt](./prompts/extraction-prompt.md) - Versioned LLM instructions
- [CRM Rules](./prompts/crm-rules.md) - Field constraints and enums

## Types

- [CRM Record](./api/crm-record.md) - Standardized CRM field schema
