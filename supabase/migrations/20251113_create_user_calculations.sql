-- Create user_calculations table to track user activity metrics
CREATE TABLE IF NOT EXISTS public.user_calculations (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  metric_name text NOT NULL,
  metric_value numeric DEFAULT 0,
  metadata jsonb DEFAULT NULL,
  calculated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.user_calculations ENABLE ROW LEVEL SECURITY;

-- Create indexes for efficient queries
CREATE INDEX idx_user_calculations_user_id ON public.user_calculations(user_id);
CREATE INDEX idx_user_calculations_metric_name ON public.user_calculations(metric_name);
CREATE INDEX idx_user_calculations_calculated_at ON public.user_calculations(calculated_at DESC);

-- RLS Policy: Users can only see their own calculations
CREATE POLICY "Users can view their own calculations"
  ON public.user_calculations
  FOR SELECT
  USING (auth.uid() = user_id);

-- RLS Policy: Users can insert their own calculations
CREATE POLICY "Users can insert their own calculations"
  ON public.user_calculations
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS Policy: Users can update their own calculations
CREATE POLICY "Users can update their own calculations"
  ON public.user_calculations
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_user_calculations_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER user_calculations_timestamp
  BEFORE UPDATE ON public.user_calculations
  FOR EACH ROW
  EXECUTE FUNCTION update_user_calculations_timestamp();

-- Grant permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.user_calculations TO anon, authenticated;
GRANT INSERT ON public.user_calculations TO anon, authenticated;
GRANT UPDATE ON public.user_calculations TO anon, authenticated;
