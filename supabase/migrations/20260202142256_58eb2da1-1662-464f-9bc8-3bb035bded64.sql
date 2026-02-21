-- 1. Önce eksik olan qualifications (nitelikler) sütununu tabloya ekliyoruz
ALTER TABLE public.applications 
ADD COLUMN IF NOT EXISTS qualifications public.qualification[] NOT NULL DEFAULT '{}';

-- 2. Ardından fonksiyonu güvenle oluşturuyoruz
DROP FUNCTION IF EXISTS public.get_active_worker_profiles();

CREATE FUNCTION public.get_active_worker_profiles()
 RETURNS TABLE(id uuid, first_name text, last_name text, city text, birth_date date, work_types public.work_type[], work_schedules public.work_schedule[], photo_url text, languages jsonb, gender public.gender, smoking public.smoking_status, qualifications public.qualification[], created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT id, first_name, last_name, city, birth_date, work_types, work_schedules, photo_url, languages, gender, smoking, qualifications, created_at
  FROM public.applications
  WHERE status = 'active'
  ORDER BY created_at DESC
$function$;