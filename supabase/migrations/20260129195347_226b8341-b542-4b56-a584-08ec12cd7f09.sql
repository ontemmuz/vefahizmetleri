-- Create gender enum type
-- CREATE TYPE public.gender AS ENUM ('female', 'male');

-- Add gender column to applications table (required field)
ALTER TABLE public.applications 
ADD COLUMN gender public.gender NOT NULL DEFAULT 'female';

-- Remove the default after adding the column (for new inserts to require explicit value)
ALTER TABLE public.applications 
ALTER COLUMN gender DROP DEFAULT;