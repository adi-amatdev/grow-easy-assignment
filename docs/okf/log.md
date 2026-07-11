# Update Log

## 2026-07-11
- Switched AI backend from Cloudflare Workers AI (Llama 3.2) to OpenAI GPT-4o-mini
- Added two processing modes: fast (sync chat completions) and batch (OpenAI Batch API)
- Added SSE streaming for real-time progress in both modes
- Added virtualized DataTable for large datasets (50+ rows)
- Added processing mode selector in frontend preview step
- Added minimum 1.5s progress bar display duration
- Fixed CSV parser splitLines to correctly handle RFC 4180 escaped quotes
- Fixed hasEmail regex to find emails embedded in field values (removed anchors)
- Added 60 unit tests covering CSV parsing, validation, retry, and prompt loading
- Cleaned AI-generated patterns from READMEs and frontend copy

## 2026-07-07
- **Creation**: Initial bundle with API, services, frontend, and prompt documentation.
- **Creation**: Documented all backend services, frontend components, and CRM schema.
