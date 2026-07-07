# GrowEasy — CSV Import Frontend

Upload lead CSVs, preview rows, and send them to the GrowEasy AI backend for CRM processing.

## Setup

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Configuration

All configurable values are in `.env.local`:

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | Backend API base URL |
| `NEXT_PUBLIC_API_TIMEOUT` | `30000` | Request timeout in ms |
| `NEXT_PUBLIC_MAX_FILE_SIZE` | `5242880` | Max CSV file size in bytes |

## Project Structure

```
app/
├── components/
│   ├── Header.tsx        # Navigation with dark mode toggle
│   ├── Hero.tsx          # Landing hero section
│   ├── DropZone.tsx      # Drag & drop + file picker
│   └── DataTable.tsx     # Reusable responsive table
├── lib/
│   ├── config.ts         # Centralized env-based config
│   ├── api.ts            # API client (mock included)
│   ├── csv.ts            # CSV parsing utilities
│   └── useTheme.ts       # Dark mode hook
├── types/
│   └── index.ts          # Shared TypeScript types
├── globals.css
├── layout.tsx
└── page.tsx
```

## Connecting the backend

Edit `NEXT_PUBLIC_API_URL` in `.env.local` to point to your backend. The frontend sends CSV data as JSON via `POST {api}/api/upload`. Provide your own `uploadCsv` in `app/lib/api.ts` to replace the mock.

## Scripts

- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run lint` — Run ESLint
