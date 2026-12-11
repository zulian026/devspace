import { z } from 'zod';
import type { BrowserClient } from '../../shared/lib/supabase/client';
import type {
  Tables,
  TablesInsert,
  TablesUpdate,
} from '../../shared/lib/supabase/database.types';

type Fields = 'name' | 'description' | 'preferred_task_view';

const taskView = z.enum(['list', 'board']);
const columns = 'id,name,description,preferred_task_view';
const workspaceSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  preferred_task_view: taskView,
}) satisfies z.ZodType<Pick<Tables<'workspaces'>, 'id' | Fields>>;

export type Workspace = z.infer<typeof workspaceSchema>;

export const workspaceInput = z.object({
  name: z
    .string()
    .refine(
      (value) => !/[\p{Cc}]/u.test(value),
      'Workspace names cannot contain control characters.',
    )
    .transform((value) => value.trim())
    .refine(
      (value) => /\S/u.test(value) && [...value].length <= 100,
      'Enter a workspace name of 1 to 100 characters.',
    ),
  description: z
    .string()
    .trim()
    .refine(
      (value) => !value.includes('\0') && [...value].length <= 4000,
      'Enter up to 4,000 characters without null characters.',
    )
    .transform((value) => value || null),
  preferred_task_view: taskView.optional(),
});

export type WorkspaceInput = z.output<typeof workspaceInput>;
type ErrorKind =
  | 'auth'
  | 'unavailable'
  | 'permission'
  | 'validation'
  | 'network'
  | 'unexpected';
type ApiFailure = { code?: string | undefined; status?: number | undefined };

export class WorkspaceError extends Error {
  readonly kind: ErrorKind;

  constructor(kind: ErrorKind) {
    super(kind);
    this.kind = kind;
  }
}

export function workspaceErrorMessage(error: unknown) {
  const messages: Record<ErrorKind, string> = {
    auth: 'Your session is unavailable. Sign in again to continue.',
    unavailable: 'This workspace is unavailable. Choose another workspace.',
    permission: 'You do not have permission to complete this request.',
    validation: 'Check the workspace details and try again.',
    network:
      'DevSpace could not reach the server. Check your connection and try again.',
    unexpected: 'DevSpace could not complete this request. Try again.',
  };
  return messages[error instanceof WorkspaceError ? error.kind : 'unexpected'];
}

export function retryWorkspaceQuery(count: number, error: unknown) {
  return (
    count === 0 && error instanceof WorkspaceError && error.kind === 'network'
  );
}

function fail(error: ApiFailure, status = error.status) {
  if (status === 401 || error.code === 'PGRST301')
    return new WorkspaceError('auth');
  if (status === 403 || error.code === '42501')
    return new WorkspaceError('permission');
  if (error.code === '23514' || error.code === '22001')
    return new WorkspaceError('validation');
  if (status === 0 || (status !== undefined && status >= 500))
    return new WorkspaceError('network');
  return new WorkspaceError('unexpected');
}

function decode<T>(schema: z.ZodType<T>, data: unknown) {
  const result = schema.safeParse(data);
  if (!result.success) throw new WorkspaceError('unexpected');
  return result.data;
}

function allowlistedPayload(input: WorkspaceInput) {
  return {
    name: input.name,
    description: input.description,
    ...(input.preferred_task_view === undefined
      ? {}
      : { preferred_task_view: input.preferred_task_view }),
  } satisfies Pick<TablesInsert<'workspaces'>, Fields> &
    Pick<TablesUpdate<'workspaces'>, Fields>;
}

// Bind a write to its originating session even if the shared SDK switches users before fetch.
async function mutationAuthorization(client: BrowserClient, owner: string) {
  const { data, error } = await client.auth.getSession();
  if (error) throw fail(error);
  if (!data.session || data.session.user.id !== owner)
    throw new WorkspaceError('auth');
  return 'Bearer ' + data.session.access_token;
}

export const workspaceService = {
  async list(client: BrowserClient, owner: string, signal: AbortSignal) {
    const { data, error, status } = await client
      .from('workspaces')
      .select(columns)
      .eq('owner_id', owner)
      .order('created_at')
      .order('id')
      .abortSignal(signal);
    if (error) throw fail(error, status);
    return decode(z.array(workspaceSchema), data);
  },
  async create(client: BrowserClient, owner: string, input: WorkspaceInput) {
    const authorization = await mutationAuthorization(client, owner);
    const { data, error, status } = await client
      .from('workspaces')
      .insert(allowlistedPayload(input))
      .select(columns)
      .single()
      .setHeader('Authorization', authorization);
    if (error) throw fail(error, status);
    return decode(workspaceSchema, data);
  },
  async update(
    client: BrowserClient,
    owner: string,
    id: string,
    input: WorkspaceInput,
  ) {
    const authorization = await mutationAuthorization(client, owner);
    const { data, error, status } = await client
      .from('workspaces')
      .update(allowlistedPayload(input))
      .eq('id', id)
      .eq('owner_id', owner)
      .select(columns)
      .maybeSingle()
      .setHeader('Authorization', authorization);
    if (error) throw fail(error, status);
    if (!data) throw new WorkspaceError('unavailable');
    return decode(workspaceSchema, data);
  },
  async remove(client: BrowserClient, owner: string, id: string) {
    const authorization = await mutationAuthorization(client, owner);
    const { data, error, status } = await client
      .from('workspaces')
      .delete()
      .eq('id', id)
      .eq('owner_id', owner)
      .select('id')
      .maybeSingle()
      .setHeader('Authorization', authorization);
    if (error) throw fail(error, status);
    if (data?.id !== id) throw new WorkspaceError('unavailable');
    return id;
  },
};
