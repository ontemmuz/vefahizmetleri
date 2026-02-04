-- Add detail column for public display on Workers page
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS detail text DEFAULT NULL;