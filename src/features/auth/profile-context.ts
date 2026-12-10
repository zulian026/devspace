import { createContext, useContext } from 'react';

export type Profile =
  | { status: 'loading' | 'missing' | 'error' }
  | { status: 'ready'; name: string };
export const ProfileContext = createContext<{
  profile: Profile;
  saveName: (name: string) => Promise<boolean>;
} | null>(null);

export function useProfile() {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('ProfileProvider is required.');
  return value;
}
