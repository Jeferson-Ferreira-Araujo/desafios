import { useCallback, useEffect, useState } from 'react';

// tiny data-fetching helper — a stand-in for react-query until we have a real API
type Fn<T> = () => Promise<T>;

export function useAsync<T>(fn: Fn<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const run = useCallback(() => {
    let alive = true;
    setLoading(true);
    fn()
      .then((res) => {
        if (alive) {
          setData(res);
          setError(null);
        }
      })
      .catch((e) => alive && setError(e as Error))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => run(), [run]);

  return { data, loading, error, refetch: run };
}
