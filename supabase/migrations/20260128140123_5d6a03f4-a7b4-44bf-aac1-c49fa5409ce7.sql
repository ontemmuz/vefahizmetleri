-- Add database constraints for input validation
ALTER TABLE public.applications
ADD CONSTRAINT valid_phone_format 
CHECK (phone ~ '^[0-9]{10,11}$');

ALTER TABLE public.applications
ADD CONSTRAINT reasonable_birth_date
CHECK (birth_date BETWEEN '1930-01-01' AND CURRENT_DATE - INTERVAL '16 years');

ALTER TABLE public.applications
ADD CONSTRAINT name_length
CHECK (length(first_name) BETWEEN 1 AND 100 AND length(last_name) BETWEEN 1 AND 100);

ALTER TABLE public.applications
ADD CONSTRAINT city_length
CHECK (length(city) BETWEEN 1 AND 100);

ALTER TABLE public.applications
ADD CONSTRAINT work_types_not_empty
CHECK (array_length(work_types, 1) > 0);

-- Add explicit restrictive policies for user_roles write operations
CREATE POLICY "No direct role insertion"
ON public.user_roles FOR INSERT
TO authenticated
WITH CHECK (false);

CREATE POLICY "No role updates"
ON public.user_roles FOR UPDATE
TO authenticated
USING (false)
WITH CHECK (false);

CREATE POLICY "No role deletion"
ON public.user_roles FOR DELETE
TO authenticated
USING (false);