# Project management

Projects belong to one personal workspace. An authenticated owner can list, create, view, edit, archive, restore, or permanently delete projects there. The feature uses the existing `public.projects` table, generated Supabase types, scoped grants, and RLS. See [workspace and project data model](WORKSPACE_PROJECT_DATA_MODEL.md).

## Routes and lifecycle

| Route relative to `/w/:workspaceId/projects` | Behavior |
| --- | --- |
| `/` | List projects in the validated workspace. |
| `/new` | Create a project and open its server-confirmed detail. |
| `/:projectId` | Read one project in that workspace. |
| `/:projectId/settings` | Edit the name, description and status. Archive or choose a restore status. |
| `/:projectId/settings/delete` | Review the cascade and confirm permanent deletion. |

The existing `/projects` entry redirects to the active workspace. The workspace guard runs first. A malformed UUID skips the project request. A missing or inaccessible project or one belonging to another workspace displays the same unavailable page in the current workspace. Auth return paths recognize only the registered project routes and valid IDs.

| Status | Meaning |
| --- | --- |
| Planned | Work is planned. |
| Active | Work is in progress. |
| Completed | Work is complete. |
| Archived | Removed from the default list and available through the Archived filter and authorized deep links. |

Archiving updates the status only. Restore defaults to Planned and the user can explicitly choose Planned, Active, or Completed. No previous status is stored. Status changes leave descendant rows untouched. Deletion requires the exact current project name and identifies the parent workspace. The database cascades to tasks, milestones, labels and task-label associations. The parent workspace and other projects remain. A successful delete returns to Projects in the same workspace. Failure keeps the confirmation and its input available for retry.

## Service and cache

`project-service.ts` validates response rows and accepts only the fields defined by the existing database grants. Create sends `workspace_id`, `name`, `description`, and `status`. Edits send `name`, `description`, and `status`. Archive and restore send `status` alone. Detail, update and delete include both workspace and project UUIDs. A delete verifies the exact returned ID. Zero-row updates or deletes become unavailable errors. Mutations bind the SDK-managed bearer to the initiating account. No token is logged or stored by this feature.

`project-queries.ts` uses `['projects', userId, workspaceId]` as its prefix, with `'list'` or `'detail', projectId` appended. The protected app replaces the QueryClient when the authenticated identity changes. Queries accept cancellation signals. Once a write succeeds, the initiating scope receives the confirmed row or removes the deleted detail cache, then the exact list is invalidated. A late create cannot redirect an unmounted editor. Deletion observes the mutation result for the current identity, workspace, project and route entry. A submitted database change can still complete after leaving the page.

## List, forms, and accessibility

Search uses the fetched names and descriptions and stays local to the page. Status and sort are shareable URL values with safe defaults. The default view excludes archived projects and orders by most recently updated. The list also supports sorting by name or creation time. The service reads in UUID order using bounded keyset pages so the local filters include the whole workspace collection. Pagination UI and server-side search can be reconsidered if real workspace workloads require them.

Names are trimmed, constrained to 1–100 Unicode code points, and reject control characters. Descriptions accept up to 4,000 code points, preserve internal whitespace, and store blank input as null. The UI uses semantic headings and breadcrumbs, labelled native controls, text status labels, visible focus, and the shared workspace shell. Toolbars stack on narrow screens and long text wraps. First invalid fields receive focus, pending writes disable their submit controls, and recoverable errors preserve input. Empty, filtered-empty, unavailable, loading, and retry states have distinct messages. Backend diagnostics stay out of the UI.

## Verification and limitations

See [test layers and browser P1–P9](TESTING_STRATEGY.md#milestone-42-project-verification) and [measured results](PROJECT_STATUS.md#milestone-42-project-management). Hosted tests use an explicitly opted-in development origin, a publishable key, two verified test accounts, and disposable fixtures. Task operations, milestone editing, progress calculations, ownership transfer, undo, and bulk changes are outside this workflow.
