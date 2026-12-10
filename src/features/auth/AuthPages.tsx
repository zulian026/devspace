import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { Button } from '../../shared/ui/Button';
import { Input, Label } from '../../shared/ui/Fields';
import { AuthUnavailable } from './access';
import { useAuth } from './session';
import { useAction } from './use-action';
import {
  emailSchema,
  loginSchema,
  registerSchema,
  resetSchema,
} from './validation';

const emailNotice =
  'If this address is eligible, check your inbox for the next step.';
const rateLimit = 'Too many requests. Wait before trying again.';
const callbackUrl = () =>
  new URL('/auth/callback', window.location.origin).href;

function Screen({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  useEffect(() => {
    document.title = `${title} | DevSpace`;
  }, [title]);
  return (
    <>
      <h1 className="ds-page-heading">{title}</h1>
      <p className="mb-6 mt-2 text-secondary">{description}</p>
      {children}
    </>
  );
}

function Field({
  name,
  label,
  type = 'text',
  autoComplete,
  visible,
}: {
  name: string;
  label: string;
  type?: string;
  autoComplete: string;
  visible?: boolean;
}) {
  return (
    <div className="grid gap-1">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        type={visible ? 'text' : type}
        autoComplete={autoComplete}
        required
      />
    </div>
  );
}

function AuthLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="text-accent-text underline underline-offset-4">
      {children}
    </Link>
  );
}

function Message({ error, notice }: { error: string; notice?: string }) {
  if (error)
    return (
      <p role="alert" className="text-destructive">
        {error}
      </p>
    );
  return notice ? (
    <p role="status" className="text-secondary">
      {notice}
    </p>
  ) : null;
}

function formValues(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

function throttled(error: {
  status?: number | undefined;
  code?: string | undefined;
}) {
  return error.status === 429 || error.code === 'over_email_send_rate_limit';
}

export function LoginPage() {
  const { client } = useAuth();
  const action = useAction();
  const [visible, setVisible] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    const result = loginSchema.safeParse(formValues(event));
    if (!result.success) {
      action.setError(result.error.issues[0]?.message ?? 'Check the form.');
      return;
    }
    if (!client) return;
    await action.run(async () => {
      const { error } = await client.auth.signInWithPassword(result.data);
      if (error) {
        const message = throttled(error)
          ? rateLimit
          : error.code === 'email_not_confirmed'
            ? 'Verify your email before signing in.'
            : error.code === 'invalid_credentials'
              ? 'Email or password is incorrect.'
              : 'Sign-in is unavailable. Try again.';
        action.setError(message);
      }
    });
  }

  return (
    <Screen title="Sign in" description="Sign in to your DevSpace account.">
      <form className="grid gap-4" onSubmit={submit} noValidate>
        <Field name="email" label="Email" type="email" autoComplete="email" />
        <Field
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          visible={visible}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="ghost"
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            Show password
          </Button>
          <AuthLink to="/forgot-password">Forgot password?</AuthLink>
        </div>
        <Message error={action.error} />
        <Button type="submit" variant="primary" disabled={action.pending}>
          {action.pending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-4">
        <AuthLink to="/register">Create an account</AuthLink>
      </p>
    </Screen>
  );
}

export function RegisterPage() {
  const { client } = useAuth();
  const action = useAction();
  const navigate = useNavigate();

  async function submit(event: FormEvent<HTMLFormElement>) {
    const result = registerSchema.safeParse(formValues(event));
    if (!result.success) {
      action.setError(result.error.issues[0]?.message ?? 'Check the form.');
      return;
    }
    if (!client) return;
    await action.run(async () => {
      const { email, password, displayName } = result.data;
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: callbackUrl(),
          data: { display_name: displayName },
        },
      });
      if (error && throttled(error)) {
        action.setError(rateLimit);
        return;
      }
      if (
        error &&
        error.code !== 'user_already_exists' &&
        error.code !== 'email_exists'
      ) {
        action.setError(
          'Registration could not be completed. Check your details and try again.',
        );
        return;
      }
      if (!data.session) await navigate('/verify-email', { replace: true });
    });
  }

  return (
    <Screen
      title="Create an account"
      description="Use your email address to start with DevSpace."
    >
      <form className="grid gap-4" onSubmit={submit} noValidate>
        <Field
          name="displayName"
          label="Display name"
          autoComplete="nickname"
        />
        <Field name="email" label="Email" type="email" autoComplete="email" />
        <Field
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
        />
        <Field
          name="confirmation"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
        />
        <p className="text-ui text-secondary">Use at least 12 characters.</p>
        <Message error={action.error} />
        <Button type="submit" variant="primary" disabled={action.pending}>
          {action.pending ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
      <p className="mt-4">
        <AuthLink to="/login">Back to sign in</AuthLink>
      </p>
    </Screen>
  );
}

export function EmailPage({ mode }: { mode: 'verify' | 'forgot' }) {
  const { client, state } = useAuth();
  const action = useAction();
  const [notice, setNotice] = useState('');
  const [cooling, setCooling] = useState(false);
  const cooldown = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(cooldown.current), []);
  const verify = mode === 'verify';

  async function submit(event: FormEvent<HTMLFormElement>) {
    const result = emailSchema.safeParse(formValues(event));
    if (!result.success) {
      action.setError('Enter a valid email address.');
      return;
    }
    if (!client || cooling) return;
    await action.run(async () => {
      const { email } = result.data;
      const { error } = verify
        ? await client.auth.resend({
            email,
            type: 'signup',
            options: { emailRedirectTo: callbackUrl() },
          })
        : await client.auth.resetPasswordForEmail(email, {
            redirectTo: callbackUrl(),
          });
      setCooling(true);
      cooldown.current = window.setTimeout(() => setCooling(false), 60_000);
      if (error && throttled(error)) action.setError(rateLimit);
      else setNotice(emailNotice);
    });
  }

  if (state.status === 'unavailable' || state.status === 'error')
    return <AuthUnavailable />;
  if (state.status === 'recovery')
    return <Navigate to="/reset-password" replace />;
  if (state.status === 'authenticated') return <Navigate to="/" replace />;
  return (
    <Screen
      title={verify ? 'Verify your email' : 'Reset your password'}
      description={
        verify
          ? `${emailNotice} Open the link in the browser you used to register.`
          : 'Request a reset link and open it in this browser.'
      }
    >
      <form className="grid gap-4" onSubmit={submit} noValidate>
        <Field name="email" label="Email" type="email" autoComplete="email" />
        <Message error={action.error} notice={notice} />
        <Button
          type="submit"
          variant="primary"
          disabled={
            action.pending || cooling || state.status === 'initializing'
          }
        >
          {action.pending
            ? 'Sending…'
            : cooling
              ? 'Wait before resending'
              : verify
                ? 'Resend verification email'
                : 'Send reset instructions'}
        </Button>
      </form>
      <p className="mt-4">
        <AuthLink to="/login">Back to sign in</AuthLink>
      </p>
    </Screen>
  );
}

export function ResetPasswordPage() {
  const { client, state } = useAuth();
  const action = useAction();
  const [visible, setVisible] = useState(false);
  const [saved, setSaved] = useState(false);
  const navigate = useNavigate();

  async function endRecovery() {
    if (!client) return;
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error)
      action.setError('Could not end this session. Try signing out again.');
    else await navigate('/login', { replace: true });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    const result = resetSchema.safeParse(formValues(event));
    if (!result.success) {
      action.setError(result.error.issues[0]?.message ?? 'Check the form.');
      return;
    }
    if (!client || state.status !== 'recovery' || saved) return;
    await action.run(async () => {
      const { error } = await client.auth.updateUser({
        password: result.data.password,
      });
      if (error) {
        action.setError(
          throttled(error)
            ? rateLimit
            : 'The password could not be updated. Choose a different password or request a new link.',
        );
        return;
      }
      setSaved(true);
      await endRecovery();
    });
  }

  if (state.status === 'initializing')
    return <p role="status">Checking recovery session…</p>;
  if (state.status === 'unavailable' || state.status === 'error')
    return <AuthUnavailable />;
  if (state.status !== 'recovery')
    return (
      <Screen
        title="Recovery link required"
        description="Open a valid password reset link in the browser that requested it."
      >
        <AuthLink to="/forgot-password">Request a new link</AuthLink>
      </Screen>
    );

  return (
    <Screen
      title="Choose a new password"
      description="Use at least 12 characters. You will sign in again after the update."
    >
      {saved ? (
        <p role="status" className="mb-4">
          Password updated.
        </p>
      ) : (
        <form className="grid gap-4" onSubmit={submit} noValidate>
          <Field
            name="password"
            label="New password"
            type="password"
            autoComplete="new-password"
            visible={visible}
          />
          <Field
            name="confirmation"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            visible={visible}
          />
          <Button
            variant="ghost"
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            Show password
          </Button>
          <Button type="submit" variant="primary" disabled={action.pending}>
            {action.pending ? 'Updating…' : 'Update password'}
          </Button>
        </form>
      )}
      <Message error={action.error} />
      <Button
        className="mt-4"
        variant="ghost"
        disabled={action.pending}
        onClick={() => void action.run(endRecovery)}
      >
        {saved ? 'Finish signing out' : 'Cancel recovery'}
      </Button>
    </Screen>
  );
}
