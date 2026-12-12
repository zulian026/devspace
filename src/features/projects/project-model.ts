import { z } from 'zod';

export const statuses = {
  planned: {
    label: 'Planned',
    tone: 'text-secondary bg-surface',
    description: 'Work has not started.',
  },
  active: {
    label: 'Active',
    tone: 'text-accent-text bg-active',
    description: 'Work is underway.',
  },
  completed: {
    label: 'Completed',
    tone: 'text-foreground bg-surface',
    description: 'Project work is finished.',
  },
  archived: {
    label: 'Archived',
    tone: 'text-muted bg-surface',
    description: 'Hidden from the default project list.',
  },
} as const;

export const projectStatus = z.enum(statusesToEnum());

function statusesToEnum() {
  return Object.keys(statuses).filter((key): key is keyof typeof statuses =>
    Object.hasOwn(statuses, key),
  );
}

export const projectInput = z.object({
  name: z
    .string()
    .refine(
      (value) => !/\p{Cc}/u.test(value),
      'Project names cannot contain control characters.',
    )
    .transform((value) => value.trim())
    .refine(
      (value) => [...value].length >= 1 && [...value].length <= 100,
      'Enter a project name of 1 to 100 characters.',
    ),
  description: z
    .string()
    .trim()
    .refine(
      (value) => !value.includes('\0') && [...value].length <= 4000,
      'Enter up to 4,000 characters without null characters.',
    )
    .transform((value) => value || null),
  status: projectStatus,
});

export type ProjectStatus = z.infer<typeof projectStatus>;
export type ProjectInput = z.output<typeof projectInput>;

export const projectRow = z.object({
  id: z.uuid(),
  workspace_id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  status: projectStatus,
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
});
export type Project = z.output<typeof projectRow>;

export const projectSort = z.enum(['updated', 'name', 'created']);
export const projectFilter = z.union([z.literal('current'), projectStatus]);

export function visibleProjects(
  projects: Project[],
  search: string,
  filter: z.output<typeof projectFilter>,
  sort: z.output<typeof projectSort>,
) {
  const needle = search.trim().toLowerCase();
  return projects
    .filter(
      (project) =>
        (filter === 'current'
          ? project.status !== 'archived'
          : project.status === filter) &&
        (project.name.toLowerCase().includes(needle) ||
          (project.description ?? '').toLowerCase().includes(needle)),
    )
    .sort((a, b) => {
      const compare =
        sort === 'name'
          ? a.name.localeCompare(b.name)
          : Date.parse(sort === 'created' ? b.created_at : b.updated_at) -
            Date.parse(sort === 'created' ? a.created_at : a.updated_at);
      return compare || a.id.localeCompare(b.id);
    });
}
