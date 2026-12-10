import { useRef, useState } from 'react';

export function useAction() {
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setError('');
    try {
      await action();
    } catch {
      setError('The request could not be completed. Try again.');
    } finally {
      lock.current = false;
      setPending(false);
    }
  }

  return { pending, error, setError, run };
}
