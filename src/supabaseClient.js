
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase configuration is missing. Check Render environment variables.'
  );
}

export const supabase = createClient(
  supabaseUrl.trim(),
  supabaseAnonKey.trim(),
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    },
    realtime: {
      params: {
        eventsPerSecond: 10
      }
    }
  }
);

// TEMPORARY: Revoke exposed login sessions
if (typeof window !== 'undefined') {
  window.revokeLCFSessions = async () => {
    const { error } = await supabase.auth.signOut({
      scope: 'global'
    });

    if (error) {
      console.error('Session revocation failed:', error.message);
      return;
    }

    console.log('Sessions revoked. Please sign in again.');
  };
}
