# DevSpace repository instructions

DevSpace is a production-oriented personal workspace for developers. Before implementing a feature, read this file, [project status](docs/PROJECT_STATUS.md), the active milestone in the [roadmap](docs/DEVELOPMENT_ROADMAP.md), and the relevant [product](docs/PRODUCT_REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md), [security](docs/SECURITY.md), and [testing](docs/TESTING_STRATEGY.md) sections. Consult the corresponding database, design, stack, and coding documents when changing those areas.

## Boundaries and conventions

- Keep features organized by capability. Compose routes and providers in the app layer. Import another feature through its public entry only. Keep shared code domain-neutral.
- Use strict TypeScript, semantic HTML, accessible keyboard interactions, and predictable loading, empty, error, and success states. Follow [coding standards](docs/CODING_STANDARDS.md).
- Keep server data in TanStack Query, identity in the auth adapter, navigation and filters in the URL where appropriate, drafts in local state, and cross-route client-only state in Zustand only when justified.
- Follow the [design direction](docs/DESIGN_DIRECTION.md) and reuse [design system](docs/DESIGN_SYSTEM.md) tokens and primitives. Keep layouts compact, content-first, and consistent in both themes. Provide keyboard equivalents for pointer-only gestures and visible focus.
- Add a dependency in the milestone that needs it. Record its purpose, alternatives, license, and runtime footprint. Next.js, shadcn/ui, and heavy animation libraries require explicit owner approval. Preserve the pnpm lockfile once it exists.

## Security and data

- Treat the browser as untrusted. Enforce ownership, workspace relationship integrity, and permissions in PostgreSQL through constraints, grants, and RLS. Add schema changes as versioned migrations and keep generated types in sync. Test authorization with distinct users and an anonymous client.
- Keep privileged keys server-only. Validate external input, render untrusted content safely, and exclude sensitive values from logs, URLs, analytics, and fixtures. Developer utility payloads stay local unless the user explicitly consents to transmission.
- Prohibited practices include bypassing RLS for feature convenience, executing user code, rendering arbitrary user HTML, adding unstated external telemetry, and mixing production credentials with local or preview environments.

## Milestone workflow

1. Check the current working tree and preserve user changes. Identify the active milestone, prerequisites, and acceptance criteria before editing. Milestones 3, 4.0, and 4.1 are complete. Milestone 4.2 is ready for owner review. Read the [project boundary](docs/PROJECT_MANAGEMENT.md) before changing project routes, mutations, or cache keys. Milestone 4.3 requires separate explicit owner approval to start. Find the Milestone 2 visual verification record in project status. Read the [auth boundary](docs/AUTHENTICATION.md) before changing identity or profile code.
2. Make focused changes through normal entry points. Preserve existing behavior and stored data unless the approved requirements change them. Review downstream callers, backward compatibility, and failure or retry behavior before refactoring.
3. Use the pinned Node.js and pnpm versions. Run `pnpm install --frozen-lockfile` and `pnpm check` when the lockfile and dependencies are available, plus the applicable milestone-specific checks. Use regression coverage for changed behavior and negative cases for trust boundaries. Record actual results and any checks still outstanding.
4. Update affected docs and keep [project status](docs/PROJECT_STATUS.md) current. Record proposed decisions and owner-approved changes in the [decision log](docs/DECISION_LOG.md). Save milestone reports in [docs/reports/](docs/reports/).

Work is done when the active milestone's deliverables and acceptance criteria are met, applicable checks have evidence, scope and security have been reviewed, and the next milestone remains gated by its documented prerequisites.

## Ownership and approvals

- Codex is the sole implementation and verification agent. Codex handles debugging, UI/UX and accessibility review, security review, testing, and documentation. ChatGPT can provide additional independent repository review through the GitHub integration.
- The project owner approves scope and major architectural decisions. Obtain explicit owner approval before committing, pushing, merging, performing destructive operations, or starting another milestone.
- Follow the [development workflow](docs/AGENT_WORKFLOW.md) for milestone verification, reporting, and approval boundaries.
