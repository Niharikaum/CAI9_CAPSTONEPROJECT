# AR Navigation - Setup Guide

## Email Configuration Issue & Solutions

### Problem
Users are getting "invalid login credentials" after signup, and no confirmation email is being sent.

### Causes & Solutions

#### Solution 1: Disable Email Confirmation (Recommended for Development)
1. Go to your Supabase Project Dashboard
2. Navigate to **Authentication** → **Providers**
3. Click on **Email**
4. Disable **Confirm email** toggle
5. This allows users to sign up and login immediately without email confirmation

#### Solution 2: Configure Email Provider (For Production)
1. Go to **Authentication** → **Providers** → **Email**
2. Choose your email provider:
   - **Supabase** (default, limited to 4 emails/hour free tier)
   - **SendGrid** (recommended for production)
   - **AWS SES**

### For Gmail OAuth Setup

#### Step 1: Create Google OAuth Credentials
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing
3. Navigate to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth 2.0 Client IDs**
5. Choose **Web application**
6. Add authorized redirect URIs:
   - `https://your-project.supabase.co/auth/v1/callback?provider=google`
   - `http://localhost:3000/` (for local development)
   - `http://localhost:8081/` (for Vite dev server)

#### Step 2: Configure in Supabase
1. Go to your Supabase Dashboard
2. Navigate to **Authentication** → **Providers**
3. Click on **Google**
4. Paste your Google Client ID and Client Secret
5. Enable the provider

### Environment Variables Required

```bash
# .env.local (development)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_LOCAL_API_URL=http://localhost:8787  # Optional: for local server

# If using local Node server for OpenAI
SERVER_OPENAI_KEY=your-openai-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Testing the Setup

#### Test Email Signup (if email confirmation disabled):
1. Go to http://localhost:8081/auth/signup
2. Enter email and password
3. Click "Sign up with email"
4. Should redirect to login page with success message
5. Go to http://localhost:8081/auth/login
6. Login with same credentials
7. Should redirect to home page

#### Test Gmail Signup:
1. Go to http://localhost:8081/auth/signup
2. Click "Sign up with Google"
3. Follow Google OAuth flow
4. Should be logged in and redirected to home page

### Database Migrations Needed

Apply these migrations to your Supabase database:

```sql
-- Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  username text,
  bio text,
  mobile_number text,
  location jsonb,
  notification_settings jsonb,
  last_active timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Create user_activity table
CREATE TABLE IF NOT EXISTS public.user_activity (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  event_type text NOT NULL,
  event_data jsonb,
  created_at timestamp with time zone DEFAULT now()
);

-- Create alerts table
CREATE TABLE IF NOT EXISTS public.alerts (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  type text,
  description text,
  is_active boolean DEFAULT true
);

-- Create user_calculations table
CREATE TABLE IF NOT EXISTS public.user_calculations (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  metric_name text NOT NULL,
  metric_value numeric DEFAULT 0,
  metadata jsonb,
  calculated_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_calculations ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Similar policies for other tables...
```

### Troubleshooting

**Issue: "Invalid login credentials" after signup**
- Solution: Disable email confirmation or wait for confirmation email
- Check: Verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are correct

**Issue: Gmail login doesn't work**
- Check: Google OAuth credentials are correctly configured in Supabase
- Check: Redirect URI matches your app URL exactly
- Check: Google Cloud Console has the necessary APIs enabled

**Issue: Confirmation emails not arriving**
- Check: Email provider is configured in Supabase
- Check: Supabase free tier email limit (4/hour)
- Solution: Use SendGrid for more emails

**Issue: CORS errors**
- Check: Your app URL is whitelisted in Supabase
- Add to Supabase → Authentication → URL Configuration

### Files Modified for Auth

- `src/components/auth/AuthForm.tsx` - Auth form with email & Google OAuth
- `src/pages/Login.tsx` - Login page with messages
- `src/pages/Signup.tsx` - Signup page with styled header
- `src/lib/auth.tsx` - Auth context and provider
- `src/lib/theme.tsx` - Theme preferences persistence
- `src/pages/Profile.tsx` - User profile management
- `src/App.tsx` - Routes and providers setup

### Next Steps

1. Configure email provider OR disable confirmation
2. Set up Google OAuth credentials
3. Apply database migrations
4. Test email signup/login flow
5. Test Google OAuth flow
6. Verify theme preferences save to database
7. Check user_activity logs for login/signup events
