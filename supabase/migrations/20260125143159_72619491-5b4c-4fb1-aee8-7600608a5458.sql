-- Create enum for application status
CREATE TYPE public.application_status AS ENUM ('pending', 'approved', 'rejected', 'active', 'inactive');

-- Create enum for work type
CREATE TYPE public.work_type AS ENUM ('child_care', 'mother_care', 'father_care', 'hospital_companion', 'apartment_cleaning', 'office_cleaning', 'post_construction_cleaning');

-- Eklenen yeni tipler:
CREATE TYPE public.work_schedule AS ENUM ('live_in', 'full_time', 'part_time', 'seasonal', 'daily', 'hourly');
CREATE TYPE public.gender AS ENUM ('female', 'male');
CREATE TYPE public.smoking_status AS ENUM ('smoker', 'non_smoker');
CREATE TYPE public.qualification AS ENUM ('chess', 'swimming', 'yoga', 'violin', 'guitar', 'piano', 'flute', 'baglama', 'cello', 'saxophone', 'clarinet', 'drums', 'electric_guitar', 'trumpet', 'violoncello');

-- Create applications table (Buradaki tiplerin başına public. eklendi)
CREATE TABLE public.applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  birth_date DATE NOT NULL,
  city TEXT NOT NULL,
  phone TEXT NOT NULL,
  work_types public.work_type[] NOT NULL DEFAULT '{}',
  photo_url TEXT,
  status public.application_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

-- Create policy for public to insert applications (anyone can apply)
CREATE POLICY "Anyone can create applications"
ON public.applications
FOR INSERT
TO public
WITH CHECK (true);

-- Create policy for authenticated admins to read all applications
CREATE POLICY "Authenticated users can view applications"
ON public.applications
FOR SELECT
TO authenticated
USING (true);

-- Create policy for authenticated admins to update applications
CREATE POLICY "Authenticated users can update applications"
ON public.applications
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Create policy for authenticated admins to delete applications
CREATE POLICY "Authenticated users can delete applications"
ON public.applications
FOR DELETE
TO authenticated
USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_applications_updated_at
BEFORE UPDATE ON public.applications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for profile photos
INSERT INTO storage.buckets (id, name, public) VALUES ('profile-photos', 'profile-photos', true) ON CONFLICT (id) DO NOTHING;

-- Create storage policies
CREATE POLICY "Anyone can upload profile photos"
ON storage.objects
FOR INSERT
TO public
WITH CHECK (bucket_id = 'profile-photos');

CREATE POLICY "Profile photos are publicly accessible"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'profile-photos');