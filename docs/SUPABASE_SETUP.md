# Supabase development setup

Use a dedicated development Supabase project or an isolated local stack. The first versioned migration adds private profiles. The workspace migration is a separate step below. Apply it only after confirming the target is a development environment and you are authorized to change it.

## Hosted development project

1. Create or select a development project in the Supabase Dashboard. Copy its project API URL from **Connect** and its publishable key from **Settings → API Keys**. Legacy projects may use the `anon` JWT under the same variable name.
2. Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL` to the project origin and `VITE_SUPABASE_PUBLISHABLE_KEY` to the public key. Restart Vite after changes. Keep secret keys and the legacy `service_role` key out of Vite, Git, screenshots and chat.
3. In Authentication settings, enable the Email provider and email confirmations. Set the minimum password length to 12. Review Auth rate limits for your delivery provider. Do not enable unaudited providers or relax confirmation for testing.
4. In **Authentication → URL Configuration**, set the Site URL to the environment's application origin, such as `http://localhost:5173`. Allow the exact callback URLs `http://localhost:5173/auth/callback` and, if testing Vite preview, `http://localhost:4173/auth/callback`. Choose a consistent host string. Add a separate exact URL for each approved HTTPS environment.
5. Keep the Confirm signup and Reset password email templates linked with `{{ .ConfirmationURL }}`. Preserve the complete URL, including the SDK's flow ID, through the redirect. Disable email-link rewriting or tracking for Auth email if it corrupts or prefetches verification links.
6. From the root, using an authenticated Supabase CLI, verify the linked development project and review the dry run before applying the migration.

   ```sh
   pnpm exec supabase login
   pnpm exec supabase link --project-ref YOUR_DEVELOPMENT_PROJECT_REF
   pnpm exec supabase db push --remote --dry-run
   pnpm exec supabase db push --remote
   pnpm exec supabase gen types --lang typescript --remote --schema public > /tmp/devspace-database.types.ts
   ```

   Inspect the generated output before replacing `src/shared/lib/supabase/database.types.ts` and run `pnpm check`. The repository preserves the owner-generated profile types. Milestone 4.0 workspace entries are catalog-derived and pending regeneration. Format the proposed replacement using the repository Prettier settings and review the diff. Keep the previous version if generation fails.

The default hosted SMTP service is intended for limited testing and may restrict recipients to project-team addresses. Use a configured development SMTP provider for two distinct external test accounts if needed. Never include SMTP credentials in this repository. Supabase publishes provider-specific documentation. [Email templates](https://supabase.com/docs/guides/auth/auth-email-templates) · [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).

## Isolated local stack and SQL tests

With an authorized Supabase CLI and Docker environment, initialize the repository's local CLI config if absent (`pnpm exec supabase init`). In the generated `supabase/config.toml`, set `auth.site_url`, `auth.additional_redirect_urls` and `auth.minimum_password_length` to the development values above and set `auth.email.enable_confirmations` to `true`. Start a fresh isolated stack and run:

```sh
pnpm exec supabase start
pnpm exec supabase db push
pnpm exec supabase test db
pnpm exec supabase gen types --lang typescript --schema public > /tmp/devspace-database.types.ts
```

Use the CLI-reported API URL and publishable/anon key, and its local mail viewer for test links. Run the pgTAP suite against the local development stack only. It inserts fixture Auth users within a transaction, checks grants and policies through `anon` and separate authenticated claims, then rolls back. The suite requires the local pgTAP extension. Use actual user sessions for the Data API checks below.

## Browser and API verification

1. Open `/projects` in a signed-out browser. Confirm login redirect. Register with an isolated mailbox, confirm that the workspace stays guarded, and open the verification link in the same browser and origin used for registration.
2. Sign out and sign in. Reload the workspace and navigate Back and Forward. Check that the intended protected route is restored after sign-in. Confirm an unverified user cannot sign in.
3. At `/settings/profile`, verify a read-only identity email, save a new display name, reload and check that the sidebar reflects it. Sign out and switch accounts. The other profile must never appear.
4. Request a reset. Use the same browser and origin, choose a new password, and verify that the local session ends. Test a used, expired or different-browser link. Check that direct navigation to `/reset-password` cannot reset a password outside the recovery flow.
5. Use the browser DevTools or a separate local script with the public key and access tokens for isolated users A and B. Against `/rest/v1/profiles`, verify self-reads and updates of only `display_name`. The other user's reads and updates return no visible rows. Confirm immutable field updates, client insert/delete, and anonymous read/update are denied. Keep access tokens out of terminal history, recordings, output and docs. Do not use an administrative token as an RLS test subject.
6. Repeat with Light, Dark and System themes at 1366 × 768 and 390 × 844. Tab through forms, validation, theme, navigation and sign-out, and check the console and network. Run `pnpm build` and `pnpm preview --host localhost --port 4173 --strictPort` with the preview callback allowlisted. Repeat login, reload and account sign-out there.

**Troubleshooting.** A setup screen indicates missing or invalid client configuration. A callback opened under another host, browser, browser profile or origin normally lacks the PKCE verifier. Check the exact allowed callback and mail template if a link lands on the wrong page. A missing profile for an existing account calls for migration/backfill verification, not browser insertion. If signup fails after a migration, inspect isolated development Auth and database logs for trigger errors without sharing tokens or personally identifying data.

## Verification record

The project owner confirmed completing the hosted development settings, CLI link, migration, type generation and manual integration checklist. The final audit did not repeat hosted changes. For the results and scope of the independent audit, see [project status](PROJECT_STATUS.md).

## Milestone 4.0 workspace migration

Review `20261210010000_create_workspace_project_model.sql` and confirm that the linked project is the authorized **development** target. The migration requires PostgreSQL 15 or newer. Check the version in the development SQL editor with `show server_version;`. The profile migration must appear in the linked migration history. On an already linked development project, use the installed CLI 3.5.0 commands:

```sh
pnpm exec supabase migration list --remote
pnpm exec supabase db push --remote --dry-run
```

Review the proposed migration list. With approval for hosted changes, apply the reviewed migration and regenerate types into a temporary file:

```sh
pnpm exec supabase db push --remote
pnpm exec supabase migration list --remote
types_tmp="$(mktemp)"
pnpm exec supabase gen types --remote --lang typescript --schema public > "$types_tmp" &&
  test -s "$types_tmp"
```

After successful generation, inspect the temporary file for the six tables and the existing profile, replace `src/shared/lib/supabase/database.types.ts`, format it, and run `pnpm check`. The CLI commands without `--remote` target the local stack. Do not repair remote history or reset hosted data to apply this migration.

Verify Data API behavior using an anonymous client and two disposable user sessions on the approved development target. Check owner-default creation, mutation with `RETURNING`/select, protected fields, reads and mutation counts across users, rejection of sibling-project milestone and label references, and milestone deletion that preserves tasks. Use narrowly scoped fixtures and touch only records created for the smoke test. Do not use a service-role key as a test subject. Record the target version, migration verification and test outcomes without identifiers, tokens or project secrets. [CLI target options](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3) · [RLS matrix](WORKSPACE_PROJECT_DATA_MODEL.md#ownership-rls-and-effective-grants)

## Opt-in hosted Data API verification

From the project root, confirm in the Supabase Dashboard that the configured origin is approved for development test writes. The CLI can label a linked project's main branch `production`. Do not infer that it is a development environment from matching URLs alone. A catalog inspection can be performed without authorizing writes:

```sh
SUPABASE_TELEMETRY_DISABLED=1 pnpm exec supabase db query --remote --read-only --file supabase/verification/hosted_catalog.sql --output-format json
```

The catalog reports metadata only. Verify both versions, all seven tables, RLS, policies, effective grants, foreign keys and the enabled profile trigger. Generate types into a temporary file as described above and compare the formatted artifact with the repository before replacing it.

For the mutation matrix, use two dedicated, distinct, verified accounts in that approved development project. Put only the following values in the ignored `.env.integration.local`. Use a private editor or another secure local mechanism and restrict file access. Do not enter credentials directly into terminal commands.

```dotenv
DEVSPACE_TEST_TARGET_ORIGIN=
DEVSPACE_TEST_EMAIL_A=
DEVSPACE_TEST_PASSWORD_A=
DEVSPACE_TEST_EMAIL_B=
DEVSPACE_TEST_PASSWORD_B=
```

Set the target origin to the same HTTPS origin as the browser configuration in `.env.local`, without a trailing slash. Run:

```sh
node --env-file=.env.local --env-file=.env.integration.local supabase/verification/data_api.ts --run
```

The runner uses the public key, requires confirmed sign-in for both accounts, tests actual PostgREST reads and writes, and attempts cleanup in a finalization step. Success is exit 0 and a cleanup confirmation. It does not run from `pnpm check`. On failure, investigate the named stage. If cleanup reports a remaining workspace, inspect the exact fixture name and UUID under the test owner. If a timeout or process interruption prevented discovery, use the printed `devspace-verify-…` prefix to locate this run's exact workspace names. Remove only fixtures from that run. Keep credentials and tokens out of issue reports.
