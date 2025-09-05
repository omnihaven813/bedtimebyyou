import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { db } from './db';
import { users, accessTokens } from '@shared/schema';
import { eq } from 'drizzle-orm';

// Initialize Supabase client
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

if (!supabaseUrl || !supabaseAnonKey || !isValidSupabaseUrl(supabaseUrl)) {
  console.warn('Supabase not configured or invalid URL - running without auth provider integration');
}

export const supabase = supabaseUrl && supabaseAnonKey && isValidSupabaseUrl(supabaseUrl)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Generate a short-lived access token (10 minutes) for secure API access
 * Replaces direct session_id exposure in URLs
 */
export async function generateAccessToken(data: {
  orderId?: string;
  subscriptionId?: string;
  userId?: string;
}): Promise<string> {
  const tokenSecret = process.env.TOKEN_SECRET || 'dev-token-secret-change-in-production';
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  
  // Generate secure random token
  const token = crypto.randomBytes(32).toString('hex');
  
  // Store in database for validation
  await db.insert(accessTokens).values({
    token,
    orderId: data.orderId,
    subscriptionId: data.subscriptionId,
    userId: data.userId,
    expiresAt,
  });
  
  return token;
}

/**
 * Validate an access token and return its associated data
 */
export async function validateAccessToken(token: string): Promise<{
  orderId?: string;
  subscriptionId?: string;
  userId?: string;
} | null> {
  const [accessToken] = await db
    .select()
    .from(accessTokens)
    .where(eq(accessTokens.token, token));
    
  if (!accessToken || new Date() > accessToken.expiresAt) {
    return null;
  }
  
  return {
    orderId: accessToken.orderId || undefined,
    subscriptionId: accessToken.subscriptionId || undefined,
    userId: accessToken.userId || undefined,
  };
}

/**
 * Send magic link via Supabase Auth with session context preservation
 */
export async function sendMagicLink(email: string, sessionId?: string): Promise<boolean> {
  if (!supabase) {
    console.log('Magic link simulation for:', email);
    return true; // Simulate success in development
  }
  
  try {
    // Preserve session_id through the auth flow
    const redirectUrl = sessionId 
      ? `${process.env.REPLIT_DEV_DOMAIN || 'http://localhost:5000'}/auth/supabase/callback?session_id=${sessionId}`
      : `${process.env.REPLIT_DEV_DOMAIN || 'http://localhost:5000'}/auth/supabase/callback`;
    
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: redirectUrl
      }
    });
    
    return !error;
  } catch (error) {
    console.error('Magic link error:', error);
    return false;
  }
}

/**
 * Verify Supabase user session
 */
export async function verifySupabaseUser(accessToken: string): Promise<{
  id: string;
  email: string;
} | null> {
  if (!supabase) return null;
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    
    if (error || !user || !user.email) {
      return null;
    }
    
    return {
      id: user.id,
      email: user.email
    };
  } catch (error) {
    console.error('User verification error:', error);
    return null;
  }
}

/**
 * Create or update user with Supabase integration
 */
export async function upsertUserWithAuth(data: {
  email: string;
  supabaseUserId?: string;
  stripeCustomerId?: string;
  isGuest?: boolean;
}): Promise<string> {
  // Check if user already exists
  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, data.email));
    
  if (existingUser) {
    // Update existing user
    const [user] = await db
      .update(users)
      .set({
        supabaseUserId: data.supabaseUserId || existingUser.supabaseUserId,
        stripeCustomerId: data.stripeCustomerId || existingUser.stripeCustomerId,
        isGuest: data.isGuest !== undefined ? data.isGuest : existingUser.isGuest,
        lastSignInAt: data.supabaseUserId ? new Date() : existingUser.lastSignInAt,
      })
      .where(eq(users.id, existingUser.id))
      .returning();
    return user.id;
  }
  
  // Create new user
  const [user] = await db
    .insert(users)
    .values({
      email: data.email,
      supabaseUserId: data.supabaseUserId,
      stripeCustomerId: data.stripeCustomerId,
      isGuest: data.isGuest ?? true,
      lastSignInAt: data.supabaseUserId ? new Date() : undefined,
    })
    .returning();
    
  return user.id;
}