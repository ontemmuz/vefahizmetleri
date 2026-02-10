
-- Fix 1: Remove duplicate SELECT policy on applications table
DROP POLICY IF EXISTS "Admins can read applications (permissive)" ON public.applications;

-- Fix 2: Add a PERMISSIVE policy allowing public SELECT of active workers
-- This replaces the need for SECURITY DEFINER RPC function
CREATE POLICY "Public can view active worker profiles"
ON public.applications FOR SELECT
TO anon, authenticated
USING (status = 'active');

-- Drop the SECURITY DEFINER RPC function (no longer needed)
DROP FUNCTION IF EXISTS public.get_active_worker_profiles();
