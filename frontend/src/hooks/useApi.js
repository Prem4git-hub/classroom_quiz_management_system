import { useCallback, useEffect, useState } from 'react';
import { getApiError } from '../services/api.js';

export function useApi(fetcher) {
  const [state, setState] = useState({ data: null, error: '', isLoading: true, source: null });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetcher()
      .then((data) => {
        if (!cancelled) setState({ data, error: '', isLoading: false, source: fetcher });
      })
      .catch((error) => {
        if (!cancelled) {
          setState({
            data: null,
            error: getApiError(error).message,
            isLoading: false,
            source: fetcher,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetcher, reloadKey]);

  const reload = useCallback(() => {
    setState((previous) => ({ ...previous, error: '', isLoading: true }));
    setReloadKey((key) => key + 1);
  }, []);

  // The stored result belongs to an older fetcher: a newer request is still in flight.
  const isStale = state.source !== fetcher;

  return {
    data: state.data,
    error: isStale ? '' : state.error,
    isLoading: state.isLoading || isStale,
    reload,
  };
}