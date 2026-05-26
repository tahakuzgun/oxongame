# OxonGames Web-First Implementation Plan

## Summary
Build OxonGames with a **web-first** roadmap:
- First priority: **Next.js admin/website** (desktop management).
- Second priority: **Expo mobile app** (read-only tracking).
- Backend for local development: **XAMPP MySQL** database named `oxongames`.
- Technology baseline: **TypeScript everywhere** and latest stable package/SDK versions.

## Architecture
- Monorepo structure:
  - `apps/admin`: Next.js app (primary mutation interface).
  - `apps/mobile`: Expo app (read-only visual tracking).
  - `packages/shared`: shared roles, statuses, metric keys, permission helpers, shared types.
  - `packages/db`: DB connection, query helpers, schema typing.
- Mobile app must never include mutation UI.
- Admin app is the only place for CRUD operations.

## Roles
Supported roles:
- `admin`
- `yagiz`
- `observer`
- `developer`
- `game_designer`
- `artist`

Write access:
- Only `admin` and `yagiz` can mutate.

## Statuses
Game statuses:
- `Killed`
- `Developing`
- `Phase 1`
- `Phase 2`
- `Phase 3`
- `Phase 4`

Task statuses:
- `To Do`
- `Doing`
- `Done`
- `Approved`
- `Blocked`
- `Cancelled`

`Blocked by` is represented by `Blocked` + blocker metadata/reason.

## Data Model (MySQL / oxongames)
Core tables:
- `profiles`
- `games`
- `tasks`
- `marketing_metrics`
- `task_events`

Required metric fields:
- `cpi`
- `firebase_d1`
- `firebase_d7`
- `firebase_d30`
- `ganalytics_d1`
- `ganalytics_d7`
- `ganalytics_d30`
- `firebase_playtime`
- `ganalytics_playtime`
- `ltv`

## Web/Admin Scope (First Priority)
- Login screen
- Role-protected layout/routes
- Games CRUD
- Tasks CRUD + kanban/list
- User/profile management
- Marketing metrics editor
- Productivity dashboard
- CSV/XLSX export (`game name`, `CPI`, `D1`, `LTV`)

## Mobile Scope (Second Priority)
Read-only Expo app pages:
1. Games overview
2. Doing tasks
3. Games metrics table
4. Productivity

Rules:
- No create/edit/delete/approve actions.
- Turkish UI copy.
- English game status labels stay unchanged.
- Expo development must support `expo start --tunnel`.

## Implementation Phases
1. Workspace scaffold
- Configure workspace and TypeScript base config.
- Create apps/packages structure.
- Install latest stable Next.js, React, Expo, and supporting libs.

2. Database foundation (XAMPP)
- Create schema SQL for `oxongames`.
- Add constraints/indexes.
- Add migration and seed strategy.
- Add typed DB helper layer.

3. Shared package
- Add centralized constants/types/permission helpers.
- Integrate into admin and mobile.

4. Admin app delivery (primary)
- Implement all mutation workflows and dashboards.
- Enforce role protection in UI and backend/API.

5. Mobile app delivery
- Implement read-only pages.
- Connect to same data source through safe read APIs.
- Validate tunnel flow on device.

6. QA and verification
- Run `typecheck`, `lint`, `build`.
- Verify role restrictions and read-only behavior.
- Verify export and productivity calculations.

## Validation Checklist
- Unauthenticated access blocked.
- Non-admin roles cannot mutate.
- `admin` and `yagiz` can fully manage records.
- Games open behavior changes by status.
- Doing page includes only `Doing` tasks.
- Productivity excludes `Cancelled` and unresolved `Blocked` tasks.
- Export contains game name, CPI, D1, LTV.
- Mobile has no mutation controls.
- Admin works on desktop.
- Expo tunnel works on real device preview.

## Environment Notes
- Keep secrets in environment variables.
- Do not hardcode DB credentials.
- Document setup for XAMPP (`oxongames` DB), admin app, and Expo tunnel commands in README.

## Execution Tracker (Start Now)
Status legend:
- `DONE`: Completed and verified
- `IN PROGRESS`: Currently being implemented
- `TODO`: Next in queue

### Phase Checklist
1. `DONE` Workspace scaffold (monorepo + TypeScript + apps/packages structure)
2. `DONE` Database foundation (MySQL schema, indexes, constraints, seed path)
3. `DONE` Shared package source of truth (roles, statuses, metrics, helpers, types)
4. `IN PROGRESS` Admin panel hardening and UX polish
5. `TODO` Mobile read-only validation pass and UX polish
6. `TODO` QA and verification checklist completion

### MVP Scope (Strict)
For first release, focus only on:
1. `Güzel Kanban Panosu`
2. `Kolay Görev Atama`
3. `Etkili Yorumlaşma`

Everything else is deferred after MVP validation:
- Advanced reporting
- Calendar-heavy planning
- Extra dashboard widgets
- Non-essential management screens

### Delivery Queue (Ordered, MVP First)
1. Kanban interaction parity (drag/drop + status updates) - `DONE`
2. Task assignment flow hardening (quick assign, clear assignee visibility) - `IN PROGRESS`
3. Task comment system (thread-like comments per task) - `TODO`
4. Lightweight overview only (minimal metrics, no overload) - `TODO`
5. Permission bypass tests (API-level write rejection for non-mutators) - `TODO`
6. Full checks (`typecheck`, `lint`, `build`) and bugfixes - `TODO`
7. MVP manual verification and sign-off - `TODO`

### UX Guardrails (Game Studio Friendly)
- Keep interface simple and fast.
- Keep all user-facing copy Turkish.
- Prioritize “what needs action now” over dense analytics.
- Avoid deep menu trees and unnecessary settings.
