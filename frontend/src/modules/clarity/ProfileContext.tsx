'use client';
import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { ClarityProfile } from '@/types/clarity';
import { useClarity } from './ClarityProvider';
import { useApi, type ApiState } from './hooks/useApi';

export interface UserProfileContextValue extends ApiState<ClarityProfile> {
  updateProfile: (patch: Record<string, unknown>) => Promise<ClarityProfile>;
  signOut: () => Promise<void>;
}

const ProfileContext = createContext<UserProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { client, mode } = useClarity();
  const router = useRouter();
  const state = useApi((c, signal) => c.getProfile({ signal }), []);

  useEffect(() => {
    if (mode === 'live' && state.status === 401) {
      try { window.localStorage.removeItem('clarity.access_token'); } catch { /* ignore */ }
      router.replace('/signin');
    }
  }, [mode, state.status, router]);

  const updateProfile = useCallback(
    async (patch: Record<string, unknown>) => {
      const updated = await client.updateProfile(patch);
      state.reload();
      return updated;
    },
    [client, state],
  );

  const signOut = useCallback(async () => {
    try { await client.logout(); } catch { /* ignore */ }
    try { window.localStorage.removeItem('clarity.access_token'); } catch { /* ignore */ }
    router.replace('/signin');
  }, [client, router]);

  return (
    <ProfileContext.Provider value={{ ...state, updateProfile, signOut }}>
      {children}
    </ProfileContext.Provider>
  );
}

export const UserProfileProvider = ProfileProvider;

export function useProfile(): UserProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}

export const useUserProfile = useProfile;
