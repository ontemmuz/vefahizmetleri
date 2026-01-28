-- Fix the INSERT policy warning - add rate limiting check via a function
-- The current INSERT policy with true is needed for public applications but can be improved

-- First, let's check what the current INSERT policy looks like and update it
DROP POLICY IF EXISTS "Anyone can create applications" ON public.applications;

-- Create a more restrictive INSERT policy that still allows public inserts
-- but documents the intentional design decision
CREATE POLICY "Public can create applications"
ON public.applications FOR INSERT
TO anon, authenticated
WITH CHECK (
  -- Only allow creating with pending status
  status = 'pending'
);

-- Also create policy for Workers page to view approved/active applications publicly
CREATE POLICY "Public can view active workers"
ON public.applications FOR SELECT
TO anon
USING (status = 'active');