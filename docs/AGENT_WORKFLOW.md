# DevSpace agent workflow

Codex coordinates DevSpace development. Antigravity implements and verifies assigned frontend work. The project owner approves requirements, scope, major architectural decisions, and the final merge. Both agents follow [repository instructions](../AGENTS.md) and the approved product, architecture, security, and milestone requirements. Role assignments guide who edits a file and leave the [feature boundaries](ARCHITECTURE.md#feature-boundaries) in place.

## Responsibility matrix

| Area | Codex | Antigravity | Project owner |
| --- | --- | --- | --- |
| Requirements and architecture | Analyze requirements, plan the milestone, propose architecture decisions, and define contracts and acceptance criteria. | Review UI and QA feasibility and flag contract gaps. | Set requirements and approve scope and major architectural decisions. |
| Backend and core logic | Own Supabase, migrations, generated types, PostgreSQL grants and RLS, authentication, authorization, security, business logic, and API contracts. | Consume agreed contracts and report gaps to Codex. | Approve changes that require an owner decision under the roadmap or security rules. |
| Frontend and design | Specify integration points and review changes to routing, providers, and shared boundaries. | Implement assigned React UI, reusable components, design system changes, responsive layouts, accessibility, and loading, empty, error, and success states. | Resolve product and design decisions that affect approved scope. |
| Verification | Own unit and integration testing, trust-boundary checks, regression coverage, and the final review of the integrated diff. | Independently review the assigned implementation, verify it in a browser, capture visual evidence, and run end-to-end tests where supported. | Review milestone evidence and decide final merge approval. |
| Coordination and integration | Decompose work, dispatch through Orca, review worker results, integrate changes, and prepare the completion report. | Report changed paths, checks and evidence, and any blockers through Orca. | Approve scope changes and any additional agent provider. |

## Milestone lifecycle

1. Inspect the working tree, existing changes, [project status](PROJECT_STATUS.md), and the active [roadmap](DEVELOPMENT_ROADMAP.md) gate. Preserve user changes and identify carried-forward checks.
2. Analyze the requirements and risks using the relevant product, architecture, security, and testing documents required by `AGENTS.md`.
3. Define the authorized scope, deliverables, acceptance criteria, and evidence needed to close the milestone. Record proposed and owner-approved decisions in the [decision log](DECISION_LOG.md) as applicable.
4. Assign one writer per path at a time, including shared files, tests, and docs. Establish the shared data contracts and identify dependencies before dispatch. Agree on types, inputs and outputs, route or workspace scope, error semantics, and authorization expectations that affect both sides. Use approved contracts for mocks and fixtures.
5. Delegate a bounded frontend implementation or QA task when it benefits from a separate worker or an independent review. Keep trivial tasks and quick inspections with Codex.
6. Implement the backend and core logic on Codex-owned paths. While independently runnable work is in flight, Codex can work on its side of the agreed contract. End the turn when waiting on Orca.
7. Collect the worker's completion report and compare it with the brief and acceptance criteria.
8. Review the worker diff and evidence, resolve integration issues, and verify the behavior through the normal app entry points.
9. Run the applicable quality gates on the integrated result. Record commands, environment, outcomes, and gaps.
10. Perform applicable browser and visual verification on the integrated result. Record what was actually rendered and exercised.
11. Produce the milestone completion report with scope, changes, check results, open blockers, and any remaining prerequisites. Update project status with the evidence.
12. Request explicit project-owner approval before the final merge. Start a subsequent milestone only after its documented prerequisites and owner approvals are satisfied.

## Orca delegation

- Load the installed skill with `orca-ide skills get orchestration` or the equivalent installed Orca executable. Use that executable for dispatch, messaging, and recovery. Follow the skill and the CLI receipt's `next` action for operational details.
- Codex is the primary coordinator. Use Orca with `--agent antigravity` and limit execution to one Antigravity worker at a time. Use `--environment local` for local starts. Obtain explicit owner approval before involving another agent provider. If Antigravity is unavailable or reaches a usage limit, report the gap and continue independent Codex work within approved scope. Agent substitutions require an explicit owner decision.
- Use `--worktree current` for read-only tasks or explicitly non-conflicting work with clear file ownership. For concurrent implementation, have Orca create an isolated child Git worktree with `--worktree new-child`. Confirm the Git base and required inputs first. A child does not inherit the parent's uncommitted files. Provide the relevant instructions and approved contracts in the brief or make them available in the child before dependent work starts. If needed changes cannot be provided safely, sequence the work.
- Give every dispatch a self-contained brief with milestone context, relevant repository instructions, path ownership, dependencies and contract references, expected deliverables, acceptance criteria, and required checks. Include the Git base or workspace when relevant. State where to return evidence and what to report if blocked. Use the skill's `--spec-file` flow for a multiline brief.
- Have the worker report through `worker_done` with the outcome, changed paths, commands and results, relevant browser evidence, and open issues. The worker should use Orca `ask` for a decision it needs from Codex. Use `send` for steering and `reply` for questions. If Orca asks the coordinator to run `check`, use the command in that wake message. Wait for Orca's wake events without polling or running watch scripts. Use Orca's worker commands for diagnostics and leave the worker terminal alone.
- Treat `worker_done` as the result of the assignment. Before accepting the work, inspect the diff and evidence, confirm it stays within the brief, and run the applicable checks on the integrated result. A failed check reported in a completed assignment remains a verification gap. Start dependent work that requires a passing check only after its evidence is reviewed.

## Failure handling

| Situation | Coordinator action |
| --- | --- |
| Startup, send, or reply fails | Follow the receipt. On startup failure, inspect `failedStage` and read the installed skill's `references/recovery-and-cleanup.md`. Preserve the task brief. Do not automatically retry, create a replacement task, or bypass Orca's retry limits. |
| Worker asks a question | Reply through Orca when the approved scope or contract supplies the answer. Escalate requirements, scope, and major architectural decisions to the owner. |
| Worker is silent or Orca reports `lost` | Inspect `worker-show` when directed by the skill. If liveness is unverifiable, report the blocker and keep the worker slot reserved. Silence or timeout alone is insufficient evidence of exit. |
| Worker exits, is blocked, or reports a failure | Record the actual outcome and preserve partial work. Follow the installed recovery reference. Any retry is a deliberate recovery action on the same Task after the cause changes and the previous attempt is settled. Follow Orca's rules for owner-directed recovery after a circuit breaker. |
| Owner cancels or abandons the assignment | Follow Orca's guarded stop or abandonment procedure. Report an ambiguous stop as unresolved. Abandonment fences the assignment and can leave the process running. |

## Quality and safety gates

Run the gates applicable to the approved change. Use the pinned toolchain, a frozen pnpm install when applicable, and the milestone-specific checks from the [testing strategy](TESTING_STRATEGY.md) and roadmap. Record pass, fail, blocked, or skipped with the reason. Keep automated, browser, and owner-reported evidence identifiable.

| Gate | Evidence |
| --- | --- |
| Formatting, lint, types, tests, and build | Run `pnpm check` for implementation changes. It runs `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. Check focused unit, component, and integration coverage for changed behavior and test regressions through the normal entry points. |
| Database and RLS | Verify applicable versioned migrations, generated types, grants, RLS, and relationship constraints. Run database tests on an isolated local stack and use two distinct authenticated users and an anonymous client for authorization. Verify unauthorized mutations leave data unchanged. Follow [Supabase setup](SUPABASE_SETUP.md) for any separately authorized hosted check. |
| Browser, accessibility, and responsive behavior | Verify the affected flows with supported browser or end-to-end tooling and isolated test data. Check keyboard access, visible focus, meaningful control names, responsive layouts, both themes, and relevant loading, empty, error, and success states. Record the scenario, viewport, and outcome. Use the milestone-specific visual checklist where applicable. |
| Scope, security, and docs | Review the integrated diff against acceptance criteria and [security rules](SECURITY.md). Check for unrelated changes, credential exposure, and authorization regressions. Verify links and commands and update affected docs, including status and decision records as applicable. |

Use local or explicitly authorized development targets for routine verification. Keep credentials and private data out of task briefs, logs, screenshots, fixtures, and diffs. Production database changes, destructive operations, pushes, and merges each require explicit owner approval.
