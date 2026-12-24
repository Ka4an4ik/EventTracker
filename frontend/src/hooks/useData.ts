import { useCallback, useEffect, useState } from 'react';

type Loader<T> = (signal: AbortSignal) => Promise<T>;

interface Result<T> {
  loader: Loader<T>;
  version: number;
  data?: T;
  error?: unknown;
}

export function useData<T>(loader: Loader<T>, refreshInterval?: number) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result<T>>();

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const data = await loader(controller.signal);
        if (!controller.signal.aborted) {
          setResult({ loader, version, data });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult(previous => ({
            loader,
            version,
            data: refreshInterval && previous?.loader === loader ? previous.data : undefined,
            error,
          }));
        }
      } finally {
        if (refreshInterval && !controller.signal.aborted) {
          timer = setTimeout(() => void load(), refreshInterval);
        }
      }
    }
    void load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [loader, refreshInterval, version]);

  const reload = useCallback(() => setVersion(value => value + 1), []);
  const current = result?.loader === loader && result.version === version ? result : undefined;
  const previous = refreshInterval && result?.loader === loader ? result.data : undefined;
  return {
    data: current ? current.data : previous,
    error: current?.error,
    loading: !current && previous === undefined,
    reload,
  };
}
