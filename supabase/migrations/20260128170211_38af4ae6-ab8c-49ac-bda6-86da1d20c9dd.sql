-- Add languages column to applications table
-- Format: JSONB array of objects like [{"language": "Türkçe", "level": "Çok İyi"}, ...]
ALTER TABLE public.applications 
ADD COLUMN languages JSONB DEFAULT '[]'::jsonb;