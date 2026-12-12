# DevSpace development workflow

Codex is the sole implementation and verification agent for DevSpace. Codex implements approved changes, diagnoses and fixes defects, reviews UI/UX and accessibility, reviews security, runs tests, and maintains documentation. The project owner approves requirements, scope, and major architectural decisions. Follow the [repository instructions](../AGENTS.md) and the approved [feature boundaries](ARCHITECTURE.md#feature-boundaries).

ChatGPT provides additional independent repository review through the GitHub integration. Codex evaluates findings against the approved scope and verifies any resulting changes through the existing quality gates. Approval to commit, push, merge, perform destructive operations, or advance a milestone comes from the project owner.

## Milestone lifecycle

1. Inspect the working tree, [project status](PROJECT_STATUS.md), and the active [roadmap](DEVELOPMENT_ROADMAP.md) gate. Preserve existing changes and carry forward completed work and its evidence.
2. Confirm the authorized scope, deliverables, acceptance criteria, and open checks. Record proposed and owner-approved decisions in the [decision log](DECISION_LOG.md).
3. Implement and debug through the normal entry points. Review the integrated diff for scope, behavior, UI/UX, accessibility, security, and documentation.
4. Run the relevant quality gates and browser or integration checks. Record outcomes and distinguish automated, browser, hosted, and owner-reported evidence.
5. Save the milestone report under [docs/reports/](reports/) and link it from project status. Include scope, observed results, unresolved limitations, and the closure assessment. Preserve historical reports and evidence when responsibilities change.
6. Obtain explicit owner approval before committing, pushing, merging, performing destructive operations, or starting the next milestone. Verify the next milestone's documented prerequisites before starting it.

## Quality and safety gates

Run the gates applicable to the approved change. Use the pinned toolchain, a frozen pnpm install when applicable, and the milestone-specific checks from the [testing strategy](TESTING_STRATEGY.md) and roadmap. Record pass, fail, blocked, or skipped with the reason. Keep automated, browser, and owner-reported evidence identifiable.

| Gate | Evidence |
| --- | --- |
| Formatting, lint, types, tests, and build | Run `pnpm check` for implementation changes. It runs `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Check focused unit, component, and integration coverage for changed behavior and test regressions through the normal entry points. |
| Database and RLS | Verify applicable versioned migrations, generated types, grants, RLS, and relationship constraints. Run database tests on an isolated local stack and use two distinct authenticated users and an anonymous client for authorization. Verify unauthorized mutations leave data unchanged. Follow [Supabase setup](SUPABASE_SETUP.md) for any separately authorized hosted check. |
| Browser, accessibility, and responsive behavior | Verify the affected flows with supported browser or end-to-end tooling and isolated test data. Check keyboard access, visible focus, meaningful control names, responsive layouts, both themes, and relevant loading, empty, error, and success states. Record the scenario, viewport, and outcome. Use the milestone-specific visual checklist where applicable. |
| Scope, security, and docs | Review the integrated diff against acceptance criteria and [security rules](SECURITY.md). Check for unrelated changes, credential exposure, and authorization regressions. Verify links and commands and update affected docs, including status and decision records as applicable. |

Use local or explicitly authorized development targets for routine verification. Keep credentials and private data out of review materials, logs, screenshots, fixtures, and diffs. Production database changes, destructive operations, commits, pushes, merges, and milestone transitions each require explicit owner approval.
