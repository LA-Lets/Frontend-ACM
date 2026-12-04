import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { decodeJwtPayload } from '../utils/rbacHelpers';

const DEFAULT_TOKEN_TTL_SECONDS = 900;

const resolveExpiresAt = (token, expiresInSeconds) => {
  const claims = decodeJwtPayload(token);
  if (typeof claims?.exp === 'number' && Number.isFinite(claims.exp)) {
    return claims.exp * 1000;
  }
  const ttlSeconds =
    typeof expiresInSeconds === 'number' && expiresInSeconds > 0
      ? expiresInSeconds
      : DEFAULT_TOKEN_TTL_SECONDS;
  return Date.now() + ttlSeconds * 1000;
};

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      expiresAt: null,
      isAuthenticated: false,

      setAuth: (user, token, expiresIn) => {
        set({
          user,
          token,
          expiresAt: token ? resolveExpiresAt(token, expiresIn) : null,
          isAuthenticated: Boolean(token),
        });
      },

      updateToken: (token, expiresIn) => {
        set({
          token,
          expiresAt: token ? resolveExpiresAt(token, expiresIn) : null,
          isAuthenticated: Boolean(token),
        });
      },

      logout: () => {
        set({
          user: null,
          token: null,
          expiresAt: null,
          isAuthenticated: false,
        });
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth-storage');
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

export default useAuthStore;
