---
type: React Component
title: DataTable
description: Virtualized table for large datasets with sticky headers and responsive scrolling.
tags: [frontend, component, table, react]
timestamp: 2026-07-11T00:00:00Z
---

# DataTable

## Description

A reusable table component used in both the preview and results steps. For large datasets (50+ rows), uses `@tanstack/react-virtual` for virtualized rendering to maintain performance.

## Props

| Prop | Type | Description |
|------|------|-------------|
| `headers` | `string[]` | Column header labels |
| `rows` | `string[][]` | Row data as string arrays |

## Features

- **Virtualized rendering:** For datasets with 50+ rows, only visible rows are rendered in the DOM
- **Sticky headers:** Column headers remain visible during vertical scroll
- **Horizontal scroll:** Overflow container for wide tables
- **Vertical scroll:** Max-height container with internal scroll
- **Text truncation:** Long cell content is truncated with ellipsis
- **Row numbers:** Left-aligned row index column

## Dark Mode

Uses Tailwind's `dark:` variant to switch colors based on the parent `.dark` class on `<html>`.

## Usage

```tsx
<DataTable headers={["Name", "Email", "Status"]} rows={[["John", "john@...", "GOOD_LEAD"]]} />
```

## Related

- [User Flow](./user-flow.md) - Preview and Results use DataTable
