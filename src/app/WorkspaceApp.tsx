import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { ProfilePage } from '../features/auth/ProfilePage';
import {
  WorkspaceEntry,
  WorkspaceLoading,
  WorkspaceRoute,
} from '../features/workspaces/WorkspaceRoutes';
import { AppShell } from './layout/AppShell';
import { ModulePage, NotFoundPage, OverviewPage, SettingsPage } from './Pages';
import { AccountQueries } from './providers/AccountQueries';
import { modules, settings } from './routes';

const ProjectRoutes = lazy(() => import('../features/projects/ProjectRoutes'));

const WorkspaceManagementPage = lazy(() =>
  import('../features/workspaces/WorkspacePages').then((module) => ({
    default: module.WorkspaceManagementPage,
  })),
);
const WorkspaceCreatePage = lazy(() =>
  import('../features/workspaces/WorkspacePages').then((module) => ({
    default: module.WorkspaceCreatePage,
  })),
);
const WorkspaceSettingsPage = lazy(() =>
  import('../features/workspaces/WorkspacePages').then((module) => ({
    default: module.WorkspaceSettingsPage,
  })),
);
const WorkspaceDeletePage = lazy(() =>
  import('../features/workspaces/WorkspacePages').then((module) => ({
    default: module.WorkspaceDeletePage,
  })),
);

export default function WorkspaceApp() {
  return (
    <Routes>
      <Route element={<AccountQueries />}>
        <Route element={<AppShell />}>
          <Route index element={<WorkspaceEntry />} />
          <Route
            path="/onboarding"
            caseSensitive
            element={
              <Suspense fallback={<WorkspaceLoading />}>
                <WorkspaceCreatePage first />
              </Suspense>
            }
          />
          <Route
            path="/workspaces"
            caseSensitive
            element={
              <Suspense fallback={<WorkspaceLoading />}>
                <WorkspaceManagementPage />
              </Suspense>
            }
          />
          <Route
            path="/workspaces/new"
            caseSensitive
            element={
              <Suspense fallback={<WorkspaceLoading />}>
                <WorkspaceCreatePage />
              </Suspense>
            }
          />
          <Route
            path="/w/:workspaceId"
            caseSensitive
            element={<WorkspaceRoute />}
          >
            <Route index element={<OverviewPage />} />
            <Route
              path="projects/*"
              caseSensitive
              element={
                <Suspense fallback={<p role="status">Loading projects…</p>}>
                  <ProjectRoutes />
                </Suspense>
              }
            />
            {modules
              .filter(
                ({ href }) => href !== '/utilities' && href !== '/projects',
              )
              .map((module) => (
                <Route
                  key={module.href}
                  path={module.href.slice(1)}
                  caseSensitive
                  element={<ModulePage module={module} scoped />}
                />
              ))}
            <Route
              path="settings"
              caseSensitive
              element={
                <Suspense fallback={<WorkspaceLoading />}>
                  <WorkspaceSettingsPage />
                </Suspense>
              }
            />
            <Route
              path="settings/delete"
              caseSensitive
              element={
                <Suspense fallback={<WorkspaceLoading />}>
                  <WorkspaceDeletePage />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          {modules.map((module) => (
            <Route
              key={module.href}
              path={module.href}
              caseSensitive
              element={
                module.href === '/utilities' ? (
                  <ModulePage module={module} />
                ) : (
                  <WorkspaceEntry section={module.href} />
                )
              }
            />
          ))}
          <Route
            path={settings.href}
            caseSensitive
            element={<SettingsPage />}
          />
          <Route
            path="/settings/profile"
            caseSensitive
            element={<ProfilePage />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
