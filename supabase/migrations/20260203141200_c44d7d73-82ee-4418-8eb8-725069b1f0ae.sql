-- Add notes column to applications table for admin comments
ALTER TABLE public.applications 
ADD COLUMN notes text DEFAULT NULL;

-- Add a check constraint for max length
ALTER TABLE public.applications 
ADD CONSTRAINT notes_max_length CHECK (char_length(notes) <= 500);