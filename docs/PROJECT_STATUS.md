# Project status

| Item | Status |
| --- | --- |
| Current milestone | M4.2 Project Management is ready for owner review. GitHub publication awaits explicit approval. |
| Completed milestones | M0 Product Discovery & Architecture, M1 Project Foundation including M1.1, M3 Authentication & User Management, M4.0 Database & Data Architecture, M4.1 Workspace Management, and M4.2 Project Management. |
| Carried forward | The owner authorized M3 after verification of the M2 React Router foundation. The carried-forward authenticated shell checks were rerun in Chromium during M4.1 remediation. |
| Development workflow | Codex handles implementation and verification. ChatGPT provides additional independent review through the GitHub integration. See the [workflow](AGENT_WORKFLOW.md) and [milestone reports](reports/). |
| Pending milestones | M4.3 requires separate owner approval. Hosted CI and deployment CSP remain separate. |
| Implementation and release | The React shell, module previews, themes, Supabase-backed authentication adapter, profile UI and private profile migration are implemented. Workspace management and workspace-scoped project CRUD, settings and archive are available. Other product modules and deployment remain pending. |

## Architecture baseline

The proposed product uses a React/Vite SPA, Supabase-managed auth and PostgreSQL with RLS, feature-owned data access, TanStack Query for server state, selective shared client state, workspace-owned resources, and browser-local utilities. The implemented foundation now contains a single React entry, responsive shell, guarded module previews and a private profile data boundary. See [Decision log](DECISION_LOG.md) for technical choices and confirmation timing.

## Milestone 1.1 recovery evidence

All root command results below were measured at `/home/zyan/Projects/DevSpace` on CachyOS Linux with Node.js 26.13.0, pnpm 12.16.1, and Git 2.56.1.

| Check | Observed result |
| --- | --- |
| Git and ignore rules | `git status --short --branch` reported `No commits yet on main`. `git rev-parse` and `git worktree list` confirmed the standalone root. No remote was configured. Environment files, dependencies, builds, coverage and caches are ignored. `.env.example` and `pnpm-lock.yaml` are eligible for version control. |
| Lockfile and install | The project's pnpm lockfile existed before recovery. The sandbox's default store path fell back to an empty project store and the network attempt timed out on registry DNS errors. Using a writable copy of the exact pnpm store, an offline frozen install added 189 packages in the actual root and exited 0. The subsequent `pnpm install --frozen-lockfile` with the prefilled store and offline setting also exited 0, without changing the lockfile or resolving new versions. |
| Dependency inventory | All 15 direct versions match `package.json`. Ten installed direct peer relationships were checked against their package metadata. React and React DOM remain the two direct runtime dependencies, with scheduler transitive. |
| Formatter and linter | `pnpm format:check` and `pnpm lint` exited 0. ESLint effective configuration confirmed active React Hooks rules and `react-refresh/only-export-components`. |
| Typecheck, test, build and unified gate | `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm check` each exited 0. The Vitest smoke test passed 1/1. The build succeeded with 16 modules transformed and no build warnings. |
| Bundle baseline | JavaScript 219.18 kB (68.54 kB gzip), CSS 0.06 kB (0.08 kB gzip). Sizes match the provisional M1 baseline. The standalone build reported 260 ms. The quality-gate builds reported 255 ms and 240 ms. The prior isolated build took 219 ms. These are individual observations. |
| Dev server and preview | `pnpm dev --host 127.0.0.1 --port 5173 --strictPort` and `pnpm preview --host 127.0.0.1 --port 4173 --strictPort` each exited 1 with `listen EPERM`. Neither HTTP response was observed. |
| Browser in the sandbox | Chromium 158.0.8127.107 headless startup exited 133 with a permission error in Crashpad. The owner subsequently verified browser behavior outside the sandbox. |
| Security and audit | Source and build scan found no privileged credential markers or unexpected service endpoints. `pnpm audit --json` exited 1 with `ERR_PNPM_AUDIT_BAD_RESPONSE` due to registry DNS failure. This does not establish advisory status. |
| GitHub Actions | Workflow YAML, action references, triggers, permissions, toolchain sources, lockfile cache and quality commands were verified locally. Hosted CI was not executed. |

## Milestone 1 owner-confirmed manual runtime verification

The project owner manually verified the application in a browser outside the restricted Codex sandbox. The owner confirmed successful development server startup and rendering, the expected page title, heading and startup message, and successful CSS loading. The owner observed no application-related console errors or unexpected external application requests. The owner also confirmed that the production build succeeded and production preview rendered. This is owner-reported manual evidence. Automated browser verification in the sandbox remains unavailable.

## Milestone 1 closure

The existing M1.1 checks satisfy the Git, lockfile, frozen installation, complete quality gate, local CI review, dependency scope and security documentation criteria. The owner's confirmation satisfies the remaining development server, browser rendering and production preview criteria. The application source, dependency pins, tests, lockfile and architectural decisions are preserved.

## Milestone 2 validation

| Check | Evidence |
| --- | --- |
| Installation and package inventory | Offline `pnpm install --frozen-lockfile` exited 0 in the actual root with the exact local store and pnpm-generated lockfile. Tailwind 4.3.5 and Vite integration, Lucide React 1.87.0, React Testing Library 16.3.3, DOM Testing Library 10.4.2 and jsdom 26.1.0 were added. All previous direct pins were retained. |
| Format, lint, typecheck, tests, build and gate | `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm check` all exited 0. Vitest passed 11 tests in 3 files with a mix of Node and jsdom. |
| Size and timing | JavaScript 236.95 kB (74.52 kB gzip), CSS 15.09 kB (4.17 kB gzip). Standalone and gate builds reported 686 ms and 812 ms respectively. M1 measured 219.18 kB (68.54 kB gzip) JS, 0.06 kB (0.08 kB gzip) CSS and about 240–260 ms. The shell, theme behavior and named icons increase JS. Tailwind and semantic shell styles add the CSS. |
| Design and accessibility | The Impeccable CLI or standalone skill was unavailable. A manual source audit used the No Design Slops catalog and Vercel's Web Interface Guidelines. All 38 source-token contrast checks passed. Real visual checks are pending. |
| Browser, responsive and preview | Dev and preview each exited 1 with loopback `EPERM`. Chromium failed to start (exit 133) and Firefox headless failed to start (exit 139). Tailwind breakpoint rules and reflow were reviewed in source. Rendered layout at the seven requested sizes, especially 1366×768, actual browser focus and live color scheme changes remain unverified for M2. No screenshots are available. |
| Original routing implementation | M2 used a bounded History API adapter while React Router was unavailable. M2.1 removed the adapter. |
| Security and hosted CI | The advisory audit exited 1 due to registry DNS failure. The only new local storage key is `devspace.theme`. CI was not executed on GitHub and license selection remains deferred. |

## Milestone 2.1 routing validation

| Check | Evidence |
| --- | --- |
| Dependency and migration | Verified installed React Router 8.5.3 against the existing manifest, lockfile, and runtime requirements. Removed `src/app/RouteLink.tsx` and `src/app/route-path.ts`. Declarative routes use the existing shell, theme and CSS. |
| Frozen install and quality gate | `pnpm install --frozen-lockfile --offline --frozen-store` exited 0 in the project root using the existing local store. `pnpm test` and `pnpm check` exited 0. All 14 tests passed across three files, including Back/Forward and direct route variants in jsdom. |
| Bundle | JavaScript 273.97 kB (87.35 kB gzip), up 37.02 kB (12.83 kB gzip) from M2. CSS remains 15.09 kB (4.17 kB gzip). The quality-gate build took 1.32 s in this run. |
| Browser and accessibility | In jsdom, route changes preserve the existing document title, active-link announcement and focus behavior. Shell layout and theme styles were not modified. No dev server, production preview or browser was retried after the known sandbox failures. There is no owner-confirmed M2 browser evidence yet. |
| Dependency vulnerability audit | The registry hostname did not resolve in the shell. The audit was not retried and the last M2 failure remains the available evidence. |

## Milestone 2.1 visual polish

| Check | Evidence |
| --- | --- |
| Scope | Aligned sidebar brand and header, clarified the static local preview context, refined navigation states, integrated the native theme select, and tightened the overview module list. Sidebar sticks on desktop from 40 rem viewport height and stays in document flow on shorter screens. Routes, theme behavior, package manifest and lockfile are unchanged by this pass. |
| Source design review | No approved Impeccable tool was available. A source review with the existing design system and No Design Slops catalog covered hierarchy, density, contrast, focus and breakpoint behavior. All 36 contrast calculations passed for the tested text and control pairings across light and dark. |
| Quality and performance | `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm check` exited 0. All 14 existing tests passed. JavaScript is 273.46 kB (87.27 kB gzip), and CSS is 17.47 kB (4.59 kB gzip). The standalone build took 688 ms and the quality-gate build took 738 ms on this run. |
| Browser | A fresh loopback probe returned `EPERM`. No live visual verification, screenshots, or owner confirmation for the refined version are available. |

## Milestone 2 reference adaptation

The desktop shell uses a centered rounded frame and opens with a graphite icon rail. The overview keeps the module list and adds shortcuts to the existing Projects preview and Appearance settings. Mobile keeps its navigation disclosure and stacks the overview panels below 48 rem. No routes or dependencies were added.

The final `pnpm check` passed, including all 14 tests and the production build. Source checks passed for 22 light and dark token contrast pairings. JavaScript is 274.64 kB (87.50 kB gzip) and CSS is 19.95 kB (5.12 kB gzip). The final build took 1.64 s. A fresh loopback probe returned `EPERM` and the in-app browser could not connect to the preview. No live render or screenshot is available for this adaptation.

## Milestone 2 full-viewport workspace

The desktop header and workspace reach the viewport edges. The rounded navigation rail is inset from the left edge by owner preference. Overview uses a shared module directory grid with compact project and appearance shortcuts. The existing theme modes, mobile disclosure and routes are preserved. The root quality gate passed all 14 tests and the production build. After restoring the floating sidebar, JavaScript is 273.89 kB (87.39 kB gzip) and CSS is 18.07 kB (4.74 kB gzip). Browser validation remains pending after the local loopback probe returned `EPERM`.

## Milestone 2 dashboard refresh

Overview uses individual module cards and separate Projects and Appearance shortcut panels on a neutral background. The full-viewport shell and floating rail remain in place. The root quality gate passed all 14 tests and the production build. The dashboard passed 30 source-token contrast checks across both themes. JavaScript is 274.42 kB (87.41 kB gzip) and CSS is 19.06 kB (4.92 kB gzip). Live rendering remains unverified because the local loopback probe returned `EPERM`.

## Milestone 2 sidebar refresh

The floating navigation and session surfaces now follow the current theme. Navigation uses circular icon backgrounds and a contrasting active pill. All 14 tests, the production build, and 14 source contrast checks passed. Browser inspection remains pending because the local loopback probe returned `EPERM`.

## Milestone 3 implementation-session evidence (historical)

| Check | Observed result |
| --- | --- |
| Milestone 2 prerequisite | Installed React Router 8.5.3 uses the declarative SPA shell and there is no temporary History API adapter. The root baseline passed all 14 tests before M3. Open M2 visual coverage was carried forward with owner authorization. |
| Installation | After adding Supabase JS 2.120.0 and Zod 4.6.7, pnpm wrote the lockfile. The fresh offline frozen install reused the exact package artifacts in a writable store. A subsequent `pnpm install --frozen-lockfile` in the actual root exited 0 with the populated store. Node.js 26.13.0 and pnpm 12.16.1 were used. |
| Quality gate | The root formatter, linter, TypeScript, Vitest, Vite and unified gate pass. Vitest runs 29 tests across five files, using mocked SDK responses for auth and profile integration boundaries. |
| Browser | The existing Vite process returned HTTP 200 for `/login`. The agent verified in the in-app browser the `/projects` redirect, keyboard submission of empty login, login at 1366 × 768, registration and recovery at 390 × 844, theme mode selection, and no horizontal overflow in the measured layouts. The production preview rendered login, registration, invalid callback and verification screens. No console errors were reported in the inspected tabs. The preview process was stopped after testing. No live authentication or authenticated shell verification occurred. |
| Performance | The root build reports JavaScript 595.61 kB (172.85 kB gzip), CSS 20.63 kB (5.23 kB gzip) and 1.27 s, with six direct runtime dependencies. M2 baseline measured 274.47 kB JS (87.42 kB gzip), 19.40 kB CSS (4.97 kB gzip), 1.00 s and four direct runtime dependencies. The auth SDK and validation add most of the JavaScript. Vite flagged the single chunk over 500 kB. |
| Security | `pnpm audit --json` through approved registry access exited 0 and reported zero advisories at every severity for this lockfile. The build scan found no privileged key signatures. The local environment and CLI metadata are ignored. CSP and live RLS remain open. |
| Database and email | The SQL migration and pgTAP matrix are available for review. This workspace has no local Supabase/Docker CLI and the configured non-loopback target is not authorized for migrations or creating fixture accounts. No hosted mutations, real mail flow, Data API isolation checks, or SQL test runs occurred. Types remain provisional. |
| Git and CI | The existing Git repository remains on `main` with no commits or remote. Hosted CI has not run. License selection remains deferred. |

## Milestone 3 closure audit

### Owner-confirmed evidence

The project owner confirmed the hosted development project, Supabase URL and publishable key, email provider, confirmation requirement, password minimum, Site URL and exact callback allowlist, email templates, and local environment. The owner also confirmed CLI installation and project linking, migration execution, the profiles table and RLS, database type generation, a passing quality gate, browser rendering, registration and email verification, login and logout, profile updates, password recovery and cross-account isolation. These 20 items are owner-reported integration evidence. No credentials or account identifiers are included.

### Independent validation

| Check | Observed result |
| --- | --- |
| Repository | React Router 8.5.3 and the guarded shell are present. Both temporary router files are absent. Git remains on `main` without commits. Local environment and Supabase CLI state are ignored. |
| Installation | The initial frozen install exited 1 on the read-only pnpm store operation lock. A targeted approved `pnpm install --frozen-lockfile` exited 0, reported an up-to-date lockfile and skipped resolution. |
| Quality | `pnpm check` exited 0, establishing exit 0 for its formatter, ESLint, strict TypeScript, Vitest and production build steps. All 30 tests in five files passed. The new regression covers session end during callback completion. |
| Preview | On the final build, login loaded after a signed-out visit to `/projects`. Main focus and keyboard validation worked at 1366 × 768. Registration at 390 × 844 fit without horizontal overflow. Light, Dark and System controls, the direct reset guard and the invalid callback rendered as expected. No console errors were captured. The preview was stopped. |
| Build and dependencies | Vite 8.4.1 built JS 595.60 kB (172.82 kB gzip) and CSS 20.63 kB (5.23 kB gzip) in 1.20 s. The chunk-size warning above 500 kB remains. Six direct runtime dependencies, versus four in the verified M2 baseline. M2 measured JS 274.47 kB (87.42 kB gzip), CSS 19.40 kB (4.97 kB gzip) and 1.00 s. |
| Security | `pnpm audit --json` exited 0 with zero advisories for the current lockfile. A redacted check detected no privileged key patterns in the checkout's Vite settings or final JavaScript. The validated public configuration was present. An isolated build excluded synthetic invalid and unrelated values. |
| Database | Source review confirmed the cascading FK, validated name, managed timestamps, restricted security-definer signup trigger, idempotent backfill, explicit grants and owner-scoped RLS. The reviewed 15-assertion pgTAP suite was not run. No isolated local database tooling was available and the agent did not query or mutate the hosted project. |
| Types and CLI | The repository contains the owner-generated PostgREST 17.1 public schema types with the four expected profile columns. The audit reformatted the file, checked the typed reads and display-name update, and did not regenerate against hosted development. The installed package and lockfile pin Supabase CLI 3.5.0, and ignored link metadata is present. |

### Closure and follow-up

The owner evidence and independent checks meet the M3 acceptance criteria for the development environment. At M3 closure, the independent database test run, hosted CI, and M2 authenticated visual matrix remained outstanding. The later M4.0 and M4.1 records document the SQL and browser evidence, respectively. CSP and the Vite chunk-size warning remain release and performance follow-up. [Browser checklist](TESTING_STRATEGY.md#milestone-2-browser-verification) · [Roadmap](DEVELOPMENT_ROADMAP.md)

## Milestone 4.0 database implementation (historical evidence)

| Check | Agent-executed result |
| --- | --- |
| Prerequisites | Verified the completed M3 baseline, Supabase CLI 3.5.0 package and local command options. Preserved auth code, the profile migration and the profile test suite. |
| Migration and SQL | Applied both migrations to a fresh isolated PostgreSQL 19.0 instance using PGlite 0.6.3 and pgTAP extension package 0.1.3. The profile suite passed 15/15 and the workspace suite passed 108/108. The harness supplies isolated browser roles, claim resolution, and minimal Auth fixtures. Tables, triggers, grants, constraints and RLS execute in PostgreSQL. |
| Scope and deletion | SQL tests exercised anonymous denial, both authenticated contexts, same-owner cross-project rejection, immutable columns, verified zero-row cross-user mutations, cascading deletes, and column-specific milestone detachment. Tests rolled back their fixtures. |
| Type artifact | Kept the owner-generated profile block and added six provisional entries derived from the isolated database catalog, including defaults, nullability and FK relationships. Strict TypeScript passed. |
| Install and app gate | `pnpm install --frozen-lockfile` exited 0. The quality gate exited 0, including format, lint, strict typecheck, all 30 application tests and production build. |
| Bundle and dependencies | Vite reported 595.60 kB JavaScript (172.82 kB gzip), 20.63 kB CSS (5.23 kB gzip) and 1.30–1.45 s observed build time. Asset filenames and measured sizes match M3. Six direct runtime dependencies. Vite still warns about a chunk above 500 kB. |
| Dependency audit | `pnpm audit --json` exited 0 with zero reported advisories for the lockfile. The temporary database runner did not change project dependencies. |
| Supabase and version control | No hosted migration or live Data API test was executed and no owner verification for M4.0 has been recorded. The target PostgreSQL version and authoritative type generation remain open. Migration files are versioned by filename; the checkout is still on an unborn `main` with no commits. |

The independent profile pgTAP suite now has passing isolated PostgreSQL evidence. Hosted CI, the M2 visual matrix, deployment CSP, and bundle follow-up remain open. Review the linked development migration, test with actual authenticated and anonymous Data API sessions, and regenerate target types before closure. Milestone 4.1 requires explicit approval. [Apply and verify the workspace migration](SUPABASE_SETUP.md#milestone-40-workspace-migration)

## Milestone 4.0 hosted verification and closure assessment

| Check | Evidence and attribution |
| --- | --- |
| Owner acceptance | The owner accepted the implementation and isolated SQL checks. The owner subsequently reported completing the hosted Data API runner. |
| Target and catalog | The CLI link matches the configured origin. The CLI classified the linked project as `production` and refused the first query invocation without confirmation. The supported `--read-only` command succeeded with exit 0. PostgreSQL reports 17.12, both migration versions, all seven tables with RLS, and an enabled profile signup trigger. All seven tables match the isolated schema for effective browser grants, policies, and scoped key definitions. The agent performed metadata reads only. |
| Generated types | `pnpm exec supabase gen types --remote --lang typescript --schema public` exited 0. Output includes all seven tables and matches the current artifact byte for byte after formatting. No replacement was needed. |
| Independent hosted Data API | Publishable-key reads with synthetic IDs were denied on all seven tables with `42501`. The read-only check exited 0. Neither dedicated test credentials nor explicit approval for fixture writes on the classified target were available. The runner was syntax/type/lint checked and its no-opt-in exit was verified. No hosted fixtures were created, mutated or deleted by the agent. |
| Frozen install and application gate | `pnpm install --frozen-lockfile` and `pnpm check` exited 0. Formatting, ESLint, strict TypeScript, 30 Vitest tests in five files and Vite build passed. Build duration 1.28 s. JS and CSS sizes match the previous baseline. |
| Dependency audit | `pnpm audit --json` exited 0 with zero advisories for the existing lockfile. No dependencies were added. |
| Git | `main` now has commit history. Both migrations and both pgTAP suites are tracked. The closure work adds a catalog query and opt-in SDK runner. The local browser environment, test credentials file path and linked CLI metadata are ignored. No commits or pushes were made by the agent. |

### Final closure evidence

| Check | Verified outcome |
| --- | --- |
| Owner-reported run | The owner reported a successful hosted runner execution. The result below is from an independent rerun using the existing opt-in test configuration. |
| Hosted catalog and types | The read-only catalog check exited 0 on PostgreSQL 17.12. Both migrations are recorded, RLS is enabled on all seven tables, and the profile signup trigger is enabled. Fresh linked type generation exited 0 and matched the repository artifact after formatting. |
| Hosted Data API | The opt-in SDK runner exited **0** and reported `Hosted Data API matrix passed; created workspaces cleaned up.` Both distinct verified accounts authenticated, read their own profiles and managed their own fixtures. Anonymous reads and writes were denied, cross-account requests were denied or affected zero rows, and forbidden changes left data intact. Cross-project references, duplicate links and protected-column updates were rejected. Cascade and selective detachment checks passed, unrelated fixtures remained visible to their owners, and the runner confirmed workspace cleanup. |
| Isolated SQL and application gate | The previous **123 pgTAP** checks remain on record (15 profile and 108 workspace checks). The final `pnpm check` exited **0** with **30 application tests** passing across five files. |
| Git and privacy | Both migrations, policy suites and generated types were preserved. `.env.local` and `.env.integration.local` remain ignored and untracked. The final record excludes credentials, tokens and account identifiers. |

**Milestone 4.0 is complete.** The reviewed closure checks had no unresolved security-critical findings. Milestone 4.1 and the carried-forward M2 browser checks are recorded below. Hosted CI and deployment CSP remain separate.

## Milestone 4.1 Workspace Management

The recorded M4.0 hosted runner exited 0 with fixture cleanup, meeting the prerequisite for workspace mutations. The worktree retains the same applied migrations, SQL policies and generated type artifact.

| Check | Result |
| --- | --- |
| Dependencies | TanStack Query 5.108.7 with React 19 support. Frozen installation exited 0. The registry audit exited 0 with zero advisories in the inspected lockfile. Seven direct runtime dependencies. |
| Local quality gate | `pnpm check` exited 0, including format, lint, strict TypeScript, 40 tests in six files and production build. Existing auth, navigation, profile and theme regressions remain covered. |
| Hosted service | Two confirmed development accounts exercised the actual workspace service. Create, list, settings, confirmed delete, cross-account isolation and cleanup passed with exit 0. This check did not drive the browser UI. |
| Browser | Production preview redirected a signed-out workspace settings deep link to login. Login keyboard validation, Light/System-to-Dark control and lack of horizontal overflow were checked at 1366 × 768 and 360 × 800. The inspected tab reported zero console errors. The browser had no authenticated test session. |
| Performance | Guest entry 582.84 kB (169.73 kB gzip). Protected branch 62.57 kB (18.92 kB gzip) and workspace form chunk 7.43 kB (2.41 kB gzip). Total JS 652.84 kB (191.06 kB gzip). CSS 23.42 kB (5.73 kB gzip). Final build 1.20 s. The M4.0 entry was 595.60 kB (172.82 kB gzip); splitting reduces guest startup JS while the full feature increases the bundle total. The Vite warning above 500 kB remains. |

The earlier M4.1 evidence left the [signed-in browser checklist](WORKSPACE_MANAGEMENT.md#remaining-signed-in-browser-checks) open. The remediation and re-verification below supersede that gap. M4.2 had not started at that point.

### M4.1 remediation and re-verification

The first signed-in Chromium run found a stale return destination after sign-out, an intermittent deletion navigation failure, mobile Settings overflow, a skipped first keyboard focus target, and a missing favicon. It also found that the M2 checklist still named the older Appearance shortcut. The checklist now follows the approved workspace-scoped overview.

The routing and deletion regressions failed in four deterministic cases on a temporary copy of the original baseline and passed with the remediation. The deletion tests hold the form observer's success callback while the route handles the mutation-cache result. The approved development Data API matrix passed with two verified accounts and an anonymous client and removed its isolated fixtures. The database migrations and policies were unchanged.

One Antigravity worker verified a checksum-matched baseline in the isolated `m41-ui-remediation` Git worktree. The worker used a synthetic loopback backend in Chromium dev and preview to verify long-name wrapping, skip-link and route focus, and the favicon. Codex reviewed and applied only those hunks after owner approval. The integrated `pnpm check` passed formatting, ESLint, strict TypeScript, 45 tests in six files, and the production build. The existing Vite chunk-size warning and Node experimental localStorage warning remained.

The integrated signed-in Chromium 159 run passed W1–W7 on the approved development environment. Both account-switch directions opened the new account's own workspace, both deletion fallbacks worked, and foreign and missing workspaces displayed the same recovery screen. Simulated browser responses separately checked loading, retry, pending saves, and recoverable save and deletion errors. Long-name Settings and delete confirmation had zero horizontal overflow at 360 × 800 and 390 × 844. The run also checked overview reflow at the seven M2 sizes and 1024 × 500, 200% zoom, working keyboard focus, light and dark appearance, and direct routes in dev and preview. The favicon returned HTTP 200 in both environments, with no unexpected origins or browser errors. Account A started and finished with zero workspaces. Account B retained its two pre-existing workspaces.

### M4.1 closure and checkpoint audit

The owner accepted remediation and approved formal M4.1 closure. At the M4.1 checkpoint audit, the checkpoint, retained Antigravity worktree cleanup and M4.2 start were separate approval decisions. See the current M4.2 record for the repository baseline.

| Check | Recorded result |
| --- | --- |
| W1 · Authentication and onboarding | Pass. Protected entry, empty-account onboarding and restored session verified live. Simulated list responses covered loading, failure and retry. |
| W2 · Workspace creation and navigation | Pass. Created two disposable workspaces. Both rail modes, scoped URL precedence, refresh, Back/Forward and direct settings entry worked. |
| W3 · Settings and feedback | Pass. Name, description, and task view persisted and updated the visible workspace. Simulated responses covered pending and failed saves. |
| W4 · Account boundaries | Pass. Both account switches opened the incoming account's workspace. Fresh guest deep links worked. Foreign and missing workspaces gave the same unavailable screen. |
| W5 · Deletion and recovery | Pass. Exact confirmation, cancellation, remaining-workspace fallback and final onboarding verified live. A simulated delete failure preserved the route and fixtures. |
| W6 · Responsive behavior | Pass. Long-name Settings and confirmation showed zero horizontal overflow at 360 × 800 and 390 × 844. Desktop, onboarding and management layouts, 200% zoom and disclosure focus were verified. |
| W7 · Browser diagnostics | Pass. Favicon returned HTTP 200 in Vite dev and production preview. Chromium saw zero console errors, failed requests, HTTP errors or unexpected origins. |
| M2 V1 · Layout | Pass. Seven viewport sizes and 1024 × 500 checked. Overview shortcuts lead to Projects and Workspace settings. |
| M2 V2 · Keyboard and focus | Pass. Initial Tab reaches the skip link on root and restored routes. Skip activation, mobile disclosure, Escape, route focus and browser history worked. |
| M2 V3 · Appearance and reflow | Pass. Light, Dark, System, preference reload, live System changes, 200% zoom and reduced motion checked. |
| M2 V4 · Vite dev direct routes | Pass. Module routes resolved within the workspace. Utilities and global Settings remained global. Unknown routes showed recovery navigation. |
| M2 V5 · Production preview | Pass. Verified core routes, CSS, titles, theme behavior, and browser diagnostics in a fresh production build. |

Browser and hosted Data API evidence above came from the remediation run on the approved development target. The local pgTAP suite was last run in isolation during M4.0. Hosted CI, fresh local pgTAP, cross-browser checks, and deployment CSP verification were outside the M4.1 finalization run. The existing Vite entry-chunk warning and Node experimental localStorage warning remain.

Finalization reran `pnpm install --frozen-lockfile`, `pnpm check`, and `git diff --check` on Node.js 26.13.0 and pnpm 12.16.1. All passed, including 45 tests across six files and a production build. The Vite entry chunk measured 582.96 kB minified and 169.80 kB gzip. The audit found the Antigravity UI changes in `main`, no unique child commits or source hunks, and no credential, environment, or browser artifact candidates. The three proposed checkpoint patches reproduced the candidate tree on an isolated copy of `HEAD`.

## Milestone 4.2 Project Management

The owner authorized M4.2 after M4.1 closure. The clean local start matched the cached `origin/main` at `51f9d49`. The frozen install and initial `pnpm check` exited 0, with all 45 existing tests passing. The earlier hosted data, W1–W7, and M2 V1–V5 evidence remains on record. Orca reported `runtime_unavailable` while starting the requested Antigravity QA worker. Codex ran the checks directly.

| Check | Evidence |
| --- | --- |
| Scope | Workspace-scoped Projects list, create, detail, settings, archive, restore and confirmed permanent deletion. Search stays local and status and sort use bounded URL values. |
| Data and security | Migrations, grants, policies and database types are unchanged. The hosted project service check exited 0 using two verified accounts. CRUD, archive, restore, anonymous read denial, cross-account and cross-workspace isolation, protected-column denial and parent/sibling preservation passed. All three disposable service workspaces were removed. |
| Local gate | `pnpm check` exited 0 on Node.js 26.13.0 and pnpm 12.16.1. Formatter, ESLint, strict TypeScript, 57 tests in eight files, and production build passed. The jsdom history checks now await the actual popstate event. |
| Signed-in browser | Chromium 159 production preview passed P1–P9. The seven requested sizes showed no horizontal overflow across five project screens with long fixture text. Mobile Escape restored focus. Light, Dark and System preferences, CSS zoom at 200%, and the reduced-motion media preference were checked. Browser zoom and assistive technology were outside this run. |
| Browser diagnostics | A separate Chromium check exited 0. Preview used only the loopback and approved development origins and had no severe console entries. The Vite dev deep link returned HTTP 200 and rendered after sign-in. All browser fixtures were confirmed removed, including the three from a terminated diagnostic rerun. Three fixture screenshots were reviewed outside Git. |
| Performance | Vite emitted the guest entry at 584.00 kB (170.14 kB gzip), the authenticated shell at 64.11 kB (19.46 kB gzip), workspace pages at 7.41 kB (2.41 kB gzip), and the lazy Projects route at 19.88 kB (6.09 kB gzip). Total JS was 675.40 kB (198.10 kB gzip), versus 654.03 kB (191.52 kB gzip) on the M4.1 baseline. CSS was 25.46 kB (6.13 kB gzip), versus 23.42 kB (5.73 kB gzip). Final observed build was 1.01 s, versus 1.85 s at baseline. The existing entry-chunk warning remains. |
| Dependency audit | `pnpm audit --json` exited 0 with zero advisories reported for the unchanged lockfile. Seven direct runtime dependencies. |
| Release follow-up | Hosted CI for the M4.2 working tree, cross-browser and assistive-technology runs, and deployment CSP verification remain outside this run. |

See [Project management](PROJECT_MANAGEMENT.md), the [test matrix](TESTING_STRATEGY.md#chromium-project-browser-matrix), and the [complete M4.2 report](reports/MILESTONE_4.2_REPORT.md). Milestone 4.3 requires explicit owner approval.

The 2026-12-12 synchronization review confirmed live GitHub main at `51f9d49` and reran the frozen install, `pnpm check` and registry audit successfully. The local worktree contains the unpublished milestone changes. The [publication plan](reports/MILESTONE_4.2_REPORT.md#proposed-publication-plan) awaits owner approval.

**Closure assessment** — The M4.2 technical acceptance evidence is recorded. The milestone is ready for owner review. M4.3 remains gated by separate owner authorization.
