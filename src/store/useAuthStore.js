import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const USER_PREVIEW_IDENTITY = {
  readonly: {
    id: 'f9000001-12ab-4c34-9d56-000000000004',
    name: 'Read-Only User (Preview)',
    email: 'viewer@company.com',
  },
  basic: {
    id: 'f9000001-12ab-4c34-9d56-000000000005',
    name: 'Basic User (Preview)',
    email: 'member@company.com',
  },
};

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      sessionMode: 'live',
      previewProfile: null,

      setAuth: (user, token) => {
        set({
          user,
          token,
          isAuthenticated: Boolean(token),
          sessionMode: 'live',
          previewProfile: null,
        });
      },

      setUserPreview: (profile = 'readonly') => {
        const resolvedProfile = profile === 'basic' ? 'basic' : 'readonly';
        set({
          user: USER_PREVIEW_IDENTITY[resolvedProfile],
          token: null,
          isAuthenticated: true,
          sessionMode: 'user_preview',
          previewProfile: resolvedProfile,
        });
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          sessionMode: 'live',
          previewProfile: null,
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
