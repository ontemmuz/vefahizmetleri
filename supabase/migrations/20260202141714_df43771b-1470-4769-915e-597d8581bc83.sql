-- Add work_schedules column to applications table
ALTER TABLE public.applications 
ADD COLUMN work_schedules public.work_schedule[] DEFAULT '{}' NOT NULL;