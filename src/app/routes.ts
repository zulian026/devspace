import {
  BookOpen,
  Braces,
  FolderKanban,
  LayoutGrid,
  Settings2,
  Wrench,
} from 'lucide-react';

export const overview = {
  href: '/',
  title: 'Overview',
  icon: LayoutGrid,
} as const;

export const modules = [
  {
    href: '/projects',
    title: 'Projects',
    icon: FolderKanban,
    description: 'Organize software projects, milestones, and tasks.',
  },
  {
    href: '/snippets',
    title: 'Snippets',
    icon: Braces,
    description: 'Keep reusable code and patterns within reach.',
  },
  {
    href: '/notes',
    title: 'Notes',
    icon: BookOpen,
    description: 'Write technical notes and keep documentation organized.',
  },
  {
    href: '/utilities',
    title: 'Utilities',
    icon: Wrench,
    description:
      'Work with JSON, encodings, timestamps, and other developer formats.',
  },
] as const;

export const settings = {
  href: '/settings',
  title: 'Settings',
  icon: Settings2,
} as const;
export const navigation = [overview, ...modules, settings];
