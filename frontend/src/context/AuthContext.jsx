import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService.js';
import { tokenStorage } from '../services/api.js';

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only "loading" if there is a saved token that still needs to be checked.
  const [isLoading, setIsLoading] = useState(() => Boolean(tokenStorage.get()));

  // Restore the session after a page refresh.
  useEffect(() => {
    if (!tokenStorage.get()) return undefined;

    let cancelled = false;

    authService
      .getMe()
      .then((currentUser) => {
        if (!cancelled) setUser(currentUser);
      })
      .catch((error) => {
        if (cancelled) return;
        if (error.response?.status === 401) {
          tokenStorage.remove();
        }
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Keep the screen honest when the token disappears behind our back:
  //  - "pageshow" + persisted: the browser restored an old page from its back/forward cache
  //  - "storage": the token changed in another tab (for example, logout there)
  useEffect(() => {
    const clearUserIfTokenIsGone = () => {
      if (!tokenStorage.get()) {
        setUser(null);
      }
    };

    const handlePageShow = (event) => {
      if (event.persisted) clearUserIfTokenIsGone();
    };

    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('storage', clearUserIfTokenIsGone);

    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('storage', clearUserIfTokenIsGone);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const { token, user: loggedInUser } = await authService.login(credentials);
    tokenStorage.set(token);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback((details) => authService.register(details), []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // The token may already be expired; we still log out locally.
    }
    tokenStorage.remove();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (changes) => {
    const updatedUser = await authService.updateProfile(changes);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  // The server ends every older session, so the fresh token must be stored right away.
  const changePassword = useCallback(async (passwords) => {
    const { token, user: updatedUser } = await authService.changePassword(passwords);
    tokenStorage.set(token);
    setUser(updatedUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
    }),
    [user, isLoading, login, register, logout, updateProfile, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}