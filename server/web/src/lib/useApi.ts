import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ApiError } from './api';

interface State<T> {
  data: T | undefined;
  error: ApiError | undefined;
  loading: boolean;
}

/**
 * Minimal data hook: fetch on mount and when deps change, optional polling,
 * and a refetch function. Keeps the previous data while refreshing.
 */
export function useApi<T>(fn: () => Promise<T>, deps: unknown[] = [], opts: { pollMs?: number; enabled?: boolean } = {}) {
  const [state, setState] = useState<State<T>>({ data: undefined, error: undefined, loading: opts.enabled !== false });
  const fnRef = useRef(fn);
  useLayoutEffect(() => {
    fnRef.current = fn;
  });
  const enabled = opts.enabled !== false;

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await fnRef.current();
      setState({ data, error: undefined, loading: false });
      return data;
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError(0, 'unknown', err instanceof Error ? err.message : String(err));
      setState((s) => ({ ...s, error: e, loading: false }));
      return undefined;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void load();
    if (!opts.pollMs) return;
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, opts.pollMs);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, opts.pollMs, load, ...deps]);

  return { ...state, refetch: load, setData: (d: T) => setState((s) => ({ ...s, data: d })) };
}
