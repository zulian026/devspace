import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { BrowserClient } from '../../shared/lib/supabase/client';
import { ProfileContext, type Profile } from './profile-context';
import { nameField } from './validation';

export function ProfileProvider({
  client,
  id,
  children,
}: {
  client: BrowserClient;
  id: string;
  children: ReactNode;
}) {
  const [profile, setProfile] = useState<Profile>({ status: 'loading' });
  const active = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    active.current = controller;
    async function load() {
      try {
        const { data, error } = await client
          .from('profiles')
          .select('display_name')
          .eq('id', id)
          .abortSignal(controller.signal)
          .maybeSingle();
        if (controller.signal.aborted) return;
        if (error) setProfile({ status: 'error' });
        else if (data) setProfile({ status: 'ready', name: data.display_name });
        else setProfile({ status: 'missing' });
      } catch {
        if (!controller.signal.aborted) setProfile({ status: 'error' });
      }
    }
    void load();
    return () => controller.abort();
  }, [client, id]);

  async function saveName(name: string) {
    const parsed = nameField.safeParse(name);
    const signal = active.current?.signal;
    if (!parsed.success || !signal || signal.aborted) return false;
    const { data, error } = await client
      .from('profiles')
      .update({ display_name: parsed.data })
      .eq('id', id)
      .select('display_name')
      .abortSignal(signal)
      .maybeSingle();
    if (error || !data || signal.aborted) return false;
    setProfile({ status: 'ready', name: data.display_name });
    return true;
  }

  return (
    <ProfileContext value={{ profile, saveName }}>{children}</ProfileContext>
  );
}
