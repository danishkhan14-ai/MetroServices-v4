import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Read BEFORE the client starts: supabase removes the #access_token=...&type=recovery part of the URL
// as soon as it signs the visitor in from a password-reset email.
export const startedAsRecovery = typeof window !== 'undefined' && /type=recovery/.test(window.location.hash);

export const isConfigured = Boolean(url && key);
export const supabase = createClient(url || 'http://localhost:54321', key || 'missing-key');
