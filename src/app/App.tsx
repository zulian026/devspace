import { BrowserRouter, Route, Routes } from 'react-router';
import { GuestOnly, RequireAuth } from '../features/auth/access';
import { AuthCallback } from '../features/auth/AuthCallback';
import {
  EmailPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from '../features/auth/AuthPages';
import { AuthProvider } from '../features/auth/AuthProvider';
import { ProfilePage } from '../features/auth/ProfilePage';
import type { BrowserClient } from '../shared/lib/supabase/client';
import { AppShell } from './layout/AppShell';
import { AuthLayout } from './layout/AuthLayout';
import { ModulePage, NotFoundPage, OverviewPage, SettingsPage } from './Pages';
import { modules, settings } from './routes';
import { ThemeProvider } from './theme/ThemeProvider';
import './layout/shell.css';

export function App({ client }: { client?: BrowserClient | null | undefined }) {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider client={client}>
          <Routes>
            <Route element={<AuthLayout />}>
              <Route element={<GuestOnly />}>
                <Route path="/login" caseSensitive element={<LoginPage />} />
                <Route
                  path="/register"
                  caseSensitive
                  element={<RegisterPage />}
                />
                <Route
                  path="/forgot-password"
                  caseSensitive
                  element={<EmailPage mode="forgot" />}
                />
              </Route>
              <Route
                path="/verify-email"
                caseSensitive
                element={<EmailPage mode="verify" />}
              />
              <Route
                path="/reset-password"
                caseSensitive
                element={<ResetPasswordPage />}
              />
              <Route
                path="/auth/callback"
                caseSensitive
                element={<AuthCallback />}
              />
            </Route>
            <Route element={<RequireAuth />}>
              <Route element={<AppShell />}>
                <Route index element={<OverviewPage />} />
                {modules.map((module) => (
                  <Route
                    key={module.href}
                    path={module.href}
                    caseSensitive
                    element={<ModulePage module={module} />}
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
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
