# Security

## Environment configuration

The foundation has no application environment variables. Keep `.env.example` limited to documentation and approved variable names. Use an ignored `.env.local` for machine-specific configuration and ignored mode-specific local files such as `.env.development.local` when needed. Configure deployed development, preview and production values in their corresponding environments. Use distinct projects and credentials when services are introduced.

Vite exposes `VITE_*` values to browser code at build time. Treat them as public. Keep service-role and secret keys, database passwords and integration credentials in authorized server-only storage. Never put them in example files, static bundles or version control. Milestone 3 validates the Supabase API origin and publishable key as public configuration. The SDK is unavailable when inputs are missing or invalid. [Vite environment variables](https://vite.dev/guide/env-and-mode) · [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys).

## Milestone 1.1 dependency and artifact review

The frozen install used the existing lockfile and matching cached packages. There are two direct runtime dependencies, with `scheduler` pulled in by React DOM. The Zod package present in the dependency graph is development-only and comes from the React Hooks ESLint plugin. The application has no direct Zod dependency.

The project source, environment example, and built assets were checked for privileged credential markers and unexpected service endpoints. Git ignore rules were verified in the actual worktree. The emitted URL strings are React documentation links and W3C namespaces. The project owner subsequently reported no unexpected external application requests during manual browser verification. Automated network capture remains unavailable in the sandbox.

The installer reported cached supply-chain policy verification. The separate vulnerability audit is outstanding because `pnpm audit --json` could not reach the registry advisory endpoint. Run it from a network-enabled environment and review any advisories before drawing a vulnerability conclusion. No dependency upgrades were made during remediation.

## Assets and trust boundaries

Sensitive assets include account sessions, workspace metadata, source code, technical notes, and utility input. Future integrations add provider credentials and outbound request data. Treat browser input, URL state, and stored content as untrusted. HTTPS protects transport. Supabase Auth establishes identity and the Data API enforces grants and RLS at the database boundary. Local, preview, and production environments are separate trust domains. Future integrations introduce a separate server credential and egress boundary. See the flow diagram in [Architecture](ARCHITECTURE.md).

## Risk register

Ratings describe impact and expected likelihood before controls. Validation below is planned.

| Risk | Priority | Planned evidence and owner |
| --- | --- | --- |
| Cross-account reads, writes, or mixed-workspace references | High | M3–6 database and Data API tests under two user roles and anonymous; cover every exposed operation, indirect join, and scope change. |
| Session theft or cross-account cache reuse | High | M3 expiry, reset, callback, refresh and identity-switch scenarios; later modules verify authenticated caches and editor state are cleared. |
| Stored XSS or network requests triggered by Markdown, snippets, or future response previews | High | M5–6 and M8 render untrusted content as inert text or sanitized markup; verify blocked links and passive external loads. |
| Privileged key or user content exposed in builds, previews, diagnostics or backups | High | M3 and M11–12 check public configuration and output, synthetic fixtures, redaction, access scopes and restore procedures. |
| Unauthorized GitHub operations or credential leakage | High | M9 permission matrix, token lifecycle, revoked install handling and mismatch tests. |
| Server-side proxy abuse or credential forwarding to a different origin | High | M8 transport review, explicit allowlist and isolation tests before any server forwarding is approved. |
| Resource exhaustion from excessive writes, editor or utility payloads, and expensive queries | Medium | M3–7 input and page bounds, local execution budgets and representative fixtures; M11 revisit abuse controls. |
| Unclear accountability for sensitive account or integration actions | Medium | M3/M9 record bounded metadata where supported; M11 review event retention and access. |
| Malicious or vulnerable dependencies, unintentional cascading deletion, or migration data loss | High | Review lockfile and advisories, verify cascade semantics and test restore in M11–12. |

## MVP controls

- **Authentication.** Use Supabase sessions with verified email, password reset, restricted redirect URLs, and a vetted recovery flow. Review session storage, expiry, sign-out and multi-tab identity changes at M3. Use generic account error messages where appropriate to reduce enumeration. Review auth rate limits and email abuse controls.
- **Authorization.** Enforce database ownership, immutable scope, grants, and RLS as described in [Database design](DATABASE_DESIGN.md). Keep privileged credentials outside builds and regular user flows.
- **Validation and rendering.** Validate shapes and bounds at input boundaries and enforce integrity in PostgreSQL. Render code and tool results as text. Disable raw HTML in Markdown; constrain rendered elements and URL schemes, sanitize if the pipeline can produce HTML, and disable remote embeds and images for MVP. Treat links as explicit navigation and isolate newly opened tabs. Never execute snippet code.
- **Browser policy.** Design a restrictive CSP with same-origin scripts and assets, narrowly scoped Supabase connections, explicit editor worker sources, and restrictions on framing, object embedding, and base URLs. Verify actual build requirements and violations before enforcement. Use HTTPS and a suitable referrer policy. Recheck previews separately.
- **Secrets and environment.** Only public client configuration, including the Supabase URL and publishable key, may use `VITE_*`. Keep Supabase secret and service-role keys, signing keys, and future integration tokens in server-only secret storage where required. Use synthetic preview data, restricted environment access, and redacted events. Rotate exposed credentials and review access to diagnostic and backup systems. [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys) · [Vite environment variables](https://vite.dev/guide/env-and-mode).
- **Local utilities.** Keep input and output in memory. Exclude payloads from URLs, logs, analytics, storage and network requests. Clipboard writes require an explicit action. Limit bytes and computation. Confirm any future transmission with separate explicit consent covering destination and payload.
- **Supply chain.** Commit the lockfile when introduced, reproduce builds in CI, review new direct and transitive dependencies, and triage vulnerabilities. Document any accepted release exception and its review date.

## Milestone 8 transport and request isolation gate

Browser Fetch is the initial candidate. CORS governs whether the browser makes a preflighted request or exposes a cross-origin response. A request may still reach the destination even when its response is blocked. The UI should explain CORS failures and require explicit submission. Never assume arbitrary origins, arbitrary headers, or access to local endpoints will work. Evaluate an isolated origin for the client, browser policy implications, and request credentials before shipping. [MDN CORS guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS).

Compare a browser-only release with a separately approved restricted proxy. Any server-side option requires authenticated, authorized, bounded egress with destination validation, deny rules for internal and special-use networks, DNS and redirect safety, strict protocol and port policy, time and size limits, abuse prevention, and tests using controlled destinations. Require explicit target and method confirmation for sensitive requests, no ambient cookies or DevSpace credentials, no cross-origin forwarding of secrets, no automatic retries for non-idempotent requests, and inert response rendering. Isolate collections and history per user. Redact or omit sensitive headers and bodies by default. Environment secrets require a reviewed storage and retention design. Hold the feature if the transport and storage requirements cannot be met safely. [OWASP SSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).

## Milestone 9 GitHub gate

Evaluate a GitHub App for repository selection, narrow permissions and short-lived installation tokens. Keep tokens and app credentials server-side. Validate the callback state and installation-to-user association. Keep repository reads separate from issue mutations with explicit actor and repository checks. Handle revocation, disconnect, and provider rate limits. Validate webhook signatures and delivery replay semantics if webhooks become necessary. [GitHub App guidance](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/deciding-when-to-build-a-github-app).

## Milestone 2 privacy and CSP

The UI stores only the explicit `light` or `dark` choice under `devspace.theme`. Returning to system mode removes the entry. There are no new production services, fonts, credentials, or runtime telemetry. Application source contains no HTML injection. The early appearance bootstrap is an inline script with a fixed body. In the production CSP, authorize only the emitted bootstrap using an exact deployment-time hash or response nonce. Check the emitted hash after changes to the HTML and retain a restrictive script policy.

The M2 `pnpm audit --json` attempt exited 1 with `ERR_PNPM_AUDIT_BAD_RESPONSE` because the npm registry advisory endpoint could not resolve in the sandbox. The advisory review remains open. In Milestone 2.1 the registry hostname still did not resolve from the shell, so the advisory audit was not retried. The React Router migration uses fixed internal destinations, adds no loaders or actions, and introduces no new local storage or application network integration. Verify the preview network trace as part of browser sign-off.

## Milestone 3 controls and remaining risks

Supabase manages browser-readable sessions, refresh and email link rate limits. Keep XSS prevention and a restrictive CSP as release requirements. The current inline theme bootstrap needs a hash, nonce or equivalent design before a restrictive deployment policy is enforced. Limit `connect-src` to the intended Supabase origin once hosting is configured. The build validates the Supabase origin and publishable or legacy anon key before making either available to browser code. Vite prefix-based exposure is disabled.

Redirect destinations use an internal route allowlist. PKCE callback parameters are removed from the current browser history entry and never logged by the application. Use an exact Supabase redirect allowlist, restrict referrer data, and avoid logging query strings at the hosting layer. Generic signup and recovery messages reduce account disclosure, while service response timing, quota and SMTP abuse protection still depend on the real project. Keep email confirmations active.

The private profile table uses explicit grants, RLS, immutable ownership and validated display-name metadata. The signup trigger uses an empty search path and restricted execution grants. The owner confirmed hosted development email and cross-account isolation. The agent reviewed the SQL and test matrix. Independent live RLS checks, rate-limit behavior and deployed CSP remain unverified. The sandbox registry resolver failed. A narrowly scoped approved `pnpm audit --json` reached the registry and exited 0 with no advisories for the audited lockfile. See [setup and verification](SUPABASE_SETUP.md).

## Closure audit findings

- **Client configuration exposure** (OWASP A02, CWE-200). The previous configuration passed the whole Vite environment object to a browser-side validator, which ran after bundling. The build now publishes only the validated public configuration. An isolated build with synthetic invalid and unrelated settings confirmed both are absent from the assets.
- **Callback completion after session end** (OWASP A10, CWE-755). The callback now leaves the pending state if the SDK exchange completes and the current session has already ended. The regression is covered using mocked SDK events.
- **Dependency review.** The closure registry audit reported zero advisories for the current lockfile. The Supabase CLI is a pinned development dependency. Real protection still depends on keeping provider secrets outside browser-visible values and configuring CSP before deployment.

## Milestone 4.0 workspace authorization

The migration enables RLS for all six exposed tables. Browser defaults are revoked before SELECT, INSERT, UPDATE and DELETE are granted selectively. UUIDs, owners, scope coordinates and managed timestamps cannot be reassigned by ordinary clients. A scoped FK independently rejects mixed-project references even if the same identity owns both projects. The workspace policies check `auth.uid()` and never use user-editable metadata. The new tables reuse the existing invoker timestamp trigger function. No new privileged function is introduced.

Local PostgreSQL tests exercised two authenticated claims and one anonymous role, including ordinary RLS zero-row responses, before rolling back fixtures. The linked project reports PostgreSQL 17.12. Hosted grants and RLS metadata have been independently inspected. [Policy matrix](WORKSPACE_PROJECT_DATA_MODEL.md#ownership-rls-and-effective-grants)

### Hosted authorization evidence

The read-only hosted catalog confirms no effective anonymous table or column privileges on the seven application tables, authenticated-only ownership policies, column-scoped insert and update, and the intended delete grants. A separate publishable-key Data API check independently confirmed anonymous read denial. The catalog does not substitute for authenticated integration coverage. The opt-in runner accepts only the configured public key, requires an explicitly confirmed matching HTTPS origin, and deletes by exact fixture name, owner and ID. Its inputs stay in ignored local configuration and its output excludes credentials, session tokens and profile IDs. [Integration procedure](SUPABASE_SETUP.md#opt-in-hosted-data-api-verification)

The owner reported a successful hosted run. The independent rerun exited 0 with two distinct verified accounts and an anonymous client. It verified that unauthorized writes were rejected or affected zero rows, protected columns and cross-project constraints held, and owned fixture cascades left unrelated resources intact. Cleanup passed. No security-critical findings remain open for this milestone. Deployment CSP remains a separate release task.

## Milestone 4.1 workspace client

The browser uses the generated Supabase types and retains the Milestone 3 public environment allowlist. Workspace payloads include only allowed mutable values. The service checks and binds the originating Supabase session before writes. Account-keyed query caches are in-memory, unmounted on identity changes, and cannot rehydrate a different account. The only newly persisted setting is an account-keyed workspace UUID, which is validated against the accessible collection. The route guard provides no database authorization. Typed confirmation precedes a destructive write and zero affected rows produce an unavailable error. The independently executed hosted service checks passed with two approved development sessions. [Workspace management](WORKSPACE_MANAGEMENT.md)

## Milestone 4.2 project client

The client scopes project reads and writes to the validated workspace. Mutations send only fields allowed by the deployed grants, require a matching current session, and keep raw SDK errors out of the UI. RLS remains the authorization boundary. Cache keys include account and workspace, and the existing account QueryClient is disposed when identity changes. No new local storage or third-party origin was introduced. Hosted checks independently verified anonymous read denial, foreign read and write isolation, same-account workspace mismatch, and protected `workspace_id` rejection. All three service fixtures were removed. `pnpm audit --json` exited 0 with zero advisories reported for the existing lockfile. [Verification evidence](PROJECT_STATUS.md#milestone-42-project-management)
