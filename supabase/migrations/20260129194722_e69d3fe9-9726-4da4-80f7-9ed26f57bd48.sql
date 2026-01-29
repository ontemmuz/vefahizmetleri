-- Remove the public upload policy that allows anyone to bypass edge function protections
DROP POLICY IF EXISTS "Anyone can upload profile photos" ON storage.objects;

-- Create a restrictive policy that only allows service role (edge functions) to upload
-- This ensures all uploads go through our rate-limited edge function
CREATE POLICY "Service role uploads only"
ON storage.objects FOR INSERT
TO service_role
WITH CHECK (bucket_id = 'profile-photos');

-- Keep existing policies for admin viewing and deletion
-- (They should already exist from previous migrations)