import { useCallback, useEffect, useState } from 'react';
import { getApiError } from '../services/api.js';

export function useApi(fetcher) {
  const [state, setState] = useState({ data: null, error: '', isLoading: true });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetcher()
      .then((data) => {
        if (!cancelled) setState({ data, error: '', isLoading: false });
      })
      .catch((error) => {
        if (!cancelled) {
          setState({ data: null, error: getApiError(error).message, isLoading: false });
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

  return { ...state, reload };
}