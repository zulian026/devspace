# Workspace management

DevSpace uses private Supabase workspaces. Signup creates a profile. An authenticated account with a successfully loaded empty workspace list goes to first-workspace onboarding and creates its first workspace explicitly.

## Workspace lifecycle and routes

| Route | Behavior |
| --- | --- |
| `/` | Wait for the account's workspaces, then open its last accessible selection or the first workspace ordered by creation date and ID. An empty list opens onboarding. |
| `/onboarding` | First-workspace form. A direct visit with existing workspaces redirects to the active fallback. |
| `/workspaces`, `/workspaces/new` | Management list and additional workspace form. |
| `/w/:workspaceId` | Workspace overview with its actual name, optional description, module previews and settings link. |
| `/w/:workspaceId/projects`, `/w/:workspaceId/snippets`, `/w/:workspaceId/notes` | Module previews. Legacy top-level preview links resolve the workspace first. |
| `/w/:workspaceId/settings` | Edit workspace name, description and preferred task view. |
| `/w/:workspaceId/settings/delete` | Confirm permanent deletion by typing the exact workspace name. |
| `/utilities`, `/settings`, `/settings/profile` | Global preview, preferences and profile. |

The auth guard waits for session restoration. Login preserves allowlisted workspace deep links and rejects external or unsupported destinations. A scoped URL takes precedence over the last selection. The route must use a valid UUID returned by the current account's query. Missing and inaccessible workspaces yield the same recovery screen. A non-scoped entry falls back to the first available row when the stored selection becomes stale. Browser storage remembers only a workspace UUID under `devspace.workspace.<user-id>`. If storage is blocked, the URL and deterministic fallback still work. Refresh and browser history preserve scoped routes.

## Query and service architecture

The authenticated route branch lazy-loads its app shell and one QueryClient per authenticated identity. The workspace collection uses `['workspaces', userId]`. Scoped routes derive a single workspace from that collection. Settings, overview and switcher use the same server-confirmed data. Future resource-query keys will include the workspace UUID as well as the account identity.

Queries are fresh for 30 seconds and unobserved entries can be garbage-collected after five minutes. The workspace read retries only once on a transient network or upstream failure, with manual retry available. Mutations do not retry or wait in an offline queue. The provider clears private query and mutation state on unmount and query reads consume their abort signals. An old completion cannot repopulate the cleared cache or navigate a newly mounted identity. Routine token refresh for the same identity keeps the active cache. There is no persistent query cache.

The [workspace service](../src/features/workspaces/workspace-service.ts) lists, creates, updates and removes workspaces through the shared typed Supabase client. It selects only the columns used by the UI and validates returned workspace rows. The list is sorted by `created_at, id` and filtered by owner. Mutations send only name, description and the supported preference. Before writing, the service checks the active SDK session identity and binds its current bearer token to the request, so a change in the shared client's session cannot retarget the write to another account. PostgreSQL RLS and grants remain authoritative. Zero affected rows are treated as unavailable. Server-confirmed results update the exact collection cache and revalidate it.

New and edited names are trimmed and limited to 100 Unicode characters. Blank names and control characters are rejected. Descriptions are trimmed, may be empty, and are limited to 4,000 characters. New workspaces use the database default task view. The settings form stores either List or Board for M4.4. Forms preserve edits after recoverable errors and block duplicate submissions. Raw backend errors stay out of the UI.

Workspace deletion requires an exact name confirmation and warns about permanent cascade deletion of dependent projects, tasks, milestones, labels and links. The client waits for a returned ID and discards the deleted row and stale selection. The scoped route observes the successful deletion in the account's mutation cache and resolves another accessible workspace or onboarding even if the confirmation form has already unmounted. The result is tied to the originating history entry. Cancel returns to workspace settings without a write.

## Interaction and verification

The compact and expanded rails share a native workspace disclosure with real links. Its choices indicate the active workspace. Escape closes it and returns focus, clicking outside dismisses it, and selection navigates to the chosen workspace overview. Mobile exposes the disclosure inside the existing navigation panel. Form errors are associated with their fields and focus moves to the first invalid field on submit.

The deterministic tests use mocked SDK boundaries and exercise saved selection, direct routes, navigation, error/empty distinctions, confirmed mutations, cancellation and account transitions. A separate opt-in hosted check used the actual workspace service and two verified development sessions to create, list, update and delete dedicated fixtures. Both cross-account mutations and a mismatched session write were rejected and the fixtures were removed. The in-app browser independently verified guest redirection for a protected direct link, login keyboard validation and reflow at 1366 × 768 and 360 × 800. The hosted service run does not cover signed-in browser interactions.

### Remaining signed-in browser checks

This checklist drove the completed M4.1 browser run. See the [re-verification record](PROJECT_STATUS.md#m41-remediation-and-re-verification) for results.

1. Run `pnpm build` followed by `pnpm preview --host 127.0.0.1`. Sign in locally with a dedicated verified account that has no existing workspaces. Do not copy credentials or tokens into a report.
2. Create a disposable workspace from onboarding, create a second from the management list, and switch between them from both expanded and collapsed rails. Verify overview content, a refresh, and Back/Forward. Open a valid settings URL directly. Edit name, description, and task-view preference, and confirm the management list and switcher reflect the saved values.
3. With the two test accounts, open a fixture URL owned by the other account and verify the generic unavailable state. Sign out and sign in as the other account in the same browser. Check that no prior workspace names appear.
4. On fixtures created for this run, cancel deletion once, confirm deletion using the exact name, and delete the last fixture to confirm onboarding. Leave existing workspaces untouched.
5. Repeat the workspace switcher, onboarding, management, settings and confirmation layout at 1366 × 768, 1024 × 768, 768 × 1024, 390 × 844 and 360 × 800. Check long names, keyboard focus, Escape, outside dismissal, text zoom, reduced motion, and Light, Dark and System themes. The full M2 visual matrix remains tracked separately.

The workspace collection is intended for the personal workspace scale and uses one request. Large-account pagination and section-specific workspace queries can be reconsidered with observed usage. Project/task CRUD, operational task views, other product modules and deployment remain separate milestones.

## Workspace and project navigation

Projects now use the workspace-scoped route branch. Changing the active workspace never carries a project ID into the new workspace. A mismatched project deep link keeps the requested workspace context and shows a neutral unavailable state. [Project management](PROJECT_MANAGEMENT.md)
