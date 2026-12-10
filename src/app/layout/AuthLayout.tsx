import { useLayoutEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { Terminal } from 'lucide-react';
import { ThemeControl } from '../theme/ThemeControl';

export function AuthLayout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    main.current?.focus();
  }, [pathname]);

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="ds-topbar">
        <Link to="/" className="ds-brand">
          <span className="ds-brand-mark">
            <Terminal className="size-4" aria-hidden="true" />
          </span>
          <span>DevSpace</span>
        </Link>
        <div className="ds-topbar-theme">
          <ThemeControl />
        </div>
      </header>
      <main
        ref={main}
        tabIndex={-1}
        className="mx-auto w-full max-w-100 px-5 py-12"
      >
        <Outlet />
      </main>
    </div>
  );
}
