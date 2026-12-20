# project-paos-web

The web version of **PAOS**, a personal life operating system for Finance, Health, Career and planning. It was the `aios-web` repo before. Some deploy settings (database name, Docker Compose project name, server folders) still use the old `control_tower` / `control-tower` names on purpose, because renaming them would cut off existing data.

PAOS is split across three repos:

| Repo | What it is |
|---|---|
| project-paos-mobile | The mobile app (Expo / React Native). Offline-first, encrypted SQLite on the phone, Supabase for sign-in and shared groups. |
| **project-paos-web** (this repo) | The web app (React + TypeScript + Vite) and, for now, its FastAPI backend in `backend/`. |
| project-paos-api | The shared FastAPI backend for both apps, on Supabase hosted Postgres with Supabase Auth. The backend in this repo will move there. |

## Features

Full list: [`docs/FEATURES.md`](docs/FEATURES.md).

**Finance**
- Accounts, transactions (income, expense, transfer) and a hierarchical category tree
- Budgets, goals, loans, investments and bills
- Gmail bank and card alert ingestion into a review inbox, with merchant rules for auto-categorising
- Month-end payables checklist (rent, subscriptions, EMIs, card bills)
- SIP commitment vs actually invested

**Health**
- Workouts, nutrition, body metrics, sleep and habits
- Google Fit sync

**Career**
- Career journal and job opportunity pipeline

**Workspace**
- Projects, sprints, tasks and goals across all areas
- Weekly review

**AI and assistant**
- Chat assistant with history, file attachments and model switching
- Background agents on a schedule (morning brief, finance and health reviews, email trackers)
- Quick capture (⌘L) and a command palette (⌘K)
- Bring your own OpenAI or Anthropic API key, stored encrypted per user. There is no shared server key.

**Platform**
- Multi-user with row-level isolation on every table
- Email and password sign-in plus Google sign-in (JWT in an httpOnly cookie)
- Integrations: Gmail, Google Calendar, Google Fit, Notion
- Web push notifications
- Optional Obsidian vault sync (self-host, single user only)
- In-app guide at `/app/guide`
- Free for everyone: no billing, plans or usage caps

## Tech stack

- **Frontend:** React 18, TypeScript, Vite, pnpm workspaces, `@ledgr/ui` component library, styled-components, TanStack Query, Zustand, Recharts, Vitest
- **Backend:** Python 3.11+, FastAPI, SQLModel (async SQLAlchemy), asyncpg, Alembic, APScheduler, uv
- **Database:** PostgreSQL 15 with pgvector, Redis for rate limiting in production
- **AI:** OpenAI and Anthropic SDKs (user's own key)
- **Deploy:** Docker Compose, Caddy, GitHub Actions to GHCR and a VPS

## Folder structure

```
frontend/              pnpm workspace root
  apps/shell/          The deployed app: router, layout, dashboard, chat, agents, workspace, settings
  apps/finance/        Finance area
  apps/health/         Health area
  apps/career/         Career area
  packages/shared/     API client, stores, hooks, shared components (@ct/shared)
  packages/ui/         Design system (@ledgr/ui)
backend/
  app/api/             REST and WebSocket routes (areas/ holds finance, health, career)
  app/models/          SQLModel tables
  app/services/        Business logic, agents, integrations, AI
  alembic/             Database migrations
  tests/               pytest suite
deploy/                deploy.sh and backup-db.sh for the VPS
docs/                  All documentation: features, design, roadmap, deployment, change log, audits
.github/workflows/     ci.yml and deploy.yml
docker-compose.yml     Local development stack
docker-compose.prod.yml  Production stack
run.sh                 One-command local start
```

Each side has its own rules: [`frontend/CLAUDE.md`](frontend/CLAUDE.md) and [`backend/CLAUDE.md`](backend/CLAUDE.md). [`AGENTS.md`](AGENTS.md) is the working agreement for AI tools, and [`docs/PROGRESS.md`](docs/PROGRESS.md) is the change log.

## Documentation

All docs live in [`docs/`](docs/). Start with the index: [`docs/README.md`](docs/README.md).

## Setup and run

You need Docker, Node.js with pnpm, and Python 3.11+ with uv.

```bash
cp .env.example .env     # then fill in the values
./run.sh                 # starts the database, runs migrations, starts backend (:8000) and frontend (:5173)
```

Or run the whole stack in Docker:

```bash
docker compose up -d
docker compose exec backend alembic upgrade head
```

Or run each side yourself:

```bash
# Backend
cd backend
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000

# Frontend
cd frontend
pnpm install
pnpm dev
```

Tests:

```bash
cd backend && uv run pytest
cd frontend && pnpm test
cd frontend && pnpm build    # typecheck and production build
```

Production deploys run from GitHub Actions on push to `main`. Read [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) before changing any Dockerfile, compose file, workflow or env file.

## Environment variables

Copy `.env.example` (local) or `.env.prod.example` (production) and fill in the values. Never commit `.env` files or real keys.

| Group | Variables |
|---|---|
| App | `ENVIRONMENT`, `APP_SECRET_KEY`, `APP_PASSWORD`, `ALLOWED_ORIGIN` |
| Database and cache | `DATABASE_URL`, `REDIS_URL` |
| Encryption | `TOKEN_ENCRYPTION_KEY` (required; protects users' API keys and OAuth tokens) |
| AI model choice | `LLM_PROVIDER`, `OPENAI_CHAT_MODEL`, `CLAUDE_MODEL`, `CLAUDE_DAILY_TOKEN_LIMIT`, `CLAUDE_SESSION_TOKEN_LIMIT` |
| Integrations | `GCAL_CLIENT_ID`, `GCAL_CLIENT_SECRET`, `GFIT_CLIENT_ID`, `GFIT_CLIENT_SECRET`, `NOTION_CLIENT_ID`, `NOTION_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |
| Vault sync | `VAULT_SYNC_ENABLED`, `VAULT_SINGLE_TENANT_ACK`, `VAULT_PATH`, `VAULT_WATCH_INTERVAL_SECONDS` |
| Rate limits | `RATE_LIMIT_GLOBAL_PER_MIN`, `RATE_LIMIT_CHAT_PER_MIN` |
| Web push | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` |
| Observability (optional) | `SENTRY_DSN`, `SENTRY_TRACES_SAMPLE_RATE`, `VITE_SENTRY_DSN`, `VITE_POSTHOG_KEY`, `VITE_POSTHOG_HOST` |

There is deliberately no server-wide OpenAI or Anthropic key. Each user adds their own in Settings.

## Status and roadmap

- Version 0.5.0. Finance, Health, Career, Workspace, chat and agents are built and tested. Business and Content areas were removed.
- Next: move the FastAPI backend from `backend/` into project-paos-api, switch the database to Supabase hosted Postgres (session pooler, not the transaction pooler on port 6543) and sign-in to Supabase Auth, so the web and mobile apps share one backend.
- Hosting for the new backend is not decided yet.
- Product roadmap: [`docs/PRODUCT_ROADMAP.md`](docs/PRODUCT_ROADMAP.md).
