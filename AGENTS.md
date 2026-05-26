# AGENTS.md

## Mission
Build OxonGames as a TypeScript monorepo with:
- A **Next.js web/admin app first** (primary priority).
- An **Expo mobile app second** (read-only tracking).
- A **localhost XAMPP MySQL database (`oxongames`)** for local development.

This file is the execution guide for coding agents working in this repository.

## Non-Negotiable Product Rules
- Use **TypeScript** across all apps/packages.
- Build **web/admin first**, then mobile.
- Use **Next.js** for the website/admin panel.
- Use **Expo** for the mobile app and ensure **Expo tunnel** workflow is supported.
- Use **localhost XAMPP MySQL database** named `oxongames` in local development.
- The mobile app is read-only and must not expose create, edit, delete, approve, or admin screens.
- The admin panel is the only mutation interface.
- UI copy should be Turkish.
- Game/project status labels must stay English: `Killed`, `Developing`, `Phase 1`, `Phase 2`, `Phase 3`, `Phase 4`.
- Do not invent extra roles, statuses, task states, or marketing fields without explicit approval.

## Target Repository Structure
Create and maintain this structure:

```text
apps/
  mobile/        # Expo app, read-only tracking UI
  admin/         # Next.js admin panel
packages/
  shared/        # shared types, constants, role/status logic
  db             # database access layer, schema types, query helpers
plan.md
AGENTS.md
```

## Shared Source of Truth
Centralize these definitions in `packages/shared` and import them from both apps:
- User roles.
- Game statuses.
- Task statuses.
- Marketing metric field names.
- Permission helpers.
- Shared TypeScript types.

Never duplicate role/status string arrays inside `apps/mobile` or `apps/admin`.

## Roles
Supported roles are exactly:
- `admin`: full access.
- `yagiz`: full management access for the shared Yaðýz/Görkem privileged role.
- `observer`: read-only access to everything.
- `developer`: read-only app access and task assignee identity.
- `game_designer`: read-only app access and task assignee identity.
- `artist`: read-only app access and task assignee identity.

Only `admin` and `yagiz` can mutate data.

## Statuses
Game statuses are exactly:
- `Killed`
- `Developing`
- `Phase 1`
- `Phase 2`
- `Phase 3`
- `Phase 4`

Task statuses are exactly:
- `To Do`
- `Doing`
- `Done`
- `Approved`
- `Blocked`
- `Cancelled`

`Blocked by` must be modeled as `Blocked` status plus blocker metadata/reason, not as a separate status.

## Local Database Model (XAMPP / MySQL)
Use local MySQL database: `oxongames`.

Implement these core tables:
- `profiles`: user profile, display name, role, active state.
- `games`: game/project records and current status.
- `tasks`: task cards assigned to a game and person.
- `marketing_metrics`: metrics per game.
- `task_events`: status/deadline history used for audit and productivity calculations.

Required marketing fields:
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

## Permission Enforcement
Enforce permissions twice:
- Database/API level: unauthorized writes must be rejected.
- UI level: non-admin roles must not see mutation controls.

Expected behavior:
- Unauthenticated users cannot access protected data.
- `admin` and `yagiz` can create, update, delete, approve, and manage records.
- `observer`, `developer`, `game_designer`, and `artist` can read but cannot mutate.

## Mobile App Requirements
The Expo app must have four main pages:

1. Games overview
   - Show game names and current status.
   - If a game is `Developing`, open remaining active tasks.
   - If a game is `Killed`, `Phase 1`, `Phase 2`, `Phase 3`, or `Phase 4`, open marketing metrics.

2. Doing tasks
   - Show every task currently in `Doing`.
   - Include person, role, game, deadline, and estimated duration.

3. Games metrics table
   - Show game name, CPI, D1, and LTV.
   - This page is visual/read-only in mobile.

4. Productivity
   - Show each person's deadline success percentage.
   - Formula: completed-on-time tasks / completed tasks with deadline * 100.
   - Exclude `Cancelled` tasks.
   - Exclude unresolved `Blocked` tasks until they become completed or cancelled.

## Admin Panel Requirements
The Next.js admin panel must include:
- Login screen.
- Role-protected layout.
- Games CRUD.
- Task CRUD with list and kanban-style status columns.
- User/profile management.
- Marketing metrics editor.
- Productivity dashboard.
- CSV/XLSX export for game name, CPI, D1, and LTV.

Admin panel writes must be available only to `admin` and `yagiz`.

## Implementation Phases (Web First)
Follow `plan.md` and implement in this order:

1. Scaffold workspace
   - Initialize package manager/workspace config.
   - Create `apps/admin`, `apps/mobile`, `packages/shared`, `packages/db`.
   - Add shared TypeScript config.

2. Database foundation (XAMPP MySQL)
   - Create SQL schema, indexes, constraints.
   - Add migration scripts and seed/dev notes.
   - Add typed DB helpers in TypeScript.

3. Shared package
   - Add roles, statuses, metric keys, permission helpers, and shared types.
   - Apps must import from here.

4. Admin panel (priority)
   - Implement login, protected routes, CRUD screens, task board/list, metrics editor, user management, productivity, and export.

5. Mobile app
   - Implement read-only navigation and the four required pages.
   - Do not add mutation UI.
   - Ensure Expo tunnel start command is documented.

6. QA and verification
   - Run typecheck/lint/build for all available packages.
   - Verify permission and read-only behavior manually where automated tests are not available.

## Testing Checklist
Before considering implementation complete, verify:
- Unauthenticated users cannot access app/admin data.
- Non-admin roles cannot write through UI.
- Backend/API blocks non-admin writes even if UI is bypassed.
- `admin` and `yagiz` can manage all records.
- Game tap/open behavior changes correctly by game status.
- Doing page shows only `Doing` tasks.
- Productivity excludes cancelled and unresolved blocked tasks.
- Metrics export includes game name, CPI, D1, and LTV.
- Mobile app has no mutation screens or mutation controls.
- Admin panel works in desktop browser.
- Expo app runs with tunnel in development preview.

## Engineering Rules
- Inspect current files before editing.
- Keep changes small and coherent by phase.
- Prefer TypeScript everywhere.
- Use latest stable SDKs/packages where possible; document version decisions.
- Prefer simple, maintainable UI over over-engineered abstractions.
- Keep Turkish user-facing copy consistent.
- Keep role/status/metric constants in shared package only.
- Do not hardcode database credentials in source files.
- Use environment variables for database connection and app secrets.
- Document setup commands and environment requirements in README files.
- After each major phase, run relevant checks and record failures clearly.