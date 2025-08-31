import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

// Validate Supabase URL format
function isValidSupabaseUrl(url: string): boolean {
  try {
    return url.startsWith('https://') && url.includes('.supabase.co');
  } catch {
    return false;
  }
}

export const supabase = supabaseUrl && supabaseAnonKey && isValidSupabaseUrl(supabaseUrl)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export type AuthUser = { 
  id: string; 
  email: string | null; 
};

/**
 * Extract user from Bearer token in Authorization header
 */
export async function getUserFromBearer(req: any): Promise<AuthUser | null> {
  if (!supabase || process.env.AUTH_ENABLED !== 'true') {
    return null;
  }

  // Expect 'Authorization: Bearer <access_token>' from Supabase client
  const hdr = req.headers?.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : "";
  
  if (!token) {
    return null;
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return null;
    }

    return { 
      id: data.user.id, 
      email: data.user.email ?? null 
    };
  } catch (error) {
    console.error('Error getting user from bearer token:', error);
    return null;
  }
}

/**
 * Check if authentication is enabled
 */
export function isAuthEnabled(): boolean {
  return process.env.AUTH_ENABLED === 'true' && !!supabase;
}