import { Menu, PanelLeftClose, PanelLeftOpen, Terminal, X } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigationType,
} from 'react-router';
import { IconButton } from '../../shared/ui/Button';
import { AccountControls } from '../../features/auth/ProfilePage';
import { workspacePath } from '../../shared/lib/workspace-path';
import { useWorkspaceSelection } from '../../features/workspaces/workspace-state';
import { WorkspaceSwitcher } from '../../features/workspaces/WorkspaceSwitcher';
import { navigation } from '../routes';
import { ThemeControl } from '../theme/ThemeControl';

// Allow trailing slash matches only for the registered current path.
function Navigation({
  path,
  workspaceRoot = '',
  compact = false,
  onSelect,
}: {
  path: string;
  workspaceRoot?: string;
  compact?: boolean;
  onSelect?: (href: string) => void;
}) {
  return (
    <ul className="grid gap-1">
      {navigation.map(({ href, title, icon: Icon }) => {
        const target =
          workspaceRoot && href !== '/settings' && href !== '/utilities'
            ? workspaceRoot + (href === '/' ? '' : href)
            : href;
        return (
          <li
            key={href}
            className={href === '/settings' ? 'ds-nav-group-start' : undefined}
          >
            <NavLink
              data-primary-link
              to={target}
              caseSensitive
              end={
                href === '/projects' && workspaceRoot ? false : path !== target
              }
              title={compact ? title : undefined}
              className={`ds-nav-link ${compact ? 'ds-nav-link-compact' : ''}`}
              onClick={(event) => {
                if (
                  !event.defaultPrevented &&
                  event.button === 0 &&
                  !event.ctrlKey &&
                  !event.metaKey &&
                  !event.shiftKey &&
                  !event.altKey
                ) {
                  onSelect?.(target);
                }
              }}
            >
              <span className="ds-nav-icon" aria-hidden="true">
                <Icon className="size-4" />
              </span>
              <span className={compact ? 'sr-only' : undefined}>{title}</span>
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, '') || '/';
  const { list, active, fallback } = useWorkspaceSelection();
  const navigationType = useNavigationType();
  const workspaceRoot = active ? workspacePath(active.id) : '';
  const scoped = /^\/w\/[^/]+(\/.*)?$/.exec(path);
  const section = scoped ? (scoped[1] ?? '/') : path;
  const specialTitles: Record<string, string> = {
    '/settings/profile': 'Profile settings',
    '/workspaces': 'Workspaces',
    '/workspaces/new': 'Create workspace',
    '/onboarding': 'Create your first workspace',
  };
  const title =
    scoped && !active
      ? 'Workspace unavailable'
      : scoped && section === '/'
        ? (active?.name ?? 'Overview')
        : scoped && section === '/settings'
          ? 'Workspace settings'
          : scoped && section === '/settings/delete'
            ? 'Delete workspace'
            : (specialTitles[path] ??
              navigation.find((entry) => entry.href === section)?.title ??
              (scoped && section.startsWith('/projects/')
                ? 'Projects'
                : undefined) ??
              'Page not found');
  const [collapsed, setCollapsed] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const mobileNav = useRef<HTMLElement>(null);
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(path);
  const awaitingEntryRedirect = useRef(
    path === '/' ||
      path === '/projects' ||
      path === '/snippets' ||
      path === '/notes' ||
      path === '/onboarding',
  );

  useLayoutEffect(() => {
    if (previousPath.current === path) {
      if (
        awaitingEntryRedirect.current &&
        !list.isPending &&
        (list.isError || (previousPath.current === '/onboarding' && !fallback))
      ) {
        awaitingEntryRedirect.current = false;
      }
      return;
    }
    const entryRedirect =
      awaitingEntryRedirect.current && navigationType === 'REPLACE';
    awaitingEntryRedirect.current = false;
    previousPath.current = path;
    if (!entryRedirect) main.current?.focus();
  }, [fallback, list.isError, list.isPending, navigationType, path]);

  useLayoutEffect(() => {
    document.title = title === 'Overview' ? 'DevSpace' : `${title} | DevSpace`;
  }, [title]);

  useLayoutEffect(() => {
    if (!mobileOpen) return;

    mobileNav.current
      ?.querySelector<HTMLElement>('[data-primary-link]')
      ?.focus();
    function dismissOnHistoryChange() {
      setMobileOpen(false);
    }
    window.addEventListener('popstate', dismissOnHistoryChange);
    return () => window.removeEventListener('popstate', dismissOnHistoryChange);
  }, [mobileOpen]);

  function closeMobile(restoreFocus: boolean) {
    setMobileOpen(false);
    if (restoreFocus) trigger.current?.focus();
  }

  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const MobileIcon = mobileOpen ? X : Menu;

  return (
    <div className="ds-shell" data-collapsed={collapsed || undefined}>
      <a href="#main-content" className="ds-skip">
        Skip to content
      </a>
      <header className="ds-topbar">
        <Link to="/" className="ds-brand">
          <span className="ds-brand-mark">
            <Terminal className="size-4" aria-hidden="true" />
          </span>
          <span>DevSpace</span>
        </Link>

        <IconButton
          label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="ds-desktop-toggle"
          aria-controls="desktop-navigation"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          <CollapseIcon className="size-4" aria-hidden="true" />
        </IconButton>
        <IconButton
          ref={trigger}
          label={mobileOpen ? 'Close navigation' : 'Open navigation'}
          className="shell:hidden"
          aria-controls="mobile-navigation"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          <MobileIcon className="size-4" aria-hidden="true" />
        </IconButton>
        {path !== '/' && <p className="ds-route-title">{title}</p>}
        <div className="ds-topbar-theme">
          <ThemeControl />
        </div>
      </header>
      <aside
        className="ds-sidebar hidden shell:flex"
        aria-label="Workspace sidebar"
      >
        <WorkspaceSwitcher compact={collapsed} />
        <nav id="desktop-navigation" aria-label="Primary navigation">
          <Navigation
            path={path}
            workspaceRoot={workspaceRoot}
            compact={collapsed}
          />
        </nav>
        <footer
          className={`ds-sidebar-footer ${collapsed ? 'ds-sidebar-footer-compact' : ''}`}
        >
          <AccountControls compact={collapsed} />
        </footer>
      </aside>
      <div className="ds-shell-body">
        <nav
          ref={mobileNav}
          id="mobile-navigation"
          aria-label="Mobile navigation"
          hidden={!mobileOpen}
          className="ds-mobile-nav shell:hidden"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              closeMobile(true);
            }
          }}
        >
          <WorkspaceSwitcher onSelect={(href) => closeMobile(href === path)} />
          <Navigation
            path={path}
            workspaceRoot={workspaceRoot}
            onSelect={(href) => closeMobile(href === path)}
          />
          <div className="mt-3 border-t border-border pt-2">
            <AccountControls
              onProfile={() => closeMobile(path === '/settings/profile')}
            />
          </div>
        </nav>
        <main id="main-content" ref={main} tabIndex={-1} className="ds-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
