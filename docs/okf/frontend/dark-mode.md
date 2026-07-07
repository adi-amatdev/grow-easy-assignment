---
type: Feature
title: Dark Mode
description: Dark mode implementation using a custom React hook with localStorage persistence and system preference detection.
tags: [frontend, theme, dark-mode, react]
timestamp: 2026-07-07T00:00:00Z
---

# Dark Mode

## Description

Dark mode toggling system implemented via a custom `useTheme` React hook. Respects the user's system preference and persists their choice to `localStorage`.

## How it Works

1. **Init**: Checks `localStorage` for saved preference, falls back to `prefers-color-scheme` media query
2. **Toggle**: Clicking the theme button in `Header` switches between light and dark
3. **Application**: Toggles `.dark` class on `<html>` element
4. **Styling**: All components use Tailwind's `dark:` variant

## Hook API

```typescript
useTheme(): { theme: "light" | "dark"; toggle: () => void }
```

## Persistence

| Source | Priority |
|--------|----------|
| `localStorage.getItem("theme")` | Highest |
| `prefers-color-scheme: dark` | Fallback |

## Related

- [DataTable Component](./datatable.md) — Uses dark mode styling
