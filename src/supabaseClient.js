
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


if (typeof window !== 'undefined') {
  window.testLCFGuardian = async () => {
    const { data, error } = await supabase.functions.invoke(
      'lcf-guardian',
      {
        body: {
          content_type: 'post',
          text: 'Hello everyone! Welcome to LCF Hub.'
        }
      }
    );

    if (error) {
      console.error('Guardian test failed:', error);
      return;
    }

    console.log('Guardian test result:', data);
    return data;
  };
}


if (typeof window !== 'undefined') {
  window.testLCFGuardianText = async (text) => {
    const { data, error } = await supabase.functions.invoke(
      'lcf-guardian',
      {
        body: {
          content_type: 'post',
          text
        }
      }
    );

    if (error) {
      console.error('Guardian test failed:', error);
      return;
    }

    console.log('Guardian decision:', data);
    return data;
  };
}
