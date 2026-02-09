# Mission Control Dashboard

A pure client-side SPA for monitoring OpenClaw operations.

## Architecture

- **Framework**: React + TanStack Router (SPA mode)
- **Styling**: Tailwind CSS v4
- **Data Fetching**: TanStack Query
- **Build Tool**: Vite

## Environment Variables

```bash
VITE_GATEWAY_URL=http://localhost:18789
VITE_GATEWAY_TOKEN=your_token_here
```

## Development

```bash
pnpm install
pnpm dev
```

## Production Build

```bash
pnpm build
pnpm serve
```

## API Endpoints

The dashboard connects to the OpenClaw Gateway API:

- `GET /api/cron/list` - List all cron jobs
- `GET /api/cron/runs?jobId=X` - Get recent runs for a job

## Migration from TanStack Start

This project was refactored from TanStack Start (SSR) to a pure client-side SPA to:
- Eliminate native module bundling issues with libsql
- Reduce memory footprint (no Node SSR server)
- Simplify deployment (static files only)
