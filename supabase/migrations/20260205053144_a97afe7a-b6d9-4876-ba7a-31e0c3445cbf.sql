-- Update the RPC function to use 5-year age ranges with 60+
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
      WHEN EXTRACT(YEAR FROM AGE(birth_date)) < 30 THEN '25-29'
      WHEN EXTRACT(YEAR FROM AGE(birth_date)) < 35 THEN '30-34'
      WHEN EXTRACT(YEAR FROM AGE(birth_date)) < 40 THEN '35-39'
      WHEN EXTRACT(YEAR FROM AGE(birth_date)) < 45 THEN '40-44'
      WHEN EXTRACT(YEAR FROM AGE(birth_date)) < 50 THEN '45-49'
      WHEN EXTRACT(YEAR FROM AGE(birth_date)) < 55 THEN '50-54'
      WHEN EXTRACT(YEAR FROM AGE(birth_date)) < 60 THEN '55-59'
      ELSE '60+'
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