# Architecture

The proposed baseline is one React and Vite SPA on Vercel, with Supabase Auth and PostgreSQL as managed services. The individual developer accesses the workspace in a browser. Supabase authenticates the user and exposes a typed Data API backed by database constraints and RLS. Developer utilities run inside the browser. Future integration services are subject to the gates in [Security](SECURITY.md).

```mermaid
flowchart LR
    U["Individual developer"]
    V["Vercel static hosting"]
    subgraph Browser["Browser"]
        A["React SPA"]
        T["Local developer utilities"]
    end
    subgraph Supabase["Supabase"]
        S["Auth"]
        D["Data API"]
        P["PostgreSQL with RLS"]
    end
    U -->|Uses| A
    V -->|HTTPS assets and SPA fallback| A
    A -->|Runs locally| T
    A <-->|Sign-in and session refresh| S
    A <-->|User JWT and data over HTTPS| D
    D <-->|Authenticated database role| P
```

## Feature boundaries

| Boundary | Responsibilities |
| --- | --- |
| Auth and account | Session lifecycle, account forms, identity and theme preference |
| Workspaces | Workspace CRUD, selection and workspace settings |
| Projects | Projects, tasks, project milestones, labels, list and board views |
| Snippets | Snippets, scoped search, tags, folders, favorites and clipboard |
| Notes | Notes, folders, scoped search, safe preview and revision-aware autosave |
| Utilities | Pure text transformations, browser worker where justified, ephemeral input/output |
| App and shared | Router, providers, shell, domain-neutral primitives, platform adapters |

Routes compose feature entry points. Features own queries, mutations, validation and presentation. Database access lives in feature API modules using one shared Supabase client and generated types. Single-row operations use the Data API. Use focused transactional database functions for multi-row invariants where constraints and a single Data API operation are insufficient. Keep functions security-invoker by default, with explicit grants. Keep migrations as the schema source of truth.

## Routes and data flow

- Public routes include `/sign-in`, `/sign-up`, `/auth/callback`, and `/reset-password`. Protected entry `/workspaces` lists or creates workspaces and handles the first-use state.
- Workspace routes start at `/w/:workspaceId`. Nested routes include `projects/:projectId`, `snippets/:snippetId`, `notes/:noteId`, and `settings`, with module list routes. Utilities live at protected top-level `/tools/:toolId` and operate independently of the selected workspace.
- Authorize through RLS even on direct URLs. Treat missing and inaccessible records uniformly. Preserve validated internal return paths through sign-in. Wait for session resolution before redirecting and use an application 404 for unknown routes.
- Route parameters identify workspace and resource. Put shareable view modes, sort order, and non-sensitive filters in search params. Keep free-text queries and draft content out of URLs. Validate route coordinate values before enabling queries.
- A typed feature query uses the identity, workspace, resource, and view filters in its cache key where applicable. Request scoped lists with bounded pagination and stable ordering. Form values pass runtime validation and then database constraints. Invalidate affected query keys on mutation success. Cancel reads and clear private query and UI state on identity changes. Ignore completions from mutations started under a previous identity. Avoid persistence of private query caches. On workspace change, isolate route and cache keys and settle or explicitly discard dirty drafts.
- Notes autosave after a short idle period with one in-flight write per note. Carry the last persisted revision and condition the update on that revision. Increment atomically, surface a conflict if the revision changed, keep the local draft and offer reload or manual reconciliation. Track dirty, saving, saved, and failed states. Prevent late responses from updating the wrong editor or identity. Use an in-app navigation guard and best-effort unload warning. Reload or abrupt closure can lose unsaved changes.

## Authentication and state

Use Supabase-managed email/password auth and its browser session lifecycle, with verified email and a restricted callback allowlist. Centralize session resolution, refresh events and sign-out in the auth adapter. Treat browser-readable session storage as sensitive and review the trade-off at Milestone 3. Session presence controls UI access and the authenticated database role and RLS enforce data access. See [Security](SECURITY.md). Supabase Auth owns identity. TanStack Query owns remote data. Local React state and form state own drafts. Zustand may hold shared ephemeral shell state when the UI warrants it. Persist only approved preferences.

## Errors and deployment

Map validation errors to fields, expired sessions to re-authentication, inaccessible resources to a generic unavailable state, revision conflicts to a resolution flow, and network failures to actionable retries. Keep diagnostic codes and correlation IDs free of user content. Use route error boundaries for render failures. Retry transient reads conservatively and keep writes explicit unless their idempotence is established.

Vercel serves the Vite build with a history fallback for application routes, static asset caching, and security headers. Keep local, preview and production data and keys isolated. Production migration rollout and frontend rollback are coordinated because older frontends may still be loaded. Smoke-test deep links, auth redirects, headers, and production connectivity. [Vercel SPA routing guidance](https://vercel.com/kb/guide/why-is-my-deployed-project-giving-404).

This architecture reduces operational surface compared with a custom API and makes ownership policies critical. Browser sessions simplify the MVP and increase the impact of XSS. Managed Supabase improves delivery speed while introducing auth and Data API coupling. Keep the schema portable where practical and isolate provider calls rather than wrapping every query in a generic repository. Revisit a server boundary when integration secrets, isolated egress, or privileged workflows require it.

## Milestone 2 routing and state

The protected shell contains preview paths `/`, `/projects`, `/snippets`, `/notes`, `/utilities`, `/settings`, and a catch-all page. App composition and route focus live in the app layer. `BrowserRouter` owns browser history and `Routes` defines an index route, preview routes, Settings and a wildcard. The matching page renders through the shared shell's `Outlet`. `Link` handles contextual navigation and `NavLink` provides the active navigation indicator. The shell derives the page title from the location and focuses `main` after a path change. The temporary History API adapter was removed in Milestone 2.1. Module previews carry no user data. The account surface in the shell reads the current private profile. The static host must rewrite direct application paths to `index.html` and serve real asset paths as assets.

Shell disclosure state is local. Appearance uses one React context and a CSS-driven system theme. The only persistent value is an explicit local light or dark preference. See [Design system](DESIGN_SYSTEM.md).

## Implemented authentication boundary

The app composes the authentication provider and nested guest, special-purpose and protected routes with declarative React Router. The single typed SDK instance lives in `shared/lib/supabase`. The auth feature owns session lifecycle, forms, callbacks and current-profile requests. Route guards wait for restoration. The profile provider is mounted per authenticated principal and cancels in-flight queries when that principal changes. PostgreSQL RLS independently enforces private profile access. See [authentication](AUTHENTICATION.md) for lifecycle and route details.

The owner verified the hosted development auth and profile flows. Vite now disables prefix-based client exposure and publishes only the validated Supabase origin and public key. The owner-generated public schema types are used by the single shared client. The full Milestone 2 visual matrix remains tracked independently.

## Milestone 4.0 data boundary

The app continues to use the Milestone 3 identity, profile and preview surfaces. The new relational foundation lives in PostgreSQL. A workspace owns projects and the project resources carry mandatory scope coordinates validated by composite foreign keys. RLS follows the workspace owner and column grants restrict mutations. Feature queries, workspace selection, frontend cache integration and onboarding will enter in later authorized sub-milestones. [Implemented data model](WORKSPACE_PROJECT_DATA_MODEL.md)

## Milestone 4.1 workspace boundary

The signed-in route branch loads the workspace shell and an identity-scoped QueryClient. The workspace collection is keyed by account, and the active workspace is derived from its validated URL or a saved per-account UUID. Legacy preview URLs resolve a workspace before navigation. Global preferences and utilities remain independent. Route-level lazy loading separates the protected shell and workspace forms from the entry bundle. [Workspace management](WORKSPACE_MANAGEMENT.md)

## Milestone 4.2 project boundary

The authenticated workspace route lazy-loads the project branch. The router validates the workspace before project reads and preserves that scope for every URL and request. The feature owns Zod validation, the typed Supabase service, TanStack Query keys, mutations and UI. The auth adapter and identity-keyed QueryClient remain the authority for the session boundary. Search runs against the workspace list in memory, and the URL carries only status and sort. [Project management](PROJECT_MANAGEMENT.md)
