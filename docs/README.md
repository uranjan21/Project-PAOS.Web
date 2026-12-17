# project-paos-web docs

Every document for this repo lives in this folder. The repo's entry point is the root [`README.md`](../README.md).

## Product and architecture

- [`FEATURES.md`](FEATURES.md): every feature that exists today, and planned ones
- [`SYSTEM_DESIGN.md`](SYSTEM_DESIGN.md): system design and architecture
- [`PRODUCT_ROADMAP.md`](PRODUCT_ROADMAP.md): product vision and roadmap
- [`FINANCE_OS_PLAN.md`](FINANCE_OS_PLAN.md): Finance OS, email ingestion and monthly views
- [`DYNAMIC_PRICING_PLAN.md`](DYNAMIC_PRICING_PLAN.md): retired pricing plan, kept as history

## Running it

- [`DEPLOYMENT.md`](DEPLOYMENT.md): deployment to a VPS (read before touching Docker, compose, CI or env files)
- [`PRODUCTION_RUNBOOK.md`](PRODUCTION_RUNBOOK.md): production runbook

## Change log

- [`PROGRESS.md`](PROGRESS.md): session journal, newest on top. Every work session adds an entry (see the root `AGENTS.md`).

## Audits

- [`AUDIT_2026_07_19.md`](AUDIT_2026_07_19.md)
- [`AUDIT_2026_08_16.md`](AUDIT_2026_08_16.md): full-stack audit and remediation plan
- [`baseline/`](baseline/README.md): Phase 0 build baseline, 2026-07-21

## Frontend

- [`frontend/DC_REDESIGN_IMPLEMENTATION_PLAN.md`](frontend/DC_REDESIGN_IMPLEMENTATION_PLAN.md): redesign implementation plan
- [`frontend/WORLD_CLASS_REDESIGN_PLAN.md`](frontend/WORLD_CLASS_REDESIGN_PLAN.md): redesign and AI master plan
- [`frontend/UI_UX_AUDIT_2026_07_26.md`](frontend/UI_UX_AUDIT_2026_07_26.md): UI/UX audit

## Not in this folder (on purpose)

These stay where tools expect them: `README.md` (root), `CLAUDE.md` and `AGENTS.md` (root, `frontend/`, `backend/`), the `@ledgr/ui` package README at `frontend/packages/ui/README.md`, and Claude skills under `frontend/.claude/skills/`.
