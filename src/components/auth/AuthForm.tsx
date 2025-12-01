import { useState } from 'react';
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { supabase } from '@/lib/supabase';
import { useNavigate } from 'react-router-dom';
import { Mail } from 'lucide-react';

interface AuthFormProps {
  mode: 'login' | 'signup';
}

export function AuthForm({ mode }: AuthFormProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEmailForm, setShowEmailForm] = useState(false);

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
          queryParams: {
            prompt: 'consent',
          },
        },
      });
      if (error) throw error;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign in failed');
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'signup') {
        // For signup, we'll use signUp with autoConfirm if email provider is configured
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
            // Disable email verification if you want instant access
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        
        if (error) throw error;

        // Log signup activity
        try {
          if (data.user) {
            await supabase
              .from('user_activity')
              .insert([
                {
                  user_id: data.user.id,
                  event_type: 'signup',
                  event_data: { full_name: fullName, method: 'email' },
                } as any,
              ]);
          }
        } catch (e) {
          console.debug('Failed to log signup activity:', e);
        }

        // If user is immediately confirmed, redirect to home
        if (data.user?.confirmed_at) {
          navigate('/');
        } else {
          // Otherwise show confirmation message
          navigate('/auth/login', {
            state: {
              message: 'Signup successful! Check your email to confirm your account, or try logging in if email confirmation is disabled.',
              email: email,
            },
          });
        }
      } else {
        // Login flow
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          // Provide helpful error messages
          if (error.message.includes('Invalid login credentials')) {
            throw new Error(
              'Invalid email or password. If you just signed up, please check your email for confirmation or try signing in with Google.'
            );
          }
          throw error;
        }

        // Log login activity
        try {
          if (data.user) {
            await supabase
              .from('user_activity')
              .insert([
                {
                  user_id: data.user.id,
                  event_type: 'login',
                  event_data: { device: navigator.userAgent },
                } as any,
              ]);
          }
        } catch (e) {
          console.debug('Failed to log login activity:', e);
        }

        navigate('/');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An error occurred';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto p-6 shadow-lg">
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-center mb-6">
          {mode === 'login' ? 'Welcome Back' : 'Create Account'}
        </h2>

        {error && (
          <Alert variant="destructive">
            {error}
          </Alert>
        )}

        {/* Gmail OAuth Button - Always Visible */}
        <Button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
          className="w-full h-10 gap-2 bg-white border-2 border-gray-300 text-gray-700 hover:bg-gray-50"
        >
          {googleLoading ? (
            <span className="animate-spin">⚙️</span>
          ) : (
            <Mail className="h-4 w-4" />
          )}
          {mode === 'login' ? 'Sign in with Google' : 'Sign up with Google'}
        </Button>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-card text-muted-foreground">Or {mode === 'login' ? 'sign in' : 'sign up'} with email</span>
          </div>
        </div>

        {/* Email/Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          )}

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </div>

        <Button 
          type="submit" 
          className="w-full"
          disabled={loading}
        >
          {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Sign Up'}
        </Button>

        <div className="text-center text-sm text-muted-foreground">
          {mode === 'login' ? (
            <>
              Don't have an account?{' '}
              <Button 
                variant="link" 
                className="p-0" 
                onClick={() => navigate('/auth/signup')}
              >
                Sign up
              </Button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <Button 
                variant="link" 
                className="p-0" 
                onClick={() => navigate('/auth/login')}
              >
                Sign in
              </Button>
            </>
          )}
        </div>
        </form>
      </div>
    </Card>
  );
}