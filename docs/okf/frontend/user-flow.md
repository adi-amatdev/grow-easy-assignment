---
type: User Flow
title: 4-Step CSV Import Workflow
description: The user journey from file upload to AI-extracted results with processing mode selection.
tags: [frontend, ux, flow]
timestamp: 2026-07-11T00:00:00Z
---

# 4-Step CSV Import Workflow

## Description

The frontend guides users through four steps, with state managed in `page.tsx` via `useState`.

## Steps

### 1. Upload

User drops or picks a `.csv` file via the `DropZone` component. File is read client-side using `FileReader.readAsText()`.

### 2. Preview

CSV is parsed client-side and displayed in a virtualized `DataTable` for review. User selects a processing mode (Fast or Batch) before proceeding.

### 3. Processing

On "Confirm Import," the raw CSV text is sent to `POST /api/csv/process` with the selected mode. A progress bar shows real-time status via SSE. The request is cancellable via `AbortController`. A minimum 1.5s display duration ensures the progress bar is visible even on fast completions.

### 4. Results

API response is displayed with:
- **Summary cards:** Processed count, skipped count, processing time
- **Processed records table:** All successfully extracted CRM records
- **Skipped records table:** Rows that failed validation, with reasons

## State Machine

```
upload -> preview -> processing -> results -> upload (loop)
    ^                            ^
    +------- cancel -------------+
```

## Related

- [DropZone Component](./dropzone.md) - Upload step
- [DataTable Component](./datatable.md) - Preview and results tables
- [POST /api/csv/process](../api/csv-process.md) - API called during processing step
