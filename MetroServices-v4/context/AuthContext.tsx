import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isConfigured, startedAsRecovery } from '../lib/supabase.ts';

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: 'user' | 'worker' | 'admin';
}

interface AuthCtx {
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  isWorker: boolean;
  loading: boolean;
  profileError: boolean;                 // logged in, but the profile row could not be loaded
  recovery: boolean;                     // the visitor arrived from a "reset password" email
  reloadProfile: () => Promise<void>;
  cancelRecovery: () => void;
  signUp: (email: string, password: string, fullName: string, phone: string) => Promise<{ error?: string; needsConfirm?: boolean }>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error?: string }>;
  updatePassword: (password: string) => Promise<{ error?: string }>;
}

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx);
export const useAuth = () => useContext(Ctx);

const friendly = (msg: string) => {
  if (/invalid login/i.test(msg)) return 'Wrong email or password.';
  if (/not confirmed/i.test(msg)) return 'Please confirm your email first (check your inbox and spam folder).';
  if (/already registered/i.test(msg)) return 'This email is already registered. Please log in.';
  if (/rate limit/i.test(msg)) return 'Too many attempts. Please wait a few minutes and try again.';
  if (/same as the old|different from the old/i.test(msg)) return 'Please choose a password you have not used before.';
  if (/at least \d+ char|weak/i.test(msg)) return 'That password is too weak. Use at least 8 characters.';
  return msg;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState(false);
  const [recovery, setRecovery] = useState(startedAsRecovery);
  const [loading, setLoading] = useState(isConfigured);

  useEffect(() => {
    if (!isConfigured) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (!data.session) setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      setSession(s);
      if (!s) { setProfile(null); setProfileError(false); setLoading(false); }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadProfile = useCallback(async (uid: string): Promise<{ profile: Profile | null; failed: boolean }> => {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (error) console.error('Could not load profile:', error.message);
    return { profile: (data as Profile) || null, failed: !!error || !data };
  }, []);

  const loadAll = useCallback(async (uid: string) => {
    let r = await loadProfile(uid);
    // If HQ registered this person as a worker with the same email, link the accounts now.
    if (r.profile && r.profile.role === 'user') {
      const { data: wid } = await supabase.rpc('claim_worker_profile');
      if (wid) r = await loadProfile(uid);
    }
    return r;
  }, [loadProfile]);

  const uid = session?.user.id;
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    setLoading(true);
    loadAll(uid).then(r => {
      if (cancelled) return;
      setProfile(r.profile); setProfileError(r.failed); setLoading(false);
    });
    return () => { cancelled = true; };
  }, [uid, loadAll]);

  // If HQ changes this person's role (for example links them as a worker) while the site is open,
  // pick it up when they come back to the tab instead of waiting for a re-login.
  useEffect(() => {
    if (!uid) return;
    const onVis = async () => {
      if (document.visibilityState !== 'visible') return;
      const r = await loadProfile(uid);
      if (r.profile) setProfile(p => (p && p.role === r.profile!.role && p.full_name === r.profile!.full_name ? p : r.profile));
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [uid, loadProfile]);

  const reloadProfile = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    const r = await loadAll(uid);
    setProfile(r.profile); setProfileError(r.failed); setLoading(false);
  }, [uid, loadAll]);

  const signUp: AuthCtx['signUp'] = async (email, password, fullName, phone) => {
    if (!isConfigured) return { error: 'Server is not configured yet (missing Supabase keys).' };
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: { full_name: fullName, phone }, emailRedirectTo: window.location.origin },
    });
    if (error) return { error: friendly(error.message) };
    if (data.user && data.user.identities?.length === 0) return { error: 'This email is already registered. Please log in.' };
    return { needsConfirm: !data.session };
  };

  const signIn: AuthCtx['signIn'] = async (email, password) => {
    if (!isConfigured) return { error: 'Server is not configured yet (missing Supabase keys).' };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? { error: friendly(error.message) } : {};
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null); setRecovery(false);
  };

  const resetPassword: AuthCtx['resetPassword'] = async (email) => {
    if (!isConfigured) return { error: 'Server is not configured yet (missing Supabase keys).' };
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    return error ? { error: friendly(error.message) } : {};
  };

  const updatePassword: AuthCtx['updatePassword'] = async (password) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: friendly(error.message) };
    setRecovery(false);
    return {};
  };

  return (
    <Ctx.Provider value={{
      user: session?.user ?? null, profile,
      isAdmin: profile?.role === 'admin', isWorker: profile?.role === 'worker',
      loading, profileError, recovery, reloadProfile, cancelRecovery: () => setRecovery(false),
      signUp, signIn, signOut, resetPassword, updatePassword,
    }}>
      {children}
    </Ctx.Provider>
  );
};
