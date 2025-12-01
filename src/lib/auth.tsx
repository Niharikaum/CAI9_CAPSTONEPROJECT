import { createContext, useContext, useEffect, useState } from 'react';
import { User, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: AuthError | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  error: null,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AuthError | null>(null);

  useEffect(() => {
    // Check active sessions and sets the user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for changes on auth state
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      setLoading(false);

      // When a user signs in (or session restored), ensure a profiles row exists.
      // We use a best-effort upsert from the client so we don't require server-side triggers.
      (async () => {
        try {
          if (u) {
            const profilePayload: any = {
              id: u.id,
              username: u.user_metadata?.username ?? null,
              full_name: u.user_metadata?.full_name ?? null,
              created_at: new Date().toISOString()
            };
            // upsert profile (authenticated user must set id === auth.uid())
            await supabase.from('profiles').upsert([profilePayload] as any);
          }
        } catch (err) {
          // ignore profile creation errors in client (server should also enforce)
          console.debug('profile upsert failed', err);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    try {
      // log logout activity (best-effort)
      try {
        if (user) {
          await supabase.from('user_activity').insert([{ user_id: user.id, event: 'logout', device: navigator.userAgent }] as any);
        }
      } catch (_e) {
        // ignore logging errors
      }
      await supabase.auth.signOut();
      setUser(null);
    } catch (err) {
      setError(err as AuthError);
    }
  };

  const value = {
    user,
    loading,
    error,
    signOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};