import { createClient } from '@supabase/supabase-js';

// Publishable (public) key: safe to ship in the app. Row Level Security protects the data.
export const SUPABASE_URL = 'https://cwtexvsagifbbuiiyuou.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_p_JMe-nTq-1FkrWmabjwrQ_UmLdNdCv';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
