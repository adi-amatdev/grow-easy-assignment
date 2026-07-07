---
type: React Component
title: DataTable
description: Reusable responsive table with sticky headers, scrolling, and text truncation.
tags: [frontend, component, table, react]
timestamp: 2026-07-07T00:00:00Z
---

# DataTable

## Description

A reusable table component used in both the preview and results steps. Supports horizontal and vertical scrolling with sticky column headers.

## Props

| Prop | Type | Description |
|------|------|-------------|
| `headers` | `string[]` | Column header labels |
| `rows` | `string[][]` | Row data as string arrays |

## Features

- **Sticky headers**: Column headers remain visible during vertical scroll
- **Horizontal scroll**: Overflow container for wide tables
- **Vertical scroll**: Max-height container with internal scroll
- **Text truncation**: Long cell content is truncated with ellipsis
- **Row numbers**: Left-aligned row index column

## Dark Mode

Uses Tailwind's `dark:` variant to switch colors based on the parent `.dark` class on `<html>`.

## Usage

```tsx
<DataTable headers={["Name", "Email", "Status"]} rows={[["John", "john@...", "GOOD_LEAD"]]} />
```

## Related

- [User Flow](./user-flow.md) — Preview and Results use DataTable
