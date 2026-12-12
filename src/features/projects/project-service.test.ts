import { createClient } from '@supabase/supabase-js';
import { expect, test, vi } from 'vitest';
import type { Database } from '../../shared/lib/supabase/database.types';
import { sessionFor } from '../auth/test-client';
import {
  projectErrorMessage,
  ProjectError,
  projectService,
  retryProjectQuery,
} from './project-service';

const workspace = 'a1000000-0000-4000-8000-000000000081';
const id = 'a1000000-0000-4000-8001-000000000001';
const timestamp = '2026-12-12T01:00:00+00:00';
const row = {
  id,
  workspace_id: workspace,
  name: 'Example',
  description: null,
  status: 'active',
  created_at: timestamp,
  updated_at: timestamp,
};
const input = {
  id,
  workspace_id: 'untrusted',
  updated_at: 'untrusted',
  name: ' Example ',
  description: null,
  status: 'active',
} as const;

function client() {
  const request = vi.fn<typeof fetch>();
  const sdk = createClient<Database>('https://example.test', 'test-key', {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    global: { fetch: request },
  });
  const getSession = vi
    .spyOn(sdk.auth, 'getSession')
    .mockResolvedValue({ data: { session: sessionFor() }, error: null });
  function capture(index: number) {
    const call = request.mock.calls[index];
    if (!call) throw Error('Expected SDK request');
    const [url, init] = call;
    return {
      method: init?.method,
      params: new URL(String(url)).searchParams,
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      authorization: new Headers(init?.headers).get('authorization'),
    };
  }
  return { sdk, request, capture, getSession };
}

test('projects send only permitted fields and match both keys on existing rows', async () => {
  const { sdk, request, capture } = client();
  request
    .mockResolvedValueOnce(Response.json(row))
    .mockResolvedValueOnce(Response.json([row]))
    .mockResolvedValueOnce(Response.json([{ ...row, status: 'archived' }]))
    .mockResolvedValueOnce(Response.json([{ id }]));
  await projectService.create(sdk, 'user-a', workspace, input);
  await projectService.update(sdk, 'user-a', workspace, id, input);
  await projectService.update(sdk, 'user-a', workspace, id, {
    status: 'archived',
  });
  await expect(
    projectService.remove(sdk, 'user-a', workspace, id),
  ).resolves.toBe(id);

  expect(capture(0).body).toEqual({
    workspace_id: workspace,
    name: 'Example',
    description: null,
    status: 'active',
  });
  expect(capture(1).body).toEqual({
    name: 'Example',
    description: null,
    status: 'active',
  });
  expect(capture(2).body).toEqual({ status: 'archived' });
  expect(capture(3).method).toBe('DELETE');
  for (const index of [1, 2, 3]) {
    expect(capture(index).params.get('id')).toBe('eq.' + id);
    expect(capture(index).params.get('workspace_id')).toBe('eq.' + workspace);
    expect(capture(index).authorization).toBe(
      'Bearer ' + sessionFor().access_token,
    );
  }
});

test('list preserves workspace scope on every page and detail matches both keys', async () => {
  const { sdk, request, capture } = client();
  request
    .mockResolvedValueOnce(Response.json([row]))
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json([row]));
  const signal = new AbortController().signal;
  await expect(projectService.list(sdk, workspace, signal)).resolves.toEqual([
    row,
  ]);
  await expect(
    projectService.detail(sdk, workspace, id, signal),
  ).resolves.toEqual(row);
  for (const idx of [0, 1, 2]) {
    expect(capture(idx).params.get('workspace_id')).toBe('eq.' + workspace);
  }
  expect(capture(0).params.get('id')).toBeNull();
  expect(capture(1).params.get('id')).toBe('gt.' + id);
  expect(capture(2).params.get('id')).toBe('eq.' + id);
});

test('missing mutations, wrong account and denied access fail safely', async () => {
  const { sdk, request, getSession } = client();
  request
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(
      Response.json(
        { code: '42501', message: 'internal detail' },
        { status: 403 },
      ),
    );
  await expect(
    projectService.update(sdk, 'user-a', workspace, id, { status: 'active' }),
  ).rejects.toMatchObject({ kind: 'unavailable' });
  await expect(
    projectService.remove(sdk, 'user-a', workspace, id),
  ).rejects.toMatchObject({ kind: 'unavailable' });
  const response = projectService.create(sdk, 'user-a', workspace, input);
  await expect(response).rejects.toMatchObject({ kind: 'permission' });
  await response.catch((error: unknown) => {
    expect(projectErrorMessage(error)).toBe(
      'You do not have permission to complete this request.',
    );
    expect(retryProjectQuery(0, error)).toBe(false);
  });

  getSession.mockResolvedValue({
    data: { session: sessionFor('user-b') },
    error: null,
  });
  await expect(
    projectService.remove(sdk, 'user-a', workspace, id),
  ).rejects.toMatchObject({ kind: 'session' });
  expect(request).toHaveBeenCalledTimes(3);
  expect(retryProjectQuery(0, new ProjectError('network'))).toBe(true);
  expect(retryProjectQuery(1, new ProjectError('network'))).toBe(false);
});
