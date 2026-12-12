import { z } from 'zod';
import type { BrowserClient } from '../../shared/lib/supabase/client';
import type {
  TablesInsert,
  TablesUpdate,
} from '../../shared/lib/supabase/database.types';
import {
  projectInput,
  projectRow,
  projectStatus,
  type ProjectInput,
  type Project,
  type ProjectStatus,
} from './project-model';

const columns = 'id,workspace_id,name,description,status,created_at,updated_at';
const pageSize = 200;
const projectPage = z.array(projectRow);
type Failure =
  | 'session'
  | 'permission'
  | 'unavailable'
  | 'validation'
  | 'network'
  | 'unexpected';
export class ProjectError extends Error {
  readonly kind: Failure;
  constructor(kind: Failure) {
    super(kind);
    this.kind = kind;
  }
}

function failure(code: string | undefined, status?: number) {
  if (status === 401 || code === 'PGRST301') return new ProjectError('session');
  if (status === 403 || code === '42501') return new ProjectError('permission');
  if (code === '23514' || code === '22001')
    return new ProjectError('validation');
  if (status === 0 || (status !== undefined && status >= 500))
    return new ProjectError('network');
  return new ProjectError('unexpected');
}

export function projectErrorMessage(error: unknown) {
  const messages: Record<Failure, string> = {
    session: 'Your session is unavailable. Sign in again to continue.',
    permission: 'You do not have permission to complete this request.',
    unavailable: 'This project is unavailable in this workspace.',
    validation: 'Check the project details and try again.',
    network:
      'DevSpace could not reach the server. Check your connection and try again.',
    unexpected: 'DevSpace could not complete the project request. Try again.',
  };
  return messages[error instanceof ProjectError ? error.kind : 'unexpected'];
}

export function retryProjectQuery(count: number, error: unknown) {
  return (
    count === 0 && error instanceof ProjectError && error.kind === 'network'
  );
}

async function authorization(client: BrowserClient, owner: string) {
  const { data, error } = await client.auth.getSession();
  if (error) throw failure(error.code, error.status);
  if (data.session?.user.id !== owner) throw new ProjectError('session');
  return 'Bearer ' + data.session.access_token;
}

function payload(input: ProjectInput) {
  const parsed = projectInput.safeParse({
    ...input,
    description: input.description ?? '',
  });
  if (!parsed.success) throw new ProjectError('validation');
  const { name, description, status } = parsed.data;
  return { name, description, status } satisfies Pick<
    TablesUpdate<'projects'>,
    'name' | 'description' | 'status'
  >;
}

function result(data: unknown, workspace: string) {
  const parsed = projectRow.safeParse(data);
  if (!parsed.success || parsed.data.workspace_id !== workspace)
    throw new ProjectError('unexpected');
  return parsed.data;
}

export const projectService = {
  async list(client: BrowserClient, workspace: string, signal: AbortSignal) {
    const projects: Project[] = [];
    let cursor: string | undefined;
    do {
      signal.throwIfAborted();
      let query = client
        .from('projects')
        .select(columns)
        .eq('workspace_id', workspace)
        .order('id')
        .limit(pageSize);
      if (cursor) query = query.gt('id', cursor);
      const { data, error, status } = await query.abortSignal(signal);
      if (error) throw failure(error.code, status);
      const parsed = projectPage.safeParse(data);
      if (
        !parsed.success ||
        parsed.data.some(({ workspace_id }) => workspace_id !== workspace)
      )
        throw new ProjectError('unexpected');
      const next = parsed.data.at(-1)?.id;
      if (next && next === cursor) throw new ProjectError('unexpected');
      projects.push(...parsed.data);
      cursor = next;
    } while (cursor);
    return projects;
  },
  async detail(
    client: BrowserClient,
    workspace: string,
    id: string,
    signal: AbortSignal,
  ) {
    const { data, error, status } = await client
      .from('projects')
      .select(columns)
      .eq('workspace_id', workspace)
      .eq('id', id)
      .abortSignal(signal)
      .maybeSingle();
    if (error) throw failure(error.code, status);
    return data ? result(data, workspace) : null;
  },
  async create(
    client: BrowserClient,
    owner: string,
    workspace: string,
    input: ProjectInput,
  ) {
    const values = {
      workspace_id: workspace,
      ...payload(input),
    } satisfies TablesInsert<'projects'>;
    const header = await authorization(client, owner);
    const { data, error, status } = await client
      .from('projects')
      .insert(values)
      .select(columns)
      .single()
      .setHeader('Authorization', header);
    if (error) throw failure(error.code, status);
    return result(data, workspace);
  },
  async update(
    client: BrowserClient,
    owner: string,
    workspace: string,
    id: string,
    input: ProjectInput | { status: ProjectStatus },
  ) {
    const values = 'name' in input ? payload(input) : { status: input.status };
    if (!projectStatus.safeParse(values.status).success)
      throw new ProjectError('validation');
    const header = await authorization(client, owner);
    const { data, error, status } = await client
      .from('projects')
      .update(values)
      .eq('workspace_id', workspace)
      .eq('id', id)
      .select(columns)
      .maybeSingle()
      .setHeader('Authorization', header);
    if (error) throw failure(error.code, status);
    if (!data) throw new ProjectError('unavailable');
    return result(data, workspace);
  },
  async remove(
    client: BrowserClient,
    owner: string,
    workspace: string,
    id: string,
  ) {
    const header = await authorization(client, owner);
    const { data, error, status } = await client
      .from('projects')
      .delete()
      .eq('workspace_id', workspace)
      .eq('id', id)
      .select('id')
      .maybeSingle()
      .setHeader('Authorization', header);
    if (error) throw failure(error.code, status);
    if (data?.id !== id) throw new ProjectError('unavailable');
    return id;
  },
};
