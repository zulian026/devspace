import { LogOut, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Button, IconButton } from '../../shared/ui/Button';
import { Input, Label } from '../../shared/ui/Fields';
import { useProfile } from './profile-context';
import { useAuth } from './session';
import { useAction } from './use-action';
import { nameField } from './validation';

export function AccountControls({
  compact = false,
  onProfile,
}: {
  compact?: boolean;
  onProfile?: () => void;
}) {
  const { client } = useAuth();
  const { profile } = useProfile();
  const action = useAction();
  const name = profile.status === 'ready' ? profile.name : '';
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toUpperCase();
  return (
    <div className={compact ? 'grid justify-items-center gap-1' : 'grid gap-1'}>
      <div
        className={
          compact
            ? 'grid justify-items-center gap-1'
            : 'flex min-w-0 items-center gap-1'
        }
      >
        <Link
          to="/settings/profile"
          title={compact ? 'Profile settings' : undefined}
          aria-label="Profile settings"
          onClick={(event) => {
            if (
              event.button === 0 &&
              !event.altKey &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey
            )
              onProfile?.();
          }}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-control px-1 py-1 hover:bg-hover"
        >
          <span
            className="grid size-8 shrink-0 place-items-center rounded-control bg-surface text-meta font-semibold"
            aria-hidden="true"
          >
            {initials || <UserRound className="size-4" />}
          </span>
          {!compact && (
            <span className="truncate text-ui">
              {name || 'Profile settings'}
            </span>
          )}
        </Link>
        <IconButton
          label="Sign out"
          title="Sign out"
          disabled={!client || action.pending}
          onClick={() => {
            if (!client) return;
            void action.run(async () => {
              const { error } = await client.auth.signOut({ scope: 'local' });
              if (error) action.setError('Could not sign out. Try again.');
            });
          }}
        >
          <LogOut className="size-4" aria-hidden="true" />
        </IconButton>
      </div>
      {action.error && (
        <p
          role="alert"
          className={`text-meta text-destructive ${compact ? 'text-center' : ''}`}
        >
          {compact ? (
            <>
              <span aria-hidden="true">Retry</span>
              <span className="sr-only">{action.error}</span>
            </>
          ) : (
            action.error
          )}
        </p>
      )}
    </div>
  );
}

function ProfileForm({ name }: { name: string }) {
  const { saveName } = useProfile();
  const action = useAction();
  const [success, setSuccess] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('displayName');
    const parsed = nameField.safeParse(value);
    setSuccess(false);
    if (!parsed.success) {
      action.setError(
        parsed.error.issues[0]?.message ?? 'Enter a valid display name.',
      );
      return;
    }
    void action.run(async () => {
      if (await saveName(parsed.data)) setSuccess(true);
      else action.setError('Could not save your profile. Try again.');
    });
  }
  return (
    <form className="mt-5 grid gap-3" onSubmit={submit} noValidate>
      <div className="grid gap-1">
        <Label htmlFor="profile-name">Display name</Label>
        <Input
          id="profile-name"
          name="displayName"
          autoComplete="name"
          defaultValue={name}
          required
          disabled={action.pending}
          aria-describedby="profile-name-help"
        />
        <p id="profile-name-help" className="text-ui text-secondary">
          Use up to 80 characters.
        </p>
      </div>
      {action.error && (
        <p role="alert" className="text-destructive">
          {action.error}
        </p>
      )}
      {success && <p role="status">Profile saved.</p>}
      <Button
        className="justify-self-start"
        type="submit"
        disabled={action.pending}
      >
        {action.pending ? 'Saving…' : 'Save changes'}
      </Button>
    </form>
  );
}

export function ProfilePage() {
  const { state } = useAuth();
  const { profile } = useProfile();
  if (state.status !== 'authenticated') return null;
  return (
    <section className="max-w-100">
      <h1 className="ds-page-heading">Profile settings</h1>
      <p className="mt-2 text-secondary">
        Manage the name displayed in DevSpace.
      </p>
      <div className="mt-5 grid gap-1">
        <Label htmlFor="profile-email">Email address</Label>
        <Input
          id="profile-email"
          type="email"
          value={state.user.email}
          readOnly
        />
      </div>
      {profile.status === 'ready' && <ProfileForm name={profile.name} />}
      {profile.status === 'loading' && (
        <p className="mt-4" role="status">
          Loading profile…
        </p>
      )}
      {profile.status === 'missing' && (
        <p className="mt-4" role="alert">
          Your profile is missing. Contact the project administrator.
        </p>
      )}
      {profile.status === 'error' && (
        <p className="mt-4" role="alert">
          Could not load your profile. Reload the page and try again.
        </p>
      )}
    </section>
  );
}
