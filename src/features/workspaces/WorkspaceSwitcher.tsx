import { Check, ChevronsUpDown, Layers3, Plus, Settings2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { workspacePath } from '../../shared/lib/workspace-path';
import { useWorkspaceSelection } from './workspace-state';

export function WorkspaceSwitcher({
  compact = false,
  onSelect,
}: {
  compact?: boolean;
  onSelect?: (path: string) => void;
}) {
  const { list, active } = useWorkspaceSelection();
  const { pathname } = useLocation();
  const disclosure = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const initials = active?.name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toLocaleUpperCase();

  function close(restore: boolean) {
    if (disclosure.current) disclosure.current.open = false;
    if (restore) trigger.current?.focus();
  }

  useEffect(() => {
    const details = disclosure.current;
    if (details) details.open = false;
  }, [pathname]);

  useEffect(() => {
    function checkOutside(event: PointerEvent) {
      const details = disclosure.current;
      if (
        details?.open &&
        event.target instanceof Node &&
        !details.contains(event.target)
      ) {
        details.open = false;
        if (details.contains(document.activeElement)) trigger.current?.focus();
      }
    }

    document.addEventListener('pointerdown', checkOutside);
    return () => document.removeEventListener('pointerdown', checkOutside);
  }, []);

  function item(
    path: string,
    label: string,
    icon: React.ReactNode,
    current = false,
  ) {
    return (
      <Link
        className="ds-workspace-option"
        to={path}
        aria-current={current ? 'true' : undefined}
        onClick={(event) => {
          if (
            event.button ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          close(pathname === path);
          onSelect?.(path);
        }}
      >
        <span className="min-w-0 flex-1 wrap-anywhere">{label}</span>
        {icon}
      </Link>
    );
  }

  return (
    <details
      className="ds-workspace-switcher"
      ref={disclosure}
      data-compact={compact || undefined}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && disclosure.current?.open) {
          event.preventDefault();
          event.stopPropagation();
          close(true);
        }
      }}
    >
      <summary
        ref={trigger}
        aria-label={
          active
            ? 'Switch workspace, current: ' + active.name
            : 'Switch workspace'
        }
        title={compact ? (active?.name ?? 'Switch workspace') : undefined}
      >
        <span className="ds-workspace-mark" aria-hidden="true">
          {initials || <Layers3 size={16} />}
        </span>
        {!compact && (
          <>
            <span className="min-w-0 flex-1 truncate">
              {active?.name ?? 'Workspaces'}
            </span>
            <ChevronsUpDown size={14} aria-hidden="true" />
          </>
        )}
      </summary>
      <div className="ds-workspace-panel">
        {list.isPending && (
          <p role="status" className="px-2 py-1 text-ui text-secondary">
            Loading workspaces…
          </p>
        )}
        {list.isError && (
          <p className="px-2 py-1 text-ui text-secondary">
            Workspaces unavailable
          </p>
        )}
        {list.isSuccess &&
          (list.data.length ? (
            <ul aria-label="Available workspaces">
              {list.data.map(({ id, name }) => (
                <li key={id}>
                  {item(
                    workspacePath(id),
                    name,
                    id === active?.id ? (
                      <Check size={15} aria-hidden="true" />
                    ) : null,
                    id === active?.id,
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-2 py-1 text-ui text-secondary">
              No workspaces yet
            </p>
          ))}
        <ul className="mt-1 border-t border-border pt-1">
          <li>
            {item(
              '/workspaces/new',
              'Create workspace',
              <Plus size={15} aria-hidden="true" />,
            )}
          </li>
          <li>
            {item(
              '/workspaces',
              'Manage workspaces',
              <Settings2 size={15} aria-hidden="true" />,
            )}
          </li>
        </ul>
      </div>
    </details>
  );
}
