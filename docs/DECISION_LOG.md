# Decision log

Confirmed entries restate the owner brief. Proposed entries are reversible planning defaults and have confirmation gates. Record owner decisions by changing status with dated evidence. Supersede an accepted decision with a linked entry if the architecture changes.

## Confirmed constraints

- **C01** — Individual developers and personal ownership are the MVP audience. Team collaboration is outside the initial release.
- **C02** — M0–M7 define MVP scope. The API client and GitHub integration are post-MVP. The owner approves the start of M1 explicitly.
- **C03** — Use the preferred stack as the baseline, with strict TypeScript, RLS, migrations and staged dependency adoption. Next.js, shadcn/ui and heavy animation libraries require explicit approval.
- **C04** — M0 is documentation-only. Use local browser processing where possible and require explicit consent before transmitting sensitive utility input.
- **C05** — Technical documentation and code identifiers are in English. Use an original, accessible, desktop-first design supporting light and dark themes.

## Proposed decisions

| ID | Context and proposal | Alternatives and consequences | Confirmation |
| --- | --- | --- | --- |
| D01 | Use one feature-based React/Vite SPA with direct Supabase Data API access and RLS. | A custom backend centralizes policy but adds infrastructure and duplicated contracts. A server-rendered frontend adds little for private workspace routes. Direct access makes database policy coverage and provider coupling important. | M1 validate foundation; M3–4 verify access model and database role tests. |
| D02 | Model personal ownership on each workspace and carry scope in resource and relationship keys. Use physical cascades with selective detachment. | Membership tables or soft deletion anticipate sharing and recovery at higher policy cost. Composite keys add migration work but enforce relationship scope independently of the UI. | M3–4 confirm account retention expectations and prove cascade behavior. |
| D03 | Start with verified email/password and Supabase-managed browser sessions. | Magic links reduce password handling but rely on email for each login. A server session boundary reduces browser token exposure and adds deployment complexity. | M3 confirm sign-in method, browser storage, expiry, reset and email delivery. |
| D04 | Use fixed task/project statuses, project-scoped labels, flat note/snippet folders, and status-derived progress. | Custom workflows, nested folders and manual Kanban ordering increase validation and interaction cost. Fixed values are a smaller first release and require a migration if later generalized. | M4–6 confirm workflow fit. A workspace has a default list/board view. |
| D05 | Use scoped literal substring search with pagination for snippets and notes. Global search, recents and command palette begin at M10. | Full-text indexing and cross-module search carry early cost. Scoped substring match can become expensive with large collections and needs query review. | M5–6 review search fixtures and explain plans. |
| D06 | Use revision-aware note autosave and in-memory drafts. | Last-write-wins can silently drop edits. Offline drafts add privacy and sync complexity. Abrupt browser closure can lose unsaved changes. | M6 test concurrent edits, route exit and save failures. |
| D07 | Start with browser-local utilities and the proposed initial formats in the product requirements. Explore a browser-only API client with a separate security gate for any restricted proxy. Evaluate a GitHub App before selecting credentials. | Proxy support extends reach with substantial egress and isolation cost. A GitHub OAuth app is another option subject to a least-privilege comparison. | M7 verify local processing. M8–9 resolve transport, credential and permission design. |
| D08 | Treat M11–12 as release gates for the selected feature set, including an MVP-only release if the owner prioritizes it. | Requiring M8–10 before a production MVP would delay learning and couple release to integration risk. | Owner selects release contents and timing before M11. |
| D09 | Use the supplied workspace root as the project root and defer license selection, Git checkout recovery and toolchain pins to the M1 gate. | A nested directory adds an extra project root. The initial Milestone 0 environment exposed an empty `.git` directory. The root later became a valid repository, as recorded in D18. | Confirm checkout access and distribution decisions before publishing. |
| D10 | Use system/light/dark preferences, ephemeral tool state, and gradual editor and shared state adoption. | Persistent drafts and unconditional package adoption add privacy and maintenance costs. Editor fallback and lazy loading incur testing effort. | M2 confirms theme and state needs; M5–6 verify editor accessibility, CSP and bundle cost. |

## Milestone 1 implementation decisions

| ID | Decision and reasoning | Evidence or outstanding work |
| --- | --- | --- |
| D11 | Keep the standalone project in the supplied root. Initialize a new repository on `main` once its metadata path is writable. The parent directory is outside any discovered Git worktree. | Both standard and template-free `git init --initial-branch=main` failed against the read-only empty `.git` mount. Existing metadata and documentation were preserved. A separate temporary repository confirmed the intended branch and ignore behavior. |
| D12 | Pin Node.js 26.13.0 and pnpm 12.16.1 to align CI and local development. Use exact direct package versions, ESLint 9 with compatible plugins, and TypeScript 5.9 for its supported lint parser range. | See [technology stack](TECH_STACK.md). Milestone 1.1 verified the existing lockfile and installed exact packages offline in the real project root. |
| D13 | Keep `src/main.tsx` as the sole browser entry and put the foundation component under `src/app/`. Use relative imports and create feature directories when needed. | No runtime additions beyond React and React DOM. The approval brief's example tree is illustrative and the implemented layout follows the approved app-layer boundary. |
| D14 | Check app code, tests and Vite config with strict TS and bundler resolution. Skip dependency declaration checks and keep app checks independent of transpilation. Use separate ESLint and Prettier checks. | TypeScript passed in the temporary validation copy. Prettier passed using the same installed tool version from the editor distribution. |
| D15 | Use Vitest in Node with React DOM static markup to test the actual confirmation component with no extra test dependencies. | One test passed in the temporary validation copy. Browser validation remains separate. |
| D16 | Use official GitHub Actions majors, a read-only checkout without persisted credentials, pnpm store caching, frozen installs and the local `pnpm check` gate. | Workflow configuration is local. Hosted execution requires a GitHub checkout and generated lockfile and has not occurred. |
| D17 | Continue independent foundation work after Git initialization was blocked. Use an isolated cache-based tree for partial verification. | Completion still requires verification against a real Git checkout and project lockfile. This changes execution order, while the milestone acceptance criteria and later product boundaries still apply. |

## Milestone 1.1 recovery decisions

| ID | Decision and reasoning | Evidence or outstanding work |
| --- | --- | --- |
| D18 | Preserve the Git repository on `main` and pnpm lockfile already present at the start of recovery. | Verified the actual worktree and ignore rules. The branch is unborn and no remote is configured. The lockfile checksum remained unchanged. |
| D19 | Reuse only the exact locked packages from the local pnpm store. Use a writable temporary store copy and pnpm's copy mode because the sandbox prevents hard links from the user store to the workspace. | pnpm installed 189 packages in the actual project root with offline and frozen settings. A repeat frozen install and the complete root quality gate passed. No dependency pins, source files or lint rules changed. |
| D20 | Keep Milestone 1 open pending actual runtime evidence. | Dev and preview failed at loopback bind, and Chromium failed at startup. Registry advisory audit and hosted CI evidence remain outstanding. |

## Milestone 1 closure record

| ID | Decision and reasoning | Evidence or outstanding work |
| --- | --- | --- |
| D21 | Close Milestone 1 after project-owner-confirmed manual runtime verification resolves the gate recorded in D20. Preserve the application, dependencies and architecture. | M1.1 verified the actual root, frozen install and full quality gate. The owner confirmed development startup, browser rendering, page content, CSS, console and external-request checks, and production build and preview. The separate registry vulnerability audit remains outstanding due to DNS failure. Hosted CI and license selection remain deferred. Milestone 2 awaits explicit owner approval. |

## Milestone 2 design and recovery decisions

| ID | Decision and reasoning | Evidence or outstanding work |
| --- | --- | --- |
| D22 | Use CSS-first Tailwind tokens, CSS color-scheme and one React theme context. | CSS resolves system updates without JS listeners. Explicit preferences have one storage key. The pre-paint bootstrap requires a CSP hash or nonce when deployment headers are added. |
| D23 | Keep the preview routes usable through a bounded History API adapter while React Router is unavailable. | Router resolution is blocked by registry DNS and the package is absent from the cache. This was a temporary decision. D25 records the completed replacement. |
| D24 | Use an in-flow navigation disclosure below 56 rem. | It avoids modal semantics and supports keyboard focus on opening, restoration on Escape and main content focus on navigation. Browser behavior still requires verification. |

## Milestone 2.1 routing completion

| ID | Decision and reasoning | Evidence or outstanding work |
| --- | --- | --- |
| D25 | Replace the D23 History API adapter with the approved declarative React Router setup. | React Router 8.5.3 was present in the manifest, lockfile and installation. `BrowserRouter`, `Routes`, `Route`, `Outlet`, `Link` and `NavLink` replace the adapter files. Root frozen installation and `pnpm check` passed. Live rendering and visual review remain with the project owner. |


## Milestone 2 reference adaptation

The owner-provided dashboard image informs the desktop frame, compact initial navigation, and asymmetric panel composition. DevSpace uses its existing Projects preview, module directory, and Appearance settings in those regions. Mobile retains the existing disclosure and uses a single-column layout below 48 rem.


## Milestone 2 viewport layout

Owner feedback supersedes the centered frame treatment. DevSpace fills the browser viewport with the navigation rail integrated into the shell. The module directory shares one perimeter, and Projects and Appearance use compact links underneath.

## Milestone 3 — Authentication and profile baseline

- **Owner authorization.** The brief approves Milestone 3 on the verified React Router foundation and permits carrying forward open Milestone 2 visual checks. This records authorization and does not establish browser evidence.
- **Client-only auth.** Adopt one typed Supabase browser client with SDK-managed persistence and refresh, PKCE and manual callback exchange. React receives identity and synchronous SDK events. The callback obtains recovery intent from the SDK event. Use exact redirect allowlists and the same browser origin for email links.
- **Profile scope.** The milestone brief narrows the roadmap to authentication and profile management. The only migration supplies private profiles with explicit grants. `user_preferences` remains planned and the current theme preference stays browser-local. Local sign-out clears account state and preserves the theme.
- **Tooling.** Install Supabase JS 2.120.0 and Zod 4.6.7 at exact pins. Native forms keep React Hook Form unnecessary. The in-app browser covered guest rendering and the available production preview. No authorized database target or local database tooling was available, so live end-to-end automation and generated database types remain open. The schema-derived provisional type and matching SQL policy suite are checked into the working tree for review.
- **Evidence.** Live confirmation, recovery, RLS and authenticated visual behavior require the separately documented development validation. [Setup](SUPABASE_SETUP.md) · [Project status](PROJECT_STATUS.md).

## Milestone 3 closure audit

- **Owner evidence.** The owner confirmed the hosted development setup and all 20 setup and manual verification items. The audit distinguishes that confirmation from local agent-executed tests and SQL source review.
- **Browser configuration.** Validate both Supabase settings before Vite exposes them and disable implicit environment exposure. Use the existing setup screen when configuration is invalid or absent.
- **Schema and tooling.** Preserve the applied migration and owner-generated schema. Normalize the generated file formatting for the quality gate. Record the owner-installed Supabase CLI 3.5.0 as development tooling.
- **Previous milestone and next step.** Carry the exact remaining Milestone 2 visual matrix as its own acceptance item. Milestone 4 remains gated on explicit owner authorization.

## Milestone 4.0 decisions

- **Scope and identity.** Follow the confirmed personal ownership model and table names. Store the owner only on the workspace, with composite keys for descendant integrity and an authenticated database default. No resources are auto-created at signup.
- **Status and ordering.** Use constrained text with the approved fixed status and priority values. Use nonnegative task positions and deterministic ties, retaining chronological order as a separate list option. Defer reorder orchestration to M4.4.
- **Deletion and audit fields.** Use PostgreSQL 15+ column-specific milestone detachment. Keep physical cascades and protect managed fields by column grants. Reuse the existing invoker timestamp trigger; no change to applied SQL.
- **Verification.** The PostgreSQL WASM QA runner was isolated from the repository and hosted project. The app retains all existing dependency pins. The linked schema verification and hosted Data API evidence are recorded below. [Milestone status](PROJECT_STATUS.md)

## Milestone 4.0 hosted verification decisions

- **Metadata access.** Use CLI read-only transaction mode for the linked catalog. The CLI reports the main branch as `production`; metadata inspection requires no approval of changes to that branch.
- **Generated provenance.** Compare formatted CLI output from the linked Supabase schema with the working tree. The current definitions match, so preserve the file.
- **Integration gate.** Keep write verification separate and opt-in. The runner uses two disposable verified accounts and per-run fixtures. The final independent hosted run exited 0, covering anonymous denial, two-account CRUD and isolation, scope integrity, immutable fields, cascades and fixture cleanup. Close M4.0 on this evidence together with the verified catalog, generated types, 123 isolated pgTAP checks and 30 passing application tests. M4.1 requires separate approval. [Project status](PROJECT_STATUS.md)

## Milestone 4.1 decisions

- Validate the active workspace against the existing account collection. Use explicit workspace routes, with a last-accessible UUID and creation-ordered fallback for root navigation. Keep global settings and utilities outside the workspace route.
- Use one non-persistent QueryClient per authenticated identity with exact workspace-list invalidation. Bind each write to the originating session and require a returned row or ID before reporting success.
- Use native disclosure links for switching and a dedicated typed-confirmation route for deletion. Store the preferred task view while its UI behavior remains scheduled for M4.4.
- Load the signed-in app branch and workspace form pages separately. The entry remains above Vite's chunk warning and that threshold is unchanged. The hosted service check, component tests and guest browser check are distinct evidence. [Workspace management](WORKSPACE_MANAGEMENT.md)

## Milestone 4.1 remediation decisions

- Preserve allowlisted login destinations for fresh guest visits. Clear the previous session's destination when the auth adapter observes sign-out. Keep workspace access and the generic unavailable screen governed by the current account's workspace collection and database policies.
- Let the workspace route observe confirmed deletion in its account-scoped mutation cache. Match the originating history entry and workspace so a late completion cannot redirect a different page or identity. Resolve the post-delete destination through the existing workspace entry route.
- Keep Workspace settings as the second overview shortcut and retain global Appearance settings. The owner approved remediation, applying the reviewed UI hunks without a Git merge, and rerunning the browser and RLS checks on the development environment with disposable fixtures only. [Verification record](PROJECT_STATUS.md#m41-remediation-and-re-verification)
- The owner accepted the remediation and approved formal M4.1 closure pending the final repository checks. Approval of the checkpoint plan, child worktree cleanup, and M4.2 start are separate decisions. [Closure record](PROJECT_STATUS.md#m41-closure-and-checkpoint-audit)

## Milestone 4.2 decisions

- Reuse the deployed projects schema, status values and RLS. Restore chooses an explicit non-archived status. Permanent deletion uses the existing cascade.
- Keep search local for privacy and place normalized status and sort in the URL. Read bounded database pages until exhausted so workspace search remains complete at the current scale.
- Preserve account-scoped QueryClient disposal. Bind mutations to the initiating identity and workspace, and scope delete navigation to its route entry.
- Keep the feature lazy under the workspace guard and preserve the shell, authentication flow, schema and dependencies. [Project management](PROJECT_MANAGEMENT.md)
- Keep destructive confirmation on its own route. This preserves the existing workspace pattern for detail, cancellation, recovery and focus without introducing a modal.

## Development workflow update — 2026-12-12

The project owner retired Orca and Antigravity from the active workflow. Codex owns implementation, debugging, UI/UX and accessibility review, security review, testing, and documentation. ChatGPT provides additional independent repository review through the GitHub integration. The project owner retains explicit approval for commits, pushes, merges, destructive operations, and milestone transitions.

The approved architecture, coding and security standards, and quality gates carry forward. Preserve previous milestone evidence and continue M4.2 from its existing implementation and verification results. Store milestone reports in [docs/reports/](reports/). [Development workflow](AGENT_WORKFLOW.md)
