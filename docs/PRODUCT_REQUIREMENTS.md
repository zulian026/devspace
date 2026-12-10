# Product requirements

## Confirmed product brief

DevSpace gives individual developers one workspace for software projects, reusable code, technical reference material, and common text utilities. It targets frontend, backend, full-stack, freelance, and independent developers as well as computer science students. Its tagline is “Everything developers need, in one workspace.”

The primary outcome is less context switching during everyday development. A representative workflow is to open a project, update a task, retrieve a code snippet, record a technical note, and format JSON while staying in the same application. The interface prioritizes fast navigation, keyboard access, understandable organization, and responsive desktop-first layouts.

## MVP requirements

Milestones 0–7 define the MVP scope. Delivery details and minimum behaviors below are proposed where the brief leaves room for choice.

| Area | Required capability | Proposed first-release behavior |
| --- | --- | --- |
| Account and preferences | Secure sign-in and individual ownership. Support light and dark themes. | Email/password registration, verification, sign-in, sign-out and reset. Persist the signed-in theme preference with a pre-auth system/light/dark preference on the current browser. |
| Workspaces | Create, edit, delete and switch workspaces. Scope resources and preferences to the workspace. | A workspace list and workspace URLs. Persist a per-workspace preferred task view. Confirm deletion with an explanation of cascading effects. |
| Projects and tasks | Manage projects, statuses, task priorities, labels, due dates, milestones and progress. Provide list and Kanban views. | Fixed status sets, project-scoped task labels, optional milestone per task, and progress derived from completed tasks. Support move-by-status and keyboard controls. |
| Snippets | Create, edit, delete, highlight, select language, organize by folder and tags, mark favorites, search/filter, and copy code. | Workspace-scoped title, description, and code search over the full collection, with paginated results and combinable language, folder, tag and favorite filters. |
| Notes | Markdown authoring and preview, folder organization, autosave, search and filters. | Workspace-scoped title and content search with folder filtering. Use visible save and conflict states. Technical documentation uses the same note model. |
| Utilities | JSON formatting and validation, Base64 encoding and decoding, UUID generation, JWT decoding, URL encoding and decoding, hashing, Unix timestamp conversion, and text comparison. | Browser-local tools with ephemeral input and explicit input errors. JWT output is decoded and unverified. |
| UX and access | Fast, organized UI with predictable loading, empty, error and success states. | Desktop-first shell, responsive navigation, route-local filters, visible focus, and essential keyboard operation. |

## Proposed MVP workflow details

- Project and milestone progress show completed tasks over total tasks. Display an empty state for zero tasks. Tasks may have multiple labels and one milestone. Changes in one task view appear in the other. Custom board ordering and custom statuses are deferred.
- A note can be opened directly from a workspace-scoped URL. Its preview uses the current draft and its save indicator reflects the latest successful persisted revision.
- Utilities start with JSON indentation and syntax errors, Base64 for UTF-8 text, UUID v4, inspection of JWT headers and claims, URL component encoding, SHA-256, Unix seconds and milliseconds with an explicit unit and UTC output, and line-oriented text comparison. Clear input when leaving the tool. Confirm input limits and encoding variants at M7.

## Post-MVP scope

- Milestone 8 adds the API client subject to a transport and credential security review. It covers request editing, responses, history, collections, and environments.
- Milestone 9 adds GitHub repository and issue workflows plus relevant activity with least-privilege access.
- Milestone 10 adds global search, command palette, expanded shortcuts, recent resources, and broader preferences. Module-level search, theme selection, and basic keyboard accessibility are MVP requirements.
- Milestones 11 and 12 provide release hardening and production operations. Their gates apply to the chosen release contents, including an MVP-only production release if prioritized. See the [roadmap](DEVELOPMENT_ROADMAP.md).
- Team collaboration, sharing, real-time co-editing, custom automations, offline sync, and execution of user-supplied code are outside MVP scope.

## Discovery and success criteria

There is no user research baseline yet. Before general release, observe representative individual developers completing the workflow above on seeded workspaces. Record completion, time to locate a known resource, task navigation errors, and recurring usability friction. Compare with participants’ usual workflow if practical. Treat outcome targets as provisional until observations exist and avoid collecting actual code, notes, or credentials for evaluation.
