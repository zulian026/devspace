# Testing strategy

## Layers

| Layer | Tool and first use | Coverage |
| --- | --- | --- |
| Static and build | TypeScript, linting and Vite from M1 | Strict type checks, dependency hygiene and reproducible bundles |
| Unit | Vitest from M1 | Validation, progress and status semantics, formatters, autosave scheduling and transform edge cases |
| Component | React Testing Library from M2 | Semantic controls, keyboard navigation, theme selection, forms, and pending, empty, error and success states |
| Database and API | Local Supabase from M3 | Apply migrations from an empty database and verify constraints, grants, RLS, data deletion and revision writes with real auth roles |
| Browser | Playwright from M3 | Auth and deep links, workspace switching, project flows, snippet copy, note conflicts, local utilities, and release smoke tests |
| Manual | Foundation runtime in M1, design checks from M2, expanded in M11 | Startup and browser rendering, then keyboard, basic screen-reader operation, responsiveness, color contrast, zoom, both themes and realistic content |

## Foundation smoke test

`src/app/App.test.tsx` uses React DOM's static markup renderer in Vitest's Node environment. It verifies that the DevSpace heading and startup confirmation appear inside a main landmark. The test requires no DOM emulation, browser, credentials or network. It does not test client mounting, browser behavior or the accessibility tree. React Testing Library is planned for M2. Playwright auth workflows and database RLS checks begin at M3.

`pnpm test` runs once, `pnpm test:watch` watches, and `pnpm check` runs format, lint, types, tests and build. Milestone 1.1 ran all of these checks from the actual project root after the lockfile install. The full gate and 1 of 1 smoke tests passed. Loopback binding and Chromium startup failed inside the sandbox. The project owner subsequently performed manual browser verification outside it and confirmed dev startup, rendering, expected page title, heading and message, applied CSS, no application console errors, no unexpected external application requests, and successful production build and preview rendering. The manual confirmation satisfies the foundation runtime gate alongside the automated root quality checks. See [project status](PROJECT_STATUS.md) for the evidence.

## Fixtures and high-value cases

Use synthetic fixtures with anonymous access, two distinct users and at least two workspaces for one owner. Verify that unauthorized operations leave data unchanged even when responses contain no visible rows. Test mismatched project, folder, tag, label and milestone references, scope changes, and cascades. Exercise folder and milestone deletion with retained resources, concurrent note edits, and a write finishing after sign-out or route change.

Run browser tests against isolated data with deterministic setup and teardown. Test disabled JavaScript only where the static shell can provide a meaningful fallback. Confirm keyboard status changes and accessible editor fallback. Check utility round trips and malformed, empty, Unicode and bounded large inputs. Intercept or inspect requests to verify that utility payloads do not leave the browser. Use inert fixtures for untrusted rendering tests. Keep production credentials and private content out of fixtures and failure artifacts.

## Continuous verification

M1 establishes reproducible install, typecheck, lint, unit, and build gates. Add component tests, database policy and migration tests, and Playwright as the milestones adopt them. Run fast checks per change and the relevant real-service suites in CI when available. Require full applicable checks and review the supported browser matrix before release. Track performance on the same representative dataset, hardware and network profile, including editor chunk size and app interactivity. Review accessibility manually and record any outstanding defects.

Record actual commands, environments, results and gaps in change evidence. Milestone 0 verification is documentation-only. The [roadmap](DEVELOPMENT_ROADMAP.md) specifies milestone gates.

## Milestone 2 checks

The previous smoke test now checks the real shell and main landmark. Two per-file jsdom suites use React Testing Library for route and history transitions, active navigation, not-found recovery, sidebar collapse, mobile disclosure focus and Escape, native fields and disabled controls, feedback states, theme selection, persistence, and storage failure. A separate theme fallback test still runs in Node. The system-mode test verifies that the app releases explicit control to CSS. Applying a live OS scheme change, computed layout, target size, zoom, real keyboard tab order, and visible focus need browser inspection.

Milestone 2.1 runs the routing regression tests with the actual `BrowserRouter` in jsdom. The tests use `history.back()` and `history.forward()` to exercise URL, document title, active link and main focus. Direct-entry cases cover a trailing slash, a case mismatch and an unknown descendant, in addition to the existing not-found recovery. The existing shell, disclosure, theme and primitive assertions remain in place. All 14 tests passed. Actual browser rendering, visible focus and the viewport matrix still require owner verification.

The source review used the local No Design Slops catalog and the [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md). No standalone Impeccable CLI or skill was available. The review kept the overview as a ruled list, labeled product placeholders, removed competing control-display utilities, and kept a single global banner. Source-token contrast calculations used WCAG relative luminance for 19 meaningful color pairs in each theme. All 38 checks passed their applicable 4.5:1 text or 3:1 non-text thresholds. This is a focused source review and numerical check. It does not establish full WCAG conformance.

## Milestone 2 browser verification

Run these from the root on an environment with localhost and browser access. If installing from scratch, use `pnpm install --frozen-lockfile`.

```sh
pnpm dev --host 127.0.0.1 --port 5173 --strictPort
```

Open `http://127.0.0.1:5173/` and check the following:

1. At 1920×1080, 1440×900, 1366×768, 1024×768, 768×1024, 390×844 and 360×800, check typography, content density, horizontal overflow, and reachable controls. Verify desktop expanded/collapsed at 1366×768 and the disclosure at 390×844 and 360×800. At a short desktop height such as 1024×500, scroll to the final navigation item and footer. At 1366×768, check that the shell reaches the viewport edges, the rail can expand, and the directory shows four cards with visible focus rings. On mobile, check that both card columns fit and shortcut panels stack. Verify that Start with Projects and Workspace settings open the active workspace’s project preview and settings. Appearance remains available under global Settings. Verify the theme icon, selected value and native dropdown indicator remain distinct in both schemes.
2. Confirm the first Tab reaches the visible skip link on initial entry and when restoring a workspace route. Activate it and verify focus moves to main content. Verify visible focus for navigation, buttons and select. On mobile, open navigation, confirm focus on its first link, press Escape and confirm focus returns to the toggle. Reopen it and navigate. Check the route title, focus in main content, active navigation, and history Back and Forward.
3. Try Light, Dark, and System in both theme controls. Reload after an explicit preference. Change the emulated or OS theme while System is selected. Repeat at 200% text/page zoom and with reduced motion.
4. Open `/projects`, `/snippets`, `/notes`, `/utilities`, `/settings`, and an unknown path directly. Check headings, status copy, the settings control, and the not-found return link. Observe console and network activity. The Vite development connection and same-origin application assets are expected.

Stop the dev server, then verify the same core paths and theme behavior using the production preview:

```sh
pnpm build
pnpm preview --host 127.0.0.1 --port 4173 --strictPort
```

Open `http://127.0.0.1:4173/` and repeat direct-link, CSS, browser title, console and request checks. Capture dark/light overview, collapsed sidebar, one module, Settings, mobile navigation and mobile overview if evidence is needed. Stop the preview server after inspection.

The M4.1 remediation reran the carried-forward checks in Chromium against the integrated application. See [the re-verification record](PROJECT_STATUS.md#m41-remediation-and-re-verification) for environment, results, and evidence boundaries.

## Milestone 3 authentication verification

Unit tests exercise public configuration and redirect validation. Vitest/jsdom exercises guarded routing, session transitions, SDK errors, submission locks, PKCE callback handling, recovery, stale identity responses, profile editing and logout with a mocked SDK boundary. Existing shell, route history and theme assertions run after restoring a fixture session. These tests use neither live services nor production secrets.

Run `supabase test db` against a fresh isolated local stack for the pgTAP policy matrix. Verify signup, links, auth refresh, recovery, sign-out, browser rendering and real Data API permissions with anonymous access and two separate accounts using the [development setup checklist](SUPABASE_SETUP.md#browser-and-api-verification). The owner confirmed hosted development auth and profile flows, email delivery and cross-account isolation. Historical agent-run browser checks cover guest screens in Vite dev and preview, including 1366 × 768 login and 390 × 844 registration and recovery. The M3 audit reviewed the SQL matrix before its later isolated execution at M4.0. The authenticated M2 viewport matrix was subsequently verified in Chromium during M4.1. Playwright remains planned.

The audit adds a callback regression test for a session that ends while the exchange resolves. It also checks production asset exclusion with benign synthetic invalid configuration. The credential-free test does not send any Supabase request.

## Milestone 4.0 database verification

The [workspace suite](../supabase/tests/database/workspace_project_model.test.sql) and [existing profile suite](../supabase/tests/database/profiles.test.sql) use transaction-scoped fixtures. Both passed on fresh in-memory PostgreSQL 19.0 using temporary PGlite 0.6.3 and its pgTAP extension package 0.1.3. That harness bootstrapped the minimal `auth.users`, `auth.uid()`, browser roles and grant defaults, then applied the complete migration history. The profile suite passed 15 assertions. The workspace suite passed 108 assertions. PostgreSQL evaluated constraints, privileges and RLS with simulated claims.

In an isolated Supabase stack, use `pnpm exec supabase test db` against the default local target. For the linked development project use the separately authorized migration and a short Data API smoke test with two disposable accounts and an anonymous client. Keep fixture-heavy SQL tests on the local stack. [Setup and checks](SUPABASE_SETUP.md#milestone-40-workspace-migration)

### Hosted verification

The [catalog query](../supabase/verification/hosted_catalog.sql) is intended for the CLI's read-only transaction mode. The [opt-in Data API runner](../supabase/verification/data_api.ts) checks authorization and cascades with isolated fixtures and cleans only the workspaces it created. Invoke it as documented with two disposable verified accounts. The closure assessment independently checked all seven anonymous reads. The owner reported a successful run. An independent opt-in rerun exited 0 and printed `Hosted Data API matrix passed; created workspaces cleaned up.` The runner verified two distinct confirmed sign-ins, anonymous denial, profile and workspace isolation, authorized CRUD, cross-project constraints, protected fields, deletion cascades and cleanup. The catalog query and linked type regeneration succeeded. The application gate exited 0 with 30 passing tests, alongside the 123 previously verified isolated pgTAP checks. `pnpm check` typechecks and lints the runner while keeping network-dependent checks opt-in. [Setup](SUPABASE_SETUP.md#opt-in-hosted-data-api-verification)

## Milestone 4.1 verification

The workspace component suite exercises authentication gating, list failures, onboarding, exact collection invalidation, settings, confirmed and failed deletes, fallback navigation, logout, and delayed results across identity changes. The default suite uses mocked SDK boundaries. Deterministic regressions cover both account-switch directions and both deletion fallback outcomes after the confirmation observer unmounts. The separate hosted Data API matrix passed with two real test accounts and an anonymous client and confirmed fixture cleanup. The [signed-in browser checklist](WORKSPACE_MANAGEMENT.md#remaining-signed-in-browser-checks) passed in Chromium using the development target. Simulated browser responses covered loading and failure states separately. [Re-verification results](PROJECT_STATUS.md#m41-remediation-and-re-verification)

## Milestone 4.2 project verification

`pnpm check` runs the deterministic root suite. Project UI tests use jsdom, an isolated identity-keyed QueryClient and mocked service responses. The SDK service tests capture requests at the transport boundary without network access and check scope filters, allowed payloads, session protection, zero-row outcomes and safe error mapping. These suites do not establish deployed RLS behavior.

The opt-in hosted service run used the existing configured HTTPS origin guard, a publishable key and two distinct verified accounts. It confirmed project CRUD, archive, restore, wrong-workspace and cross-account denial, protected-column enforcement, parent and sibling preservation, and cleanup of all three disposable workspaces. The run exited 0. The 123 isolated pgTAP assertions and the broader hosted cascade matrix remain recorded under M4.0.

### Chromium project browser matrix

| Case | Reproduction steps on the approved development target | Chromium 159 production preview |
| --- | --- | --- |
| P1 · Empty and create | Open Projects in an empty fixture workspace. Submit an empty form, check feedback and field focus, then create a project and confirm its detail opens. | Passed |
| P2 · Search and sort | Use two fixture projects. Search by description, change status and sort, then check the resulting rows and URL parameters. | Passed |
| P3 · Detail and history | Open a project from the list, check title and main focus, then use Back, Forward and refresh. | Passed |
| P4 · Edit | Change name, description and status in Project settings. Verify success feedback and the detail after reload. | Passed |
| P5 · Archive and restore | Archive a project, check the archived and default lists, and restore it to a chosen status. Open the detail directly. | Passed |
| P6 · Delete | Cancel once, verify nonmatching confirmation is disabled, block project requests once to check recovery, then retry and verify the empty parent Projects list. | Passed |
| P7 · Workspace isolation | Switch between two account-owned fixture workspaces. Open a project UUID under the wrong workspace and verify the neutral unavailable page. | Passed |
| P8 · Account isolation | Sign out, sign in as the second verified account, and verify the previous project's deep link reveals no private data. Verify the second account's own workspace. | Passed |
| P9 · Accessibility and reflow | Check list, create, detail, edit and delete at 1920 × 1080, 1440 × 900, 1366 × 768, 1024 × 768, 768 × 1024, 390 × 844, and 360 × 800. Use long text, Light, Dark and System preferences, mobile navigation and keyboard Escape. Check enlarged layout and reduced-motion preference. | Passed with CSS zoom and emulated motion preference. |

See the [project status record](PROJECT_STATUS.md#milestone-42-project-management) for browser and quality results. Use disposable fixture data and verify cleanup after any hosted rerun.
