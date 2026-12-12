# Development roadmap

M0–M7 define MVP product scope. M8–M10 add post-MVP functionality. M11–M12 harden and release the selected scope. If the owner prioritizes an MVP-only release, run M11 and M12 against M1–M7 without making M8–M10 prerequisites. Every milestone closes with its applicable verification evidence, updated documentation and status, and a record of open decisions. Dependencies below refer to capabilities needed before starting the corresponding work.

## Milestone 0 — Product Discovery & Architecture

- **Objective** — Establish a decision-ready baseline for a production-quality personal developer workspace.
- **Scope** — Product discovery, architecture, schema concepts, design, delivery and governance documentation.
- **Deliverables** — Root README and AGENTS plus the twelve documents listed in the README.
- **Dependencies** — Product brief and initial workspace inspection.
- **Acceptance criteria** — All 14 files exist, local links resolve, all 13 milestones have the required planning fields, and the MVP model and security controls trace to requirements. The file inventory contains documentation only.
- **Testing requirements** — Verify file scope, links, document consistency, ER relationships and roadmap coverage. Record any tooling limitations.
- **Security considerations** — Identify ownership, secret boundaries, rendering risk and integration review gates.
- **Definition of done** — Review the written baseline, record validation and unresolved decisions, and await owner approval for M1.

## Milestone 1 — Project Foundation

- **Objective** — Establish a reproducible development and CI baseline.
- **Scope** — Vite React SPA foundation, strict TypeScript and pnpm.
- **Deliverables** — Minimal application entry, pinned toolchain, lockfile, CI checks and setup instructions.
- **Dependencies** — Completed M0 and explicit project owner approval. Usable version-control checkout for CI setup.
- **Acceptance criteria** — From a clean checkout, frozen install, typecheck, lint, Vitest smoke check and production build succeed. Strict mode is enabled and the dev server serves the minimal entry.
- **Testing requirements** — Exercise each CI command from the documented setup.
- **Security considerations** — Review dependencies and workflow permissions. Keep secrets out of source and builds.
- **Definition of done** — Independent setup is reproducible and CI gates are recorded.

## Milestone 2 — UI Foundation & Design System

- **Objective** — Establish a consistent and accessible application shell.
- **Scope** — Semantic tokens, themes, routing, shell, navigation and core interaction primitives.
- **Deliverables** — React Router layout, responsive navigation, initial loading/empty/error states, basic dialogs and theme controls.
- **Dependencies** — M1 foundation and design direction.
- **Acceptance criteria** — Shell navigation and dialogs are operable by keyboard with focus return. Light and dark themes meet contrast checks. Layout is usable at 320 CSS pixels and desktop width, with deliberate overflow for wide content.
- **Testing requirements** — Component interactions, manual keyboard and responsive checks and a contrast pass in both themes.
- **Security considerations** — Keep theme persistence limited to non-sensitive preferences and plan CSP-compatible asset loading.
- **Definition of done** — Shell and primitives are documented with tested route and theme behavior.

## Milestone 3 — Authentication & User Management

- **Objective** — Establish verified identity and session-aware application access.
- **Scope** — Auth, recovery, route guards, preference persistence and baseline policy testing.
- **Deliverables** — Auth adapter, screens and callbacks, preference migration and RLS, local fixtures and initial browser tests.
- **Dependencies** — M1 toolchain and M2 routing/shell.
- **Acceptance criteria** — A test user can register, verify, sign in, restore a session, reset a password and sign out. Protected deep links wait for auth resolution. Invalid return paths are rejected and other users cannot access the preference row.
- **Testing requirements** — Local Supabase and Playwright coverage of auth success, invalid and expired links, sign-out and identity change. Two-user and anonymous policy checks.
- **Security considerations** — Restrict callbacks, review browser-readable sessions and email abuse controls, clear private state, and keep privileged keys outside client builds.
- **Definition of done** — Auth flows and preference isolation have passing local integration evidence and setup documentation.

## Milestone 4 — Workspace & Project Management

- **Objective** — Let users organize personal workspaces and track project work.
- **Scope** — Workspace CRUD and switching, workspace settings, projects, task list and Kanban, milestones, priorities, labels, due dates and progress.
- **Deliverables** — Workspace and project routes, scoped Data API access, TanStack Query integration, schema and policies.
- **Dependencies** — M2 shell and M3 identity and migration baseline.
- **Acceptance criteria** — One user can create two workspaces, change their settings and switch without mixing results. A task changes status in both views by keyboard, filters respect the project scope, and progress reflects completed tasks. Deletion matches the documented cascade and cross-account operations have no effect.
- **Testing requirements** — Workflow and database tests for deep links, direct unauthorized access, scoped labels/milestones, cache isolation and cascade behavior.
- **Security considerations** — Enforce RLS at every exposed table, immutable ownership, and composite FKs.
- **Definition of done** — Workspace and project acceptance flows pass with migration and authorization evidence.

### Milestone 4 delivery sequence

| Sub-milestone | Scope and exit evidence |
| --- | --- |
| 4.0 Database & Data Architecture | Complete. Verified the schema, migration, generated types, SQL isolation, and hosted Data API behavior. |
| 4.1 Workspace Management | Complete with owner approval. Owner-scoped CRUD, explicit onboarding and identity-scoped caching passed the automated, hosted and signed-in browser verification gates. [Closure record](PROJECT_STATUS.md#m41-closure-and-checkpoint-audit) |
| 4.2 Project Management | Project CRUD, archive and restore, scoped navigation, and permission checks. See the [implementation and validation record](PROJECT_STATUS.md#milestone-42-project-management). |
| 4.3 Task Management | Scoped task CRUD, labels, calendar due dates and status/priority validation. |
| 4.4 Kanban & List View | Ordered list and board views with keyboard-equivalent task movement. Evaluate drag-and-drop tooling. |
| 4.5 Milestones & Progress Tracking | Milestone management and derived progress with an empty state. |
| 4.6 Integration, Security & QA | Integrated browser flows, security and performance review. Revisit route-level bundle splitting and query plans. |

Starting a subsequent sub-milestone requires project-owner approval.

## Milestone 5 — Code Snippet Manager

- **Objective** — Make reusable code easy to store, find and copy.
- **Scope** — CRUD, syntax highlighting, language, favorites, folders, tags, search and clipboard.
- **Deliverables** — Snippet views, scoped search, editor with plain-text fallback, and migrations/policies.
- **Dependencies** — M2 shell, M3 auth and M4 workspaces/data access.
- **Acceptance criteria** — A seeded snippet is found via search beyond the first list page with filters applied. Users can edit language, tags, favorite and folder, copy exact code, and delete a folder with its snippets retained. Other accounts cannot read or modify snippets.
- **Testing requirements** — Component and browser editor/clipboard flows, scoped links and search tests, worker and accessibility review.
- **Security considerations** — Treat code as inert text, keep payloads out of metrics, and verify editor CSP requirements.
- **Definition of done** — Snippet workflows and isolation pass and the editor choice has accessibility and bundle evidence.

## Milestone 6 — Notes & Documentation

- **Objective** — Support technical writing with reliable, safe Markdown authoring.
- **Scope** — Note CRUD, folders, scoped search, editing, preview and autosave.
- **Deliverables** — Note views, revision-aware writes, safe preview, schema and policies.
- **Dependencies** — M2 shell, M3 auth and M4 workspaces/data access. M5 editor findings inform evaluation.
- **Acceptance criteria** — Edits autosave and survive reload after saved status. Two concurrent editors produce a visible conflict without overwriting the other write and preserve the local draft. Search covers titles and bodies. Untrusted markup cannot execute or load passive external resources.
- **Testing requirements** — Unit and database tests for revisions, browser tests for network failure and route changes, safe rendering and cross-account checks.
- **Security considerations** — Disable raw HTML, constrain URLs and embeds, protect content in logs and assert RLS.
- **Definition of done** — Authoring, recovery, folder and isolation checks pass with rendering review evidence.

## Milestone 7 — Developer Utilities

- **Objective** — Complete the MVP with browser-local developer tools.
- **Scope** — JSON, Base64, UUID, JWT, URL, hashing, Unix timestamps and text comparison.
- **Deliverables** — Tool routes, local input/output, validation and documented limits.
- **Dependencies** — M2 shell and M3 protected routing. M4–M6 required for MVP scope completion.
- **Acceptance criteria** — All eight tool workflows pass valid and invalid fixtures; UUID generation uses browser cryptographic randomness, supported hashes and encodings have reference vectors, JWT output is marked unverified, and captured requests contain no payload.
- **Testing requirements** — Unit vectors, Unicode and malformed input, boundary sizes, browser workflows, clipboard and request observation.
- **Security considerations** — Keep inputs ephemeral, constrain resource use, avoid content telemetry, and render output as text.
- **Definition of done** — MVP feature scope is complete with evidence. Production release follows M11 and M12.

## Milestone 8 — API Testing Client

- **Objective** — Provide a safe HTTP request workflow for supported destinations.
- **Scope** — Methods, headers, query parameters, body, response, history, collections and environments. Perform transport and storage discovery before implementation.
- **Deliverables** — Transport decision and threat review, request/response views, and scoped persistence with credential rules for the approved design.
- **Dependencies** — M7 baseline, owner prioritization and the M8 gate in [Security](SECURITY.md).
- **Acceptance criteria** — Controlled endpoints demonstrate permitted requests, diagnostic CORS errors, bounded time/size behavior and inert responses. History and collections are isolated and exclude secrets by default. Any approved proxy passes destination and credential isolation tests.
- **Testing requirements** — Controlled endpoints and cross-origin fixtures, auth isolation, redaction and timeout tests. Use no production destinations or credentials.
- **Security considerations** — Resolve browser CORS, SSRF, egress limits, request isolation, secret storage and consent before implementation.
- **Definition of done** — Approved transport and credential model have passing evidence and constraints are documented. Keep the module pending if the review gate is unresolved.

## Milestone 9 — GitHub Integration

- **Objective** — Bring selected repository context and issue workflows into DevSpace.
- **Scope** — Connection, selected repositories, overview, activity and issue management.
- **Deliverables** — Integration decision, server token handling and repository/issue screens.
- **Dependencies** — MVP identity and workspace model, owner prioritization, M9 security review. Independent of M8.
- **Acceptance criteria** — A test installation lists permitted repositories and shows overview and activity. An authorized user can perform supported issue actions, while unselected repos remain inaccessible and revocation removes access.
- **Testing requirements** — Provider contract mocks and a controlled test installation. Verify callback mismatch, expiry, revocation and permission errors.
- **Security considerations** — Least privilege, server-only credentials, explicit mutation checks, redaction and webhook validation if used.
- **Definition of done** — Permission matrix and token lifecycle have verification evidence and disconnect behavior is documented.

## Milestone 10 — Productivity & Search

- **Objective** — Reduce navigation and retrieval time across workspace resources.
- **Scope** — Global search, command palette, expanded keyboard shortcuts, recent resources and additional preferences.
- **Deliverables** — Keyboard-first entry points, scoped search and private recent history.
- **Dependencies** — M2 shell and M4–M6 resource contracts. Integrate M8/M9 only if shipped and explicitly in scope.
- **Acceptance criteria** — A keyboard user opens the palette, finds a known supported resource and opens it. Workspace switching clears stale results, hidden resources never appear, and shortcut conflicts in editable fields are tested.
- **Testing requirements** — Scoped search and keyboard flows, manual screen-reader and focus checks, and a representative performance baseline.
- **Security considerations** — Apply RLS to search and recents, keep query text and history out of telemetry, and avoid exposing content across identities.
- **Definition of done** — Search scope and shortcut map are documented and navigation, privacy and performance checks have evidence.

## Milestone 11 — Quality Assurance & Security

- **Objective** — Verify the selected release scope against functional, accessibility, and security requirements.
- **Scope** — Cross-module regression, supported browsers, policy and dependency review, CSP, recovery and performance.
- **Deliverables** — Test evidence, prioritized defect/risk log, supported browser matrix and release recommendation.
- **Dependencies** — Implemented features in the proposed release, at minimum M1–M7 for an MVP release.
- **Acceptance criteria** — Required checks pass, release-blocking issues are resolved, and lower-priority exceptions have a documented owner and decision. RLS matrix, CSP, backup restore drill and critical keyboard flows are verified.
- **Testing requirements** — Full CI suite and a production-like rehearsal, a11y checks, query/bundle baselines and restore validation.
- **Security considerations** — Review environment separation, secrets, content redaction, dependencies and any shipped integration gates.
- **Definition of done** — Documented release readiness decision is based on recorded evidence.

## Milestone 12 — Production & Deployment

- **Objective** — Deploy and operate the approved release.
- **Scope** — Vercel hosting, production Supabase, migrations, release and rollback operations.
- **Deliverables** — Deployment configuration, operational runbook, backup and restore procedure and release notes.
- **Dependencies** — M11 sign-off for the chosen scope and owner authorization for production rollout.
- **Acceptance criteria** — Verify production deep links, headers, auth callbacks and a synthetic end-to-end workflow. Prove preview cannot access production credentials. Record a rollback rehearsal and check migration compatibility.
- **Testing requirements** — Pre-production rehearsal and post-release smoke checks with synthetic accounts, monitoring and rollback criteria.
- **Security considerations** — Minimize deploy credentials, isolate environments and restrict diagnostic, backup and incident access.
- **Definition of done** — Approved release is deployed, smoke checks pass, and operating owners and recovery instructions are recorded.
