import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';

import { getProfile, signOut as apiSignOut, type Profile } from './api';

type AuthContextValue = {
  session: Session | null;
  userId: string | undefined;
  profile: Profile | null;
  /** True until we know whether someone is signed in (and their profile is loaded). */
  loading: boolean;
  isAdmin: boolean;
  isPublisher: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const profileKey = (userId: string | undefined) => ['profile', userId] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(!isConfigured);

  useEffect(() => {
    if (!isConfigured) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionLoaded(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setSessionLoaded(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const profileQuery = useQuery({
    queryKey: profileKey(userId),
    queryFn: () => getProfile(userId!),
    enabled: !!userId,
    staleTime: 5 * 60_000,
    // Offline cold start: don't hold the splash screen for long.
    retry: 1,
  });

  const refreshProfile = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: profileKey(userId) });
  }, [qc, userId]);

  const signOut = useCallback(async () => {
    await apiSignOut();
    qc.removeQueries({ queryKey: ['profile'] });
    qc.removeQueries({ queryKey: ['favorites'] });
    qc.removeQueries({ queryKey: ['conversations'] });
    qc.removeQueries({ queryKey: ['listings', 'mine'] });
  }, [qc]);

  const profile = profileQuery.data ?? null;
  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      userId,
      profile,
      loading: !sessionLoaded || (!!userId && profileQuery.isPending),
      isAdmin: !!profile?.is_admin,
      isPublisher: !!profile && (profile.account_type !== 'seeker' || profile.is_admin),
      refreshProfile,
      signOut,
    }),
    [session, userId, profile, sessionLoaded, profileQuery.isPending, refreshProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
