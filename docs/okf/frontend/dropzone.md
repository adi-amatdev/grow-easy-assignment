---
type: React Component
title: DropZone
description: Drag-and-drop file upload zone with click-to-browse fallback.
tags: [frontend, component, upload, react]
timestamp: 2026-07-07T00:00:00Z
---

# DropZone

## Description

A React component that provides both drag-and-drop and click-to-browse file selection, accepting only `.csv` files.

## Props

| Prop | Type | Description |
|------|------|-------------|
| `onFile` | `(file: File) => void` | Callback when a valid CSV file is selected |

## Behavior

- **Drag events**: Highlights zone on `dragOver`, processes file on `drop`
- **File picker**: Hidden `<input type="file">` triggered by click
- **Validation**: Rejects non-CSV files with an error message
- **Error display**: Inline error shown for invalid file types or read failures

## States

| State | Visual |
|-------|--------|
| Idle | Dashed border, upload icon, "Drop CSV here or click to browse" |
| Drag over | Solid border, background highlighted |
| Error | Red border, error message |
| Disabled | Hidden (unmounted when file is selected) |

## Accessibility

- Hidden input retains keyboard accessibility
- ARIA labels on drop zone area
- Focus visible on interactive elements

## Related

- [User Flow](./user-flow.md) — Where DropZone fits in the workflow
