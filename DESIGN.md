# Mission Control — OpenClaw Dashboard

Personal dashboard for monitoring and searching everything OpenClaw does.

## Features

### 1. Activity Feed
- Real-time log of everything OpenClaw does
- Sources: session logs (JSONL), cron run history, tool calls
- Filterable by type (message, tool_call, cron, trade, email)
- Timestamp, action description, token cost if available
- Auto-refreshes, newest first

### 2. Calendar View
- Weekly calendar showing all scheduled cron jobs
- Visual timeline of when tasks fire
- Shows: job name, schedule, last run status, next run time
- Color-coded by type (trading, monitoring, heartbeat)
- Click to see job details and recent run history

### 3. Global Search
- Full-text search across all OpenClaw data:
  - Memory files (MEMORY.md, memory/*.md)
  - Workspace documents
  - Session conversation history
  - Cron job configs and outputs
- Results show file path, relevant snippet, last modified
- Instant search with debounce

## Tech Stack
- **Vite + React 18** — SPA, no SSR
- **TanStack Router** — type-safe file-based routing
- **TanStack Query** — data fetching + caching
- **Tailwind CSS** — utility-first styling
- **SQLite + Drizzle ORM** — local persistence for activity logs
- **Hono** — lightweight API server (~2MB, not Express/Next)
- **TypeScript** throughout

## Architecture

```
mission-control/
├── server/                    # Hono API server
│   ├── index.ts              # Server entry, serves API + static
│   ├── db/
│   │   ├── schema.ts         # Drizzle schema
│   │   └── index.ts          # DB connection
│   ├── routes/
│   │   ├── activity.ts       # GET /api/activity
│   │   ├── calendar.ts       # GET /api/calendar
│   │   ├── search.ts         # GET /api/search?q=
│   │   └── cron.ts           # GET /api/cron/jobs, /api/cron/runs
│   └── collectors/
│       ├── session-logs.ts   # Parse session JSONL files
│       ├── cron-collector.ts # Read cron jobs + runs
│       └── memory-index.ts   # Index markdown files for search
├── src/                       # React SPA
│   ├── main.tsx
│   ├── routes/
│   │   ├── __root.tsx        # Layout with nav
│   │   ├── index.tsx         # Activity Feed (default)
│   │   ├── calendar.tsx      # Calendar View
│   │   └── search.tsx        # Global Search
│   ├── components/
│   │   ├── ActivityItem.tsx
│   │   ├── CalendarWeek.tsx
│   │   ├── SearchResult.tsx
│   │   ├── CronJobCard.tsx
│   │   └── Nav.tsx
│   └── lib/
│       ├── api.ts            # TanStack Query hooks
│       └── utils.ts
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── drizzle.config.ts
└── README.md
```

## Data Sources

### Activity Feed
- Session logs: `~/.openclaw/agents/*/sessions/*.jsonl`
- Each line is a JSON event (role, content, tool calls, timestamps)
- Parse and store in SQLite for fast querying

### Calendar
- Cron jobs from OpenClaw gateway API or config file
- `~/.openclaw/openclaw.json` → cron section
- Also read from gateway cron API if available

### Global Search
- Recursively read `~/.openclaw/workspace/**/*.md`
- Index content + file paths in SQLite FTS5 (full-text search)
- Re-index on startup and periodically

## API Endpoints

```
GET /api/activity?limit=50&offset=0&type=all
GET /api/activity/stats  (counts by type, tokens used)
GET /api/calendar/jobs
GET /api/calendar/runs?jobId=X&limit=20
GET /api/search?q=trading&limit=20
GET /api/search/reindex  (POST, triggers re-index)
```

## UI Design
- Dark theme (matches OpenClaw aesthetic)
- Sidebar nav: Activity | Calendar | Search
- Mobile responsive
- Auto-refresh activity feed every 30s
- Keyboard shortcut: Cmd+K for global search

## Deployment
- Hono serves both API and static Vite build
- Single process, single port
- Served via Tailscale Funnel
- Minimal RAM footprint (~50-100MB)

## Constraints
- NO Next.js, NO SSR — pure SPA + lightweight API
- NO external databases — SQLite only
- NO authentication (Tailscale handles access)
- Keep total dependencies minimal
- Must run on 8GB ARM server alongside OpenClaw gateway
