# GrowEasy: CSV Import Frontend

Upload lead CSVs, preview rows, and send them to the GrowEasy AI backend for CRM processing.

## Setup

```bash
cp .env.example .env.local
# Edit .env.local to point to your backend URL
npm install
npm run dev
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8787` | Backend API base URL |
| `NEXT_PUBLIC_API_TIMEOUT` | `120000` | Request timeout in ms |
| `NEXT_PUBLIC_MAX_FILE_SIZE` | `10485760` | Max CSV file size in bytes |

## Project Structure

```
app/
├── components/
│   ├── Header.tsx        # Navigation with dark mode toggle
│   ├── Hero.tsx          # Landing hero section
│   ├── DropZone.tsx      # Drag & drop + file picker
│   └── DataTable.tsx     # Virtualized table for large datasets
├── lib/
│   ├── config.ts         # Centralized env-based config
│   ├── api.ts            # API client + SSE consumer
│   ├── csv.ts            # CSV parsing utilities
│   └── useTheme.ts       # Dark mode hook
├── types/
│   └── index.ts          # Shared TypeScript types
├── globals.css
├── layout.tsx
└── page.tsx
```

## Scripts

- `npm run dev` - Start dev server
- `npm run build` - Production build
- `npm run lint` - Run ESLint
