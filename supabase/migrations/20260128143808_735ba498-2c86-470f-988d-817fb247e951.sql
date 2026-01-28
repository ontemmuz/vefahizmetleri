-- Add new work types to the enum
ALTER TYPE public.work_type ADD VALUE IF NOT EXISTS 'hospital_companion';
ALTER TYPE public.work_type ADD VALUE IF NOT EXISTS 'apartment_cleaning';
ALTER TYPE public.work_type ADD VALUE IF NOT EXISTS 'office_cleaning';
ALTER TYPE public.work_type ADD VALUE IF NOT EXISTS 'post_construction_cleaning';