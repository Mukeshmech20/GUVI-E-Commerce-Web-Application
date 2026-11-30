import { useCallback, useEffect, useRef, useState } from 'react';

/** Runs an async loader whenever deps change; ignores stale responses. */
export default function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const run = useRef(0);
  const load = useCallback(() => {
    const id = ++run.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    return loader()
      .then((data) => { if (id === run.current) setState({ data, loading: false, error: null }); })
      .catch((error) => { if (id === run.current) setState({ data: null, loading: false, error }); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { load(); return () => { run.current += 1; }; }, [load]);
  return { ...state, reload: load };
}
