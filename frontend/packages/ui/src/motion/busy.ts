import { createContext, useCallback, useRef, useState } from 'react';
import type { FormEvent } from 'react';

/** True while the surrounding form is saving; its submit `Button` reads it. */
export const FormBusy = createContext(false);

const isPromise = (v: unknown): v is Promise<unknown> => typeof (v as { then?: unknown } | null)?.then === 'function';

/** Runs work and reports whether it is still going. A second call while it runs is ignored. */
export function useWorking(): [boolean, (work: () => unknown) => void] {
  const [working, setWorking] = useState(false);
  // A ref as well: two presses can land before React re-renders.
  const running = useRef(false);
  const start = useCallback((work: () => unknown) => {
    if (running.current) return;
    const result = work();
    if (!isPromise(result)) return;
    running.current = true;
    setWorking(true);
    const end = () => { running.current = false; setWorking(false); };
    result.then(end, end);
  }, []);
  return [working, start];
}

/** For a form whose `onSubmit` returns its save promise: one save at a time, and the submit button shows it. */
export function useBusySubmit(onSubmit?: (e: FormEvent<HTMLFormElement>) => unknown) {
  const [busy, start] = useWorking();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    start(() => onSubmit?.(e));
  };
  return [busy, submit] as const;
}
