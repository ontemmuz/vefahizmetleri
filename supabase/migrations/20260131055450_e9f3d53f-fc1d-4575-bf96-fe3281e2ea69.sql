-- Create enum for smoking status
-- CREATE TYPE public.smoking_status AS ENUM ('smoker', 'non_smoker');

-- Add smoking column to applications table
ALTER TABLE public.applications
ADD COLUMN smoking public.smoking_status NOT NULL DEFAULT 'non_smoker';

-- Drop the existing function first
DROP FUNCTION IF EXISTS public.get_active_worker_profiles();

-- Recreate the function with smoking column included
CREATE FUNCTION public.get_active_worker_profiles()
 RETURNS TABLE(id uuid, first_name text, last_name text, city text, birth_date date, work_types work_type[], photo_url text, languages jsonb, gender gender, smoking public.smoking_status, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT id, first_name, last_name, city, birth_date, work_types, photo_url, languages, gender, smoking, created_at
  FROM public.applications
  WHERE status = 'active'
  ORDER BY created_at DESC
$function$;