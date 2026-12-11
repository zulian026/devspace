import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import process, { argv, env, stderr, stdout } from 'node:process';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { readSupabaseConfig } from '../../src/shared/lib/supabase/config.ts';

const tables = [
  'workspaces',
  'projects',
  'project_milestones',
  'tasks',
  'task_labels',
  'task_label_links',
] as const;
type Table = (typeof tables)[number];
type Client = SupabaseClient;
type Row = Record<string, string>;
type Response = { data: unknown; error: { code: string } | null };

const authOptions = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
};

function ok(response: Response, label: string) {
  assert(!response.error, label);
  return response.data;
}

function code(response: Response, expected: string, label: string) {
  assert(response.error?.code === expected, label);
}

function rows(response: Response, expected: number, label: string) {
  const data = ok(response, label);
  assert(Array.isArray(data) && data.length === expected, label);
}

function inserted(response: Response, label: string) {
  const data = ok(response, label);
  assert(typeof data === 'object' && data !== null && 'id' in data, label);
  assert(typeof data.id === 'string' && /^[a-f0-9-]{36}$/.test(data.id), label);
  return data.id;
}

async function create(client: Client, table: Table, values: Row) {
  return inserted(
    await client.from(table).insert(values).select('id').single(),
    'Create ' + table,
  );
}

async function signIn(client: Client, suffix: 'A' | 'B') {
  const email = env['DEVSPACE_TEST_EMAIL_' + suffix];
  const password = env['DEVSPACE_TEST_PASSWORD_' + suffix];
  assert(email && password, 'Missing credentials for test account ' + suffix);

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });
  assert(
    !error && data.session && data.user?.email_confirmed_at,
    'Verified sign-in for account ' + suffix,
  );
  return data.user.id;
}

type Workspace = {
  client: Client;
  owner: string;
  name: string;
  id?: string;
};

async function workspace(root: Workspace) {
  const { client, owner, name } = root;
  const response = await client
    .from('workspaces')
    .insert({ name })
    .select('id,owner_id')
    .single();
  const id = inserted(response, 'Create a workspace with database defaults');
  root.id = id;
  assert(
    response.data?.owner_id === owner,
    'Workspace owner defaults to the signed-in account',
  );
  return id;
}

function project(client: Client, workspaceId: string, name: string) {
  return create(client, 'projects', { workspace_id: workspaceId, name });
}

async function fixture(client: Client, workspaceId: string, projectId: string) {
  const scope = { workspace_id: workspaceId, project_id: projectId };
  const milestone = await create(client, 'project_milestones', {
    ...scope,
    name: 'Verification milestone',
  });
  const task = await create(client, 'tasks', {
    ...scope,
    title: 'Verification task',
    milestone_id: milestone,
  });
  const label = await create(client, 'task_labels', {
    ...scope,
    name: 'Verification label',
  });
  const link = { ...scope, task_id: task, label_id: label };
  rows(
    await client.from('task_label_links').insert(link).select(),
    1,
    'Create and return association',
  );
  return { scope, milestone, task, label, link };
}

function matchFor(table: Table, group: Awaited<ReturnType<typeof fixture>>) {
  switch (table) {
    case 'workspaces':
      return { id: group.scope.workspace_id };
    case 'projects':
      return { id: group.scope.project_id };
    case 'project_milestones':
      return { id: group.milestone };
    case 'tasks':
      return { id: group.task };
    case 'task_labels':
      return { id: group.label };
    case 'task_label_links':
      return group.link;
  }
}

async function visible(
  client: Client,
  group: Awaited<ReturnType<typeof fixture>>,
  count: number,
) {
  for (const table of tables) {
    rows(
      await client.from(table).select('*').match(matchFor(table, group)),
      count,
      'Scoped read of ' + table,
    );
  }
}

const mutable = {
  workspaces: { description: 'Fixture edit' },
  projects: { status: 'active' },
  project_milestones: { due_date: '2030-01-01' },
  tasks: { priority: 'high' },
  task_labels: { name: 'Updated fixture label' },
};

const forbiddenChanges = {
  workspaces: { description: 'Rejected edit' },
  projects: { status: 'archived' },
  project_milestones: { due_date: '2031-01-01' },
  tasks: { priority: 'low' },
  task_labels: { name: 'Rejected edit' },
};

async function foreignAccess(
  client: Client,
  other: Awaited<ReturnType<typeof fixture>>,
) {
  await visible(client, other, 0);
  for (const table of tables) {
    const target = matchFor(table, other);
    if (table !== 'task_label_links') {
      rows(
        await client
          .from(table)
          .update(forbiddenChanges[table])
          .match(target)
          .select(),
        0,
        'Reject cross-account update of ' + table,
      );
    }
    rows(
      await client.from(table).delete().match(target).select(),
      0,
      'Reject cross-account delete of ' + table,
    );
  }
  const scope = other.scope;
  const inserts: Record<Exclude<Table, 'workspaces'>, Row> = {
    projects: { workspace_id: scope.workspace_id, name: 'Rejected fixture' },
    project_milestones: { ...scope, name: 'Rejected fixture' },
    tasks: { ...scope, title: 'Rejected fixture' },
    task_labels: { ...scope, name: 'Rejected fixture' },
    task_label_links: other.link,
  };
  for (const table of tables) {
    if (table !== 'workspaces') {
      code(
        await client.from(table).insert(inserts[table]),
        '42501',
        'Reject cross-account insert to ' + table,
      );
    }
  }
}

async function anonymousAccess(
  client: Client,
  group: Awaited<ReturnType<typeof fixture>>,
  profileId: string,
  token: string,
) {
  const inserts: Record<Table, Row> = {
    workspaces: { name: token + ' anon', owner_id: profileId },
    projects: {
      workspace_id: group.scope.workspace_id,
      name: 'Rejected anonymous fixture',
    },
    project_milestones: { ...group.scope, name: 'Rejected anonymous fixture' },
    tasks: { ...group.scope, title: 'Rejected anonymous fixture' },
    task_labels: { ...group.scope, name: 'Rejected anonymous fixture' },
    task_label_links: group.link,
  };
  for (const table of tables) {
    const target = matchFor(table, group);
    code(
      await client.from(table).select('*').match(target),
      '42501',
      'Reject anonymous read of ' + table,
    );
    code(
      await client.from(table).insert(inserts[table]),
      '42501',
      'Reject anonymous insert to ' + table,
    );
    const update =
      table === 'task_label_links' ? { label_id: group.label } : mutable[table];
    code(
      await client.from(table).update(update).match(target),
      '42501',
      'Reject anonymous update of ' + table,
    );
    code(
      await client.from(table).delete().match(target),
      '42501',
      'Reject anonymous delete of ' + table,
    );
  }
  // Read only the test owner's profile ID. Denied writes use a synthetic UUID.
  const unused = randomUUID();
  code(
    await client.from('profiles').select('id').eq('id', profileId),
    '42501',
    'Reject anonymous profile read',
  );
  code(
    await client.from('profiles').insert({ id: unused }),
    '42501',
    'Reject anonymous profile insert',
  );
  code(
    await client
      .from('profiles')
      .update({ display_name: 'Verification fixture' })
      .eq('id', unused),
    '42501',
    'Reject anonymous profile update',
  );
  code(
    await client.from('profiles').delete().eq('id', unused),
    '42501',
    'Reject anonymous profile delete',
  );
}

async function protectedFields(
  client: Client,
  group: Awaited<ReturnType<typeof fixture>>,
) {
  const attempts = [
    [
      'workspaces',
      {
        owner_id: randomUUID(),
        id: randomUUID(),
        created_at: '2000-01-01T00:00:00Z',
      },
    ],
    [
      'projects',
      {
        workspace_id: randomUUID(),
        id: randomUUID(),
        updated_at: '2000-01-01T00:00:00Z',
      },
    ],
    [
      'project_milestones',
      { project_id: randomUUID(), workspace_id: randomUUID() },
    ],
    [
      'tasks',
      {
        project_id: randomUUID(),
        workspace_id: randomUUID(),
        updated_at: '2000-01-01T00:00:00Z',
      },
    ],
    ['task_labels', { project_id: randomUUID(), workspace_id: randomUUID() }],
    ['task_label_links', { label_id: randomUUID() }],
  ] as const;
  for (const [table, fields] of attempts) {
    for (const [field, value] of Object.entries(fields)) {
      code(
        await client
          .from(table)
          .update({ [field]: value })
          .match(matchFor(table, group)),
        '42501',
        'Reject reassignment of ' + table + '.' + field,
      );
    }
  }
}

async function crossProject(
  client: Client,
  own: Awaited<ReturnType<typeof fixture>>,
  sibling: Awaited<ReturnType<typeof fixture>>,
  secondWorkspace: string,
) {
  code(
    await client
      .from('tasks')
      .update({ milestone_id: sibling.milestone })
      .eq('id', own.task),
    '23503',
    'Reject sibling project milestone',
  );
  code(
    await client
      .from('task_label_links')
      .insert({ ...own.link, label_id: sibling.label }),
    '23503',
    'Reject sibling project label',
  );
  code(
    await client.from('task_label_links').insert(own.link),
    '23505',
    'Reject duplicate association',
  );
  code(
    await client.from('tasks').insert({
      ...own.scope,
      workspace_id: secondWorkspace,
      title: 'Rejected workspace pairing',
    }),
    '23503',
    'Reject invalid workspace-project pair',
  );
  const snapshot = await client
    .from('tasks')
    .select('milestone_id,workspace_id,project_id')
    .eq('id', own.task)
    .single();
  assert.deepStrictEqual(
    ok(snapshot, 'Read scope after rejected writes'),
    { milestone_id: own.milestone, ...own.scope },
    'Rejected writes leave task scope intact',
  );
  rows(
    await client.from('task_label_links').select('*').match(own.link),
    1,
    'Original association remains intact',
  );
}

async function remove(client: Client, table: Table, match: Row) {
  rows(
    await client.from(table).delete().match(match).select(),
    1,
    'Delete fixture from ' + table,
  );
  rows(
    await client.from(table).select('*').match(match),
    0,
    'Fixture is absent from ' + table,
  );
}

async function cascades(
  client: Client,
  own: Awaited<ReturnType<typeof fixture>>,
  sibling: Awaited<ReturnType<typeof fixture>>,
  separate: Awaited<ReturnType<typeof fixture>>,
) {
  await remove(client, 'project_milestones', { id: own.milestone });
  const task = await client
    .from('tasks')
    .select('workspace_id,project_id,milestone_id')
    .eq('id', own.task)
    .single();
  assert.deepStrictEqual(
    ok(task, 'Read task after milestone deletion'),
    { ...own.scope, milestone_id: null },
    'Milestone detaches without deleting task',
  );
  await remove(client, 'task_labels', { id: own.label });
  rows(
    await client.from('task_label_links').select('*').match(own.link),
    0,
    'Label cascade removes the association',
  );

  const label = await create(client, 'task_labels', {
    ...own.scope,
    name: 'Cascade fixture label',
  });
  const link = { ...own.link, label_id: label };
  rows(
    await client.from('task_label_links').insert(link).select(),
    1,
    'Create task cascade association',
  );
  await remove(client, 'tasks', { id: own.task });
  rows(
    await client.from('task_label_links').select('*').match(link),
    0,
    'Task cascade removes the association',
  );

  await fixture(client, own.scope.workspace_id, own.scope.project_id);
  await remove(client, 'projects', { id: own.scope.project_id });
  for (const table of [
    'project_milestones',
    'tasks',
    'task_labels',
    'task_label_links',
  ] as const) {
    rows(
      await client.from(table).select('*').match(own.scope),
      0,
      'Project cascade removes ' + table,
    );
  }
  await visible(client, sibling, 1);

  const workspaceId = own.scope.workspace_id;
  await remove(client, 'workspaces', { id: workspaceId });
  for (const table of [
    'projects',
    'project_milestones',
    'tasks',
    'task_labels',
    'task_label_links',
  ] as const) {
    rows(
      await client.from(table).select('*').eq('workspace_id', workspaceId),
      0,
      'Workspace cascade removes ' + table,
    );
  }
  await visible(client, separate, 1);
}

async function cleanup(workspace: Workspace) {
  const { client, name, owner, id } = workspace;
  const byName = { owner_id: owner, name };
  const lookup = await client.from('workspaces').select('id').match(byName);
  if (lookup.error || !lookup.data || lookup.data.length > 1) return false;
  const found = lookup.data[0]?.id;
  if (!found) {
    // A stale or unexpectedly modified fixture must be reported, never broadly deleted.
    if (!id) return true;
    const byId = await client
      .from('workspaces')
      .select('id')
      .eq('id', id)
      .eq('owner_id', owner);
    return !byId.error && byId.data?.length === 0;
  }
  if (id && id !== found) return false;
  workspace.id = found;
  const target = { ...byName, id: found };
  const result = await client
    .from('workspaces')
    .delete()
    .match(target)
    .select('id');
  if (result.error || result.data?.length !== 1) return false;
  const remains = await client.from('workspaces').select('id').match(target);
  return !remains.error && remains.data?.length === 0;
}

async function run() {
  assert(
    argv.slice(2).join(' ') === '--run',
    'Pass --run for the opted-in development test',
  );
  const parsed = readSupabaseConfig(env);
  assert(parsed.success, 'Provide valid public Supabase configuration');
  const { url, key } = parsed.data;
  assert(
    new URL(url).protocol === 'https:' &&
      new URL(url).origin === env.DEVSPACE_TEST_TARGET_ORIGIN,
    'Explicit development origin must match the configured HTTPS origin',
  );

  const client = () =>
    createClient(url, key, {
      auth: authOptions,
      global: {
        fetch: (input, init) => {
          const timeout = AbortSignal.timeout(20_000);
          const signals = init?.signal ? [init.signal, timeout] : [timeout];
          return fetch(input, {
            ...init,
            signal: AbortSignal.any(signals),
            redirect: 'error',
          });
        },
      },
    });
  const a = client();
  const b = client();
  const anonymous = client();
  const ownerA = await signIn(a, 'A');
  const ownerB = await signIn(b, 'B');
  assert(ownerA !== ownerB, 'Use two distinct verified accounts');

  const token = 'devspace-verify-' + randomUUID();
  const roots: Workspace[] = [];
  const newRoot = (client: Client, owner: string, suffix: string) => {
    const root = { client, owner, name: token + ' ' + suffix };
    roots.push(root);
    return workspace(root);
  };

  let stage = 'owned fixtures';
  let passed = false;
  stdout.write('Fixture run: ' + token + '\n');
  try {
    const first = await newRoot(a, ownerA, 'A1');
    const second = await newRoot(a, ownerA, 'A2');
    const third = await newRoot(b, ownerB, 'B1');
    const groupA = await fixture(
      a,
      first,
      await project(a, first, 'Verification project A'),
    );
    const sibling = await fixture(
      a,
      first,
      await project(a, first, 'Verification sibling'),
    );
    const separate = await fixture(
      a,
      second,
      await project(a, second, 'Verification separate'),
    );
    rows(
      await a.from('profiles').select('id').eq('id', ownerA),
      1,
      'Account A profile is readable',
    );
    rows(
      await b.from('profiles').select('id').eq('id', ownerB),
      1,
      'Account B profile is readable',
    );
    rows(
      await a.from('profiles').select('id').eq('id', ownerB),
      0,
      'Account A cannot read account B profile',
    );
    rows(
      await b.from('profiles').select('id').eq('id', ownerA),
      0,
      'Account B cannot read account A profile',
    );
    const groupB = await fixture(
      b,
      third,
      await project(b, third, 'Verification project B'),
    );
    for (const [ownerClient, group] of [
      [a, groupA],
      [b, groupB],
    ] as const) {
      await visible(ownerClient, group, 1);
      for (const table of tables) {
        if (table !== 'task_label_links') {
          const result = await ownerClient
            .from(table)
            .update(mutable[table])
            .match(matchFor(table, group))
            .select();
          rows(result, 1, 'Owned update of ' + table);
          rows(
            await ownerClient
              .from(table)
              .select('*')
              .match({ ...matchFor(table, group), ...mutable[table] }),
            1,
            'Owned update persisted in ' + table,
          );
        }
      }
    }
    stage = 'anonymous grants';
    roots.push({ client: a, owner: ownerA, name: token + ' anon' });
    await anonymousAccess(anonymous, groupA, ownerA, token);
    stage = 'cross-account isolation';
    await foreignAccess(a, groupB);
    await foreignAccess(b, groupA);
    for (const [ownerClient, group] of [
      [a, groupA],
      [b, groupB],
    ] as const) {
      await visible(ownerClient, group, 1);
      for (const table of tables) {
        if (table !== 'task_label_links') {
          rows(
            await ownerClient
              .from(table)
              .select('*')
              .match({ ...matchFor(table, group), ...mutable[table] }),
            1,
            'Forbidden mutations leave ' + table + ' unchanged',
          );
        }
      }
    }
    stage = 'protected columns and project scope';
    await protectedFields(a, groupA);
    await crossProject(a, groupA, sibling, second);
    stage = 'deletion semantics';
    await cascades(a, groupA, sibling, separate);
    await visible(b, groupB, 1);
    passed = true;
  } catch (error) {
    const detail =
      error instanceof assert.AssertionError ? error.message : 'request failed';
    stderr.write(
      'Data API verification failed in ' + stage + ': ' + detail + '\n',
    );
  } finally {
    for (const root of [...roots].reverse()) {
      const removed = await cleanup(root).catch(() => false);
      if (!removed) {
        passed = false;
        stderr.write(
          'Inspect remaining fixture: ' +
            root.name +
            ' [' +
            (root.id ?? 'UUID not recovered') +
            ']\n',
        );
      }
    }
  }
  assert(passed, 'Hosted checks or cleanup did not pass');
  stdout.write(
    'Hosted Data API matrix passed; created workspaces cleaned up.\n',
  );
}

void run().catch((error: unknown) => {
  stderr.write(
    (error instanceof assert.AssertionError
      ? error.message
      : 'Data API runner failed') + '\n',
  );
  process.exitCode = 1;
});
