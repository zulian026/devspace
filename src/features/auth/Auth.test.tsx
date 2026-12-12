// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { App } from '../../app/App';
import { sampleWorkspace, sessionFor, testClient } from './test-client';
import { safeDestination } from './validation';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
});
afterEach(cleanup);

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function visit(path: string, sdk = testClient()) {
  window.history.replaceState(null, '', path);
  render(
    <StrictMode>
      <App client={sdk.client} />
    </StrictMode>,
  );
  return sdk;
}

const button = (name: string) => screen.getByRole('button', { name });
const field = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name, { exact: true }), {
    target: { value },
  });

test('waits for session restoration and preserves a login return destination', async () => {
  const notes = '/w/' + sampleWorkspace.id + '/notes';
  const sdk = visit(notes);
  expect(screen.getByRole('status').textContent).toContain('Restoring');
  expect(screen.queryByRole('heading', { name: 'Notes' })).toBeNull();
  await screen.findByRole('heading', { name: 'Sign in' });
  fireEvent.click(button('Sign in'));
  expect(screen.getByRole('alert').textContent).toMatch(/email/i);
  expect(sdk.auth.signInWithPassword).not.toHaveBeenCalled();
  field('Email', 'dev@example.test');
  field('Password', 'example passphrase');
  fireEvent.click(button('Show password'));
  expect(
    screen.getByLabelText('Password', { exact: true }).getAttribute('type'),
  ).toBe('text');
  fireEvent.click(button('Sign in'));
  await screen.findByRole('heading', { name: 'Notes' });
  expect(window.location.pathname).toBe(notes);
});

test('does not overwrite a later sign-out with a stale restored session', async () => {
  const sdk = testClient();
  const prior = sessionFor();
  const { promise, resolve } = deferred<{
    data: { session: typeof prior };
    error: null;
  }>();
  sdk.auth.getSession.mockReturnValue(promise);
  visit('/notes', sdk);
  expect(screen.getByRole('status').textContent).toMatch(/restoring/i);
  act(() => sdk.emit('SIGNED_OUT', null));
  await screen.findByRole('heading', { name: 'Sign in' });
  await act(async () => resolve({ data: { session: prior }, error: null }));
  expect(window.location.pathname).toBe('/login');
  expect(screen.queryByRole('heading', { name: 'Notes' })).toBeNull();
  expect(sdk.loadProfile).not.toHaveBeenCalled();
});

test('rejects unsafe and unsupported return paths', () => {
  const projects = '/w/' + sampleWorkspace.id + '/projects';
  const detail = projects + '/a1000000-0000-4000-8001-000000000001';
  expect(safeDestination('/settings/profile/')).toBe('/settings/profile');
  for (const path of [projects + '/new', detail, detail + '/settings/delete']) {
    expect(safeDestination(path + '/')).toBe(path);
  }
  for (const value of [
    '//evil.test',
    'https://evil.test',
    '/\\evil.test',
    '/%2fexample.test',
    '/login',
    '/notes?x=bad',
    projects + '/new/settings',
    projects + '/%2fexample.test',
    detail + '/unknown',
    {},
  ]) {
    expect(safeDestination(value)).toBe('/');
  }
});

test('blocks duplicate sign-in submissions and maps SDK errors to safe messages', async () => {
  const sdk = testClient();
  const { promise, resolve } = deferred<{
    error: { code: string };
  }>();
  sdk.auth.signInWithPassword.mockReturnValueOnce(promise);
  visit('/login', sdk);
  await screen.findByRole('heading', { name: 'Sign in' });
  field('Email', 'dev@example.test');
  field('Password', 'example passphrase');
  const submit = button('Sign in');
  fireEvent.click(submit);
  expect(submit.hasAttribute('disabled')).toBe(true);
  const form = submit.closest('form');
  if (!form) throw new Error('Expected the sign-in form.');
  fireEvent.submit(form);
  expect(sdk.auth.signInWithPassword).toHaveBeenCalledTimes(1);
  resolve({ error: { code: 'invalid_credentials' } });
  expect((await screen.findByRole('alert')).textContent).toBe(
    'Email or password is incorrect.',
  );
});

test('registration checks confirmation and a signup without a session goes to neutral verification', async () => {
  const sdk = visit('/register');
  await screen.findByRole('heading', { name: 'Create an account' });
  field('Display name', 'Sample Developer');
  field('Email', 'dev@example.test');
  field('Password', 'example passphrase');
  field('Confirm password', 'wrong confirmation');
  fireEvent.click(button('Create account'));
  expect(screen.getByRole('alert').textContent).toBe('Passwords must match.');
  expect(sdk.auth.signUp).not.toHaveBeenCalled();
  field('Confirm password', 'example passphrase');
  fireEvent.click(button('Create account'));
  await screen.findByRole('heading', { name: 'Verify your email' });
  field('Email', 'dev@example.test');
  fireEvent.click(button('Resend verification email'));
  expect((await screen.findByRole('status')).textContent).toMatch(/eligible/);
  expect(button('Wait before resending').hasAttribute('disabled')).toBe(true);
  expect(sdk.auth.resend).toHaveBeenCalledTimes(1);
});

test('an existing session skips guest routes, while an ordinary session cannot enter reset mode', async () => {
  const sdk = visit('/login', testClient(sessionFor()));
  await screen.findByRole('heading', { name: 'Your developer workspace' });
  act(() => {
    window.history.pushState(null, '', '/reset-password');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await screen.findByRole('heading', { name: 'Recovery link required' });
  expect(sdk.auth.updateUser).not.toHaveBeenCalled();
});

test('exchanges a callback once under StrictMode and removes its URL parameters', async () => {
  const sdk = visit('/auth/callback?code=test-code&sb_flow_id=flow-id');
  await screen.findByRole('heading', { name: 'Your developer workspace' });
  expect(sdk.auth.exchangeCodeForSession).toHaveBeenCalledExactlyOnceWith(
    'test-code',
    { flowId: 'flow-id' },
  );
  expect(window.location.search).toBe('');
});

test('a failed callback clears the URL and provides recovery navigation', async () => {
  const sdk = testClient();
  sdk.auth.exchangeCodeForSession.mockResolvedValueOnce({
    data: { session: sessionFor() },
    error: { code: 'pkce_verifier_not_found' },
  });
  visit('/auth/callback?code=expired', sdk);
  await screen.findByRole('heading', {
    name: 'This link could not be verified',
  });
  expect(window.location.href).toBe(`${window.location.origin}/auth/callback`);
  expect(
    screen.getByRole('link', { name: 'Reset password' }).getAttribute('href'),
  ).toBe('/forgot-password');
});

test('stops waiting when the session ends while the callback completes', async () => {
  const sdk = testClient();
  sdk.auth.exchangeCodeForSession.mockImplementationOnce(async () => {
    const next = sessionFor();
    sdk.emit('SIGNED_IN', next);
    sdk.emit('SIGNED_OUT', null);
    return { data: { session: next }, error: null };
  });
  visit('/auth/callback?code=verification-code', sdk);
  await screen.findByRole('heading', {
    name: 'This link could not be verified',
  });
  expect(
    screen.queryByRole('heading', { name: 'Your developer workspace' }),
  ).toBeNull();
});

test('only the SDK recovery event admits password reset, followed by local sign-out', async () => {
  const sdk = testClient();
  sdk.auth.exchangeCodeForSession.mockImplementationOnce(async () => {
    const next = sessionFor();
    sdk.emit('PASSWORD_RECOVERY', next);
    return { data: { session: next }, error: null };
  });
  visit('/auth/callback?code=recovery', sdk);
  await screen.findByRole('heading', { name: 'Choose a new password' });
  field('New password', 'new example passphrase');
  field('Confirm new password', 'new example passphrase');
  fireEvent.click(button('Update password'));
  await screen.findByRole('heading', { name: 'Sign in' });
  expect(sdk.auth.updateUser).toHaveBeenCalledExactlyOnceWith({
    password: 'new example passphrase',
  });
  expect(sdk.auth.signOut).toHaveBeenCalledExactlyOnceWith({ scope: 'local' });
  expect(localStorage.getItem('devspace.auth.recovery-user')).toBeNull();
});

test('requests recovery with a fixed callback and neutral confirmation', async () => {
  const sdk = visit('/forgot-password');
  await screen.findByRole('heading', { name: 'Reset your password' });
  field('Email', 'dev@example.test');
  fireEvent.click(button('Send reset instructions'));
  expect((await screen.findByRole('status')).textContent).toMatch(/eligible/);
  expect(sdk.auth.resetPasswordForEmail).toHaveBeenCalledExactlyOnceWith(
    'dev@example.test',
    {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  );
});

test('loads and updates the signed-in user profile, then clears it on logout', async () => {
  const sdk = visit('/settings/profile', testClient(sessionFor()));
  const input = await screen.findByLabelText<HTMLInputElement>('Display name');
  expect(input.value).toBe('Sample Developer');
  expect(screen.getByLabelText('Email address').hasAttribute('readonly')).toBe(
    true,
  );
  field('Display name', '  Updated Name  ');
  fireEvent.click(button('Save changes'));
  await screen.findByText('Profile saved.');
  expect(sdk.saveProfile).toHaveBeenCalledExactlyOnceWith(
    'Updated Name',
    'user-a',
  );
  fireEvent.click(button('Sign out'));
  await screen.findByRole('heading', { name: 'Sign in' });
  expect(screen.queryByText('Updated Name')).toBeNull();
  expect(sdk.auth.signOut).toHaveBeenCalledExactlyOnceWith({ scope: 'local' });
});

test('ignores delayed profile reads from a previous identity and handles missing rows', async () => {
  const sdk = testClient(sessionFor());
  const { promise, resolve } = deferred<{
    data: { display_name: string };
    error: null;
  }>();
  sdk.loadProfile.mockImplementation((id) =>
    id === 'user-a' ? promise : Promise.resolve({ data: null, error: null }),
  );
  visit('/settings/profile', sdk);
  await waitFor(() => expect(sdk.loadProfile).toHaveBeenCalledWith('user-a'));
  act(() => sdk.emit('SIGNED_IN', sessionFor('user-b')));
  await waitFor(() => expect(sdk.loadProfile).toHaveBeenCalledWith('user-b'));
  await act(async () =>
    resolve({ data: { display_name: 'Private A' }, error: null }),
  );
  expect(screen.queryByText('Private A')).toBeNull();
  expect((await screen.findByRole('alert')).textContent).toMatch(
    /profile is missing/i,
  );
});

test('missing client configuration leaves protected content unavailable', async () => {
  render(<App client={null} />);
  expect(
    screen.getByRole('heading', { name: 'Authentication setup required' }),
  ).toBeTruthy();
  expect(
    screen.queryByRole('navigation', { name: 'Primary navigation' }),
  ).toBeNull();
});
