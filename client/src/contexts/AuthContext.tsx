import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isAuthEnabled } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password?: string) => Promise<{ error?: string }>;
  signUp: (email: string, password?: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  authEnabled: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isAuthEnabled) {
      setIsLoading(false);
      return;
    }

    // Get initial session
    supabase!.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase!.auth.onAuthStateChange(
      async (event, session) => {
        setUser(session?.user ?? null);
        setIsLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password?: string) => {
    if (!isAuthEnabled || !supabase) {
      return { error: 'Authentication not enabled' };
    }

    try {
      if (password) {
        // Email/password sign in
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        return { error: error?.message };
      } else {
        // Magic link sign in
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback/supabase`,
          },
        });
        return { error: error?.message };
      }
    } catch (error: any) {
      return { error: error.message || 'Sign in failed' };
    }
  };

  const signUp = async (email: string, password?: string) => {
    if (!isAuthEnabled || !supabase) {
      return { error: 'Authentication not enabled' };
    }

    try {
      if (password) {
        // Email/password sign up
        const { error } = await supabase.auth.signUp({
          email,
          password,
        });
        return { error: error?.message };
      } else {
        // Magic link sign up (same as sign in for passwordless)
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback/supabase`,
          },
        });
        return { error: error?.message };
      }
    } catch (error: any) {
      return { error: error.message || 'Sign up failed' };
    }
  };

  const signOut = async () => {
    if (!isAuthEnabled || !supabase) return;
    
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    signIn,
    signUp,
    signOut,
    authEnabled: isAuthEnabled,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}