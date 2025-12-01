-- Create profiles and user_activity tables
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Profiles table linked to auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text,
  full_name text,
  bio text,
  mobile_number text,
  location jsonb,
  notification_settings jsonb,
  last_active timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- User activity log
CREATE TABLE IF NOT EXISTS public.user_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  event text NOT NULL,
  meta jsonb,
  ip inet,
  device text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS and simple policies to allow users to manage their own profile and post activity
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_self_manage" ON public.profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_activity_insert_self" ON public.user_activity
  FOR INSERT USING (auth.role() = 'authenticated') WITH CHECK (auth.uid()::text = (new.user_id::text));
CREATE POLICY "user_activity_select_own" ON public.user_activity
  FOR SELECT USING (auth.uid() = user_id);

-- Trigger: keep updated_at current
CREATE OR REPLACE FUNCTION public.set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_set_timestamp
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE PROCEDURE public.set_timestamp();
