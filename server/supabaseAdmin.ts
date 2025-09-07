import { createClient } from "@supabase/supabase-js";

// Check for required Supabase environment variables
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Debug logging in development
if (process.env.NODE_ENV === 'development') {
  console.log('Supabase Admin Configuration:', {
    url: supabaseUrl ? `${supabaseUrl.substring(0, 30)}...` : 'undefined',
    serviceRoleKey: supabaseServiceRoleKey ? 'present' : 'undefined',
    env: process.env.NODE_ENV
  });
}

// Only create client if both required environment variables are present
export const supabaseAdmin = supabaseUrl && supabaseServiceRoleKey
  ? createClient(
      supabaseUrl,
      supabaseServiceRoleKey,   // MUST be service-role
      { auth: { persistSession: false, autoRefreshToken: false } }
    )
  : null;

export const isSupabaseAdminEnabled = !!supabaseAdmin;