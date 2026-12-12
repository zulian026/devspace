# DevSpace

**Everything developers need, in one workspace.**

DevSpace is a planned open-source web application for individual developers to organize software projects, code snippets, and technical notes and use common developer utilities from the same workspace.

DevSpace provides a responsive workspace shell, module preview pages, and browser-local appearance preferences. The project owner approved the Milestone 2 technical foundation for Milestone 3. The project owner verified authentication, profile editing and cross-account RLS isolation on the hosted development project. The closure audit records independent local checks and separate Milestone 2 visual follow-up. Milestone 4.0 adds the workspace and project database foundation. Both migration suites pass in isolated PostgreSQL. The linked Supabase catalog and generated schema types are verified. The hosted two-account Data API and cleanup checks passed, completing Milestone 4.0. Milestone 4.1 adds Supabase-backed workspace onboarding, selection, settings and deletion. Signed-in Chromium verification passed after remediation. Milestone 4.2 implements workspace-scoped project management, including search, status filtering, editing, archival and confirmed deletion. See [project status](docs/PROJECT_STATUS.md).

## Local development

Use Node.js 26.13.0 (the version in `.node-version`) and pnpm 12.16.1 (the version in `package.json`). Use a writable Git worktree and a network path to the npm registry for the first install.

From a checkout containing `pnpm-lock.yaml`, install and start the app:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The existing lockfile was verified in the project root using an offline pnpm store containing the locked packages. Complete the [Supabase development setup](docs/SUPABASE_SETUP.md) to sign in and open protected pages.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Vite development server |
| `pnpm build` | Build static production assets into `dist/` |
| `pnpm preview` | Serve an existing production build locally |
| `pnpm typecheck` | Check TypeScript independently of the build |
| `pnpm lint` | Run ESLint and fail on warnings |
| `pnpm format` / `pnpm format:check` | Format source and configuration, or check formatting without writing |
| `pnpm test` / `pnpm test:watch` | Run the automated tests once or in watch mode |
| `pnpm check` | Run formatting, lint, types, tests and production build |

## Environment

Set the development Supabase API origin and publishable key in `.env.local`. Both are public build-time values. Without valid configuration the app shows a setup screen. See [.env.example](.env.example) and the [environment conventions](docs/SECURITY.md#environment-configuration).

## Project documentation

| Document | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Repository workflow and engineering rules |
| [Development workflow](docs/AGENT_WORKFLOW.md) | Codex responsibilities, independent review, and owner approvals |
| [Product requirements](docs/PRODUCT_REQUIREMENTS.md) | Users, workflows, and release scope |
| [Authentication](docs/AUTHENTICATION.md) | Session, routes, profile and RLS |
| [Supabase setup](docs/SUPABASE_SETUP.md) | Development configuration and verification |
| [Architecture](docs/ARCHITECTURE.md) | System, data flow, routing, and state |
| [Technology stack](docs/TECH_STACK.md) | Adoption timing and dependency trade-offs |
| [Database design](docs/DATABASE_DESIGN.md) | Conceptual schema, ownership, and deletion |
| [Workspace management](docs/WORKSPACE_MANAGEMENT.md) | Routes, account cache, workspace operations and verification |
| [Workspace and project data model](docs/WORKSPACE_PROJECT_DATA_MODEL.md) | Implemented schema, authorization, ordering, and verification |
| [Design direction](docs/DESIGN_DIRECTION.md) | Layout, themes, interaction, and accessibility |
| [Design system](docs/DESIGN_SYSTEM.md) | Implemented tokens, primitives, theme, and shell conventions |
| [Development roadmap](docs/DEVELOPMENT_ROADMAP.md) | Milestones, dependencies, and acceptance gates |
| [Project structure](docs/PROJECT_STRUCTURE.md) | Proposed directories and import boundaries |
| [Security](docs/SECURITY.md) | Threats, controls, and integration gates |
| [Testing strategy](docs/TESTING_STRATEGY.md) | Test layers, fixtures, and release evidence |
| [Coding standards](docs/CODING_STANDARDS.md) | TypeScript, React, SQL, and review conventions |
| [Decision log](docs/DECISION_LOG.md) | Confirmed constraints and proposed decisions |
| [Project management](docs/PROJECT_MANAGEMENT.md) | Project workflows, scope and verification |
| [Project status](docs/PROJECT_STATUS.md) | Progress, risks, and next actions |
| [Milestone reports](docs/reports/) | Milestone deliverables, verification evidence, and closure assessments |
| [Milestone 4.2 report](docs/reports/MILESTONE_4.2_REPORT.md) | Project management acceptance evidence and GitHub publication plan |
