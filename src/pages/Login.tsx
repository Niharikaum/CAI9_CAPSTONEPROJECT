import { AuthForm } from "@/components/auth/AuthForm";
import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Alert } from "@/components/ui/alert";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate('/');
      }
    });

    // Get message from signup redirect
    const state = location.state as any;
    if (state?.message) {
      setMessage(state.message);
    }
  }, [navigate, location]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-primary/5">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent mb-2">
            AR Navigation
          </h1>
          <p className="text-muted-foreground">Smart Railway Navigation System</p>
        </div>

        {message && (
          <Alert className="mb-4 bg-blue-50 text-blue-900 border-blue-200">
            {message}
          </Alert>
        )}

        <AuthForm mode="login" />
      </div>
    </div>
  );
}