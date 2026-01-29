-- Drop and recreate the RPC function to include gender field
DROP FUNCTION IF EXISTS public.get_active_worker_profiles();

CREATE FUNCTION public.get_active_worker_profiles()
RETURNS TABLE (
  id uuid,
  first_name text,
  last_name text,
  city text,
  birth_date date,
  work_types work_type[],
  photo_url text,
  languages jsonb,
  gender gender,
  created_at timestamp with time zone
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, first_name, last_name, city, birth_date, work_types, photo_url, languages, gender, created_at
  FROM public.applications
  WHERE status = 'active'
  ORDER BY created_at DESC
$$;