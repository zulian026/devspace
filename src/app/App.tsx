import { lazy, Suspense } from 'react';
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
import type { BrowserClient } from '../shared/lib/supabase/client';
import { AuthLayout } from './layout/AuthLayout';
import { ThemeProvider } from './theme/ThemeProvider';
import './layout/shell.css';

const WorkspaceApp = lazy(() => import('./WorkspaceApp'));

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
              <Route
                path="*"
                element={
                  <Suspense
                    fallback={
                      <p role="status" className="p-5 text-secondary">
                        Opening workspace…
                      </p>
                    }
                  >
                    <WorkspaceApp />
                  </Suspense>
                }
              />
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
