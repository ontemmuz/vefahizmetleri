-- Drop and recreate get_active_worker_profiles to include work_schedules
DROP FUNCTION IF EXISTS public.get_active_worker_profiles();

CREATE FUNCTION public.get_active_worker_profiles()
 RETURNS TABLE(id uuid, first_name text, last_name text, city text, birth_date date, work_types work_type[], work_schedules work_schedule[], photo_url text, languages jsonb, gender gender, smoking smoking_status, qualifications qualification[], created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT id, first_name, last_name, city, birth_date, work_types, work_schedules, photo_url, languages, gender, smoking, qualifications, created_at
  FROM public.applications
  WHERE status = 'active'
  ORDER BY created_at DESC
$function$;