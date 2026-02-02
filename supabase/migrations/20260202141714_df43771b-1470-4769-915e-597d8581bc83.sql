-- Create work_schedule enum type
CREATE TYPE public.work_schedule AS ENUM (
  'live_in',
  'full_time',
  'part_time',
  'seasonal',
  'daily',
  'hourly'
);

-- Add work_schedules column to applications table
ALTER TABLE public.applications 
ADD COLUMN work_schedules public.work_schedule[] DEFAULT '{}' NOT NULL;