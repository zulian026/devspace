# Authentication and profiles

DevSpace uses one typed Supabase browser client. The authentication provider restores the SDK session, listens synchronously for changes and exposes identity and lifecycle state. The SDK owns token persistence and refresh. React holds the minimum identity fields. A late initialization response cannot override a newer auth event. Supabase session storage is readable by JavaScript and does not provide HttpOnly cookie protection.

## Routes and lifecycle

- Guest routes are `/login`, `/register` and `/forgot-password`. A pending session displays a status without rendering protected content. Authenticated users go to an allowlisted workspace destination.
- `/verify-email`, `/auth/callback` and `/reset-password` handle email flows. Reset requires the SDK's recovery event or the matching marker restored for that identity. This marker is a UI routing signal, never a server authorization claim.
- Workspace routes and `/settings/profile` use the existing layout beneath a session guard. Unknown authenticated paths retain the not-found page. Return navigation accepts only registered paths and preserves neither queries nor fragments. The hosting fallback must serve the SPA for direct links, including the callback.
- Missing or invalid configuration displays a setup state and creates no client. Session restore failures display a recoverable error. Transient SDK and profile failure details stay outside user-facing messages.

Signup sends a validated display name as untrusted metadata. Supabase manages password handling, confirmation and email rate limits. A returned user without a session goes to a neutral verification screen, with an SDK resend action and a browser cooldown. Outbound recovery and resend use the fixed same-origin callback. Both require the browser and origin that hold the PKCE verifier.

Automatic callback detection is disabled. The callback scrubs code and related parameters from the browser entry, then exchanges once per mounted callback, including React StrictMode's effect replay. Supabase validates the code and verifier and emits the trusted recovery event for reset. A missing, stale or rejected link can be replaced by a fresh request. Recovery locks the workspace UI pending reset or cancellation. Updating the password ends the local session upon successful sign-out.

Sign-out uses SDK scope `local` and removes in-memory private profile data when the auth event arrives. A session-ending event opens sign-in without the previous session's return destination. A fresh visit to an allowlisted protected deep link can still resume that destination after sign-in. Existing access tokens can remain valid until expiration. SDK browser storage holds the session and PKCE verifier. DevSpace stores a recovery user identifier only for the active recovery path and clears it on sign-out. The theme remains browser-local and survives sign-out.

## Database authorization

[`profiles`](DATABASE_DESIGN.md) uses the Auth user UUID as its primary and cascading foreign key. The signup trigger accepts a bounded name or defaults to `Developer`. The migration backfills missing rows for existing users. A trigger failure can block signup. Row Level Security and column-level grants protect ownership and timestamps. The profile provider filters by the current ID, aborts stale work and is remounted when identity changes. RLS remains the security boundary. The browser never inserts a missing profile row. An authenticated user can change their display name and see their read-only identity email. Account deletion, email changes and profile images are outside scope.

The Vitest suite exercises the UI with SDK mocks. The SQL test file checks trigger behavior and the two-user and anonymous policy matrix when run locally. The owner confirmed live email, account and profile flows on hosted development. See project status for evidence attribution and pending independent checks. [Supabase setup](SUPABASE_SETUP.md) · [Testing strategy](TESTING_STRATEGY.md) · [Security](SECURITY.md).

Vite validates the Supabase origin and public key on the build side. Browser modules receive only those two settings when both are valid. If the local session ends during callback completion, the UI offers a fresh link instead of continuing to wait.
