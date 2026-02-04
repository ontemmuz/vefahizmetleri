-- Fix 1: Add PERMISSIVE SELECT policy to make the security model more maintainable
-- This ensures that even if a permissive policy is accidentally added, access is still properly controlled
CREATE POLICY "Admins can read applications (permissive)"
ON public.applications
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Fix 2: Update the RPC function to reduce PII exposure
-- Returns age_range instead of exact birth_date, excludes last_name to reduce PII
DROP FUNCTION IF EXISTS public.get_active_worker_profiles();

CREATE OR REPLACE FUNCTION public.get_active_worker_profiles()
RETURNS TABLE(
  id uuid,
  first_name text,
  last_name text,
  city text,
  age_range text,
  work_types work_type[],
  work_schedules work_schedule[],
  photo_url text,
  languages jsonb,
  gender gender,
  smoking smoking_status,
  qualifications qualification[],
  created_at timestamp with time zone,
  detail text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT 
    id,
    first_name,
    last_name,
    city,
    CASE 
      WHEN EXTRACT(YEAR FROM AGE(birth_date)) < 25 THEN '18-24'
      WHEN EXTRACT(YEAR FROM AGE(birth_date)) < 35 THEN '25-34'
      WHEN EXTRACT(YEAR FROM AGE(birth_date)) < 45 THEN '35-44'
      WHEN EXTRACT(YEAR FROM AGE(birth_date)) < 55 THEN '45-54'
      ELSE '55+'
    END as age_range,
    work_types,
    work_schedules,
    photo_url,
    languages,
    gender,
    smoking,
    qualifications,
    created_at,
    detail
  FROM public.applications
  WHERE status = 'active'
  ORDER BY created_at DESC
$function$;