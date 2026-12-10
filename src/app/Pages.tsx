import { Link } from 'react-router';
import { ArrowUpRight, Compass, FolderKanban, Settings2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { EmptyState } from '../shared/ui/States';
import { modules } from './routes';
import { ThemeControl } from './theme/ThemeControl';

export function PageHeader({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-7">
      <h1 className="ds-page-heading">{title}</h1>
      <p className="mt-2 max-w-prose text-secondary">{children}</p>
    </div>
  );
}

export function OverviewPage() {
  return (
    <div className="ds-overview">
      <PageHeader title="Your developer workspace">
        Everything developers need, in one workspace.
      </PageHeader>
      <section aria-labelledby="modules-heading">
        <h2
          id="modules-heading"
          className="ds-section-heading ds-module-heading"
        >
          Module previews
        </h2>
        <ul className="ds-module-list">
          {modules.map(({ href, title, description, icon: Icon }) => (
            <li key={href}>
              <Link to={href} className="ds-module-row">
                <span className="ds-module-icon">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="ds-module-copy">
                  <span className="ds-module-title">{title}</span>
                  <span className="ds-module-description">{description}</span>
                </span>
                <ArrowUpRight className="ds-module-arrow" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <nav aria-label="Workspace shortcuts" className="ds-overview-shortcuts">
        <Link to="/projects" className="ds-shortcut ds-overview-projects">
          <span className="ds-shortcut-icon">
            <FolderKanban aria-hidden="true" className="size-5" />
          </span>
          <span className="ds-shortcut-copy">
            <span className="ds-shortcut-title">Start with Projects</span>
            <span className="ds-module-description">
              Preview the space for milestones and tasks.
            </span>
          </span>
          <ArrowUpRight aria-hidden="true" className="ds-shortcut-arrow" />
        </Link>
        <Link to="/settings" className="ds-shortcut">
          <span className="ds-shortcut-icon">
            <Settings2 aria-hidden="true" className="size-5" />
          </span>
          <span className="ds-shortcut-copy">
            <span className="ds-shortcut-title">Appearance</span>
            <span className="ds-module-description">
              Set a theme for this browser.
            </span>
          </span>
          <ArrowUpRight aria-hidden="true" className="ds-shortcut-arrow" />
        </Link>
      </nav>
    </div>
  );
}

export function ModulePage({ module }: { module: (typeof modules)[number] }) {
  const Icon = module.icon;
  return (
    <>
      <PageHeader title={module.title}>{module.description}</PageHeader>
      <EmptyState
        title="Module in development"
        description="This preview shows where the module lives. Its tools and data will be available in a later milestone."
        icon={<Icon className="size-5" aria-hidden="true" />}
      >
        <Link
          to="/"
          className="inline-flex min-h-9 items-center font-medium text-accent-text underline underline-offset-4"
        >
          Back to overview
        </Link>
      </EmptyState>
    </>
  );
}

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings">
        Manage preferences for DevSpace on this browser.
      </PageHeader>
      <section
        aria-labelledby="appearance-heading"
        className="border-y border-border py-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="appearance-heading" className="ds-section-heading">
              Appearance
            </h2>
            <p className="mt-1 text-secondary">
              Choose light, dark, or follow your device.
            </p>
          </div>
          <ThemeControl />
        </div>
      </section>
      <section
        aria-labelledby="account-heading"
        className="border-b border-border py-5"
      >
        <h2 id="account-heading" className="ds-section-heading">
          Account
        </h2>
        <Link
          to="/settings/profile"
          className="mt-2 inline-block text-accent-text underline"
        >
          Profile settings
        </Link>
      </section>
    </>
  );
}

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found">
        This address does not match a DevSpace page.
      </PageHeader>
      <EmptyState
        title="Return to your workspace"
        description="Open the overview for links to the available pages."
        icon={<Compass className="size-5" aria-hidden="true" />}
      >
        <Link
          to="/"
          className="inline-flex min-h-9 items-center font-medium text-accent-text underline underline-offset-4"
        >
          Back to overview
        </Link>
      </EmptyState>
    </>
  );
}
