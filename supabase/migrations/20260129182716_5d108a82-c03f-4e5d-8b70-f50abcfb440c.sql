-- Drop existing public policy that exposes all columns including phone
DROP POLICY IF EXISTS "Public can view active workers" ON public.applications;

-- Create function that returns only safe columns (excluding phone)
CREATE OR REPLACE FUNCTION public.get_active_worker_profiles()
RETURNS TABLE (
  id UUID,
  first_name TEXT,
  last_name TEXT,
  city TEXT,
  birth_date DATE,
  work_types work_type[],
  photo_url TEXT,
  languages JSONB,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, first_name, last_name, city, birth_date, work_types, photo_url, languages, created_at
  FROM public.applications
  WHERE status = 'active'
  ORDER BY created_at DESC
$$;

-- Grant execute permission to anonymous and authenticated users
GRANT EXECUTE ON FUNCTION public.get_active_worker_profiles() TO anon, authenticated;