import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

// In-memory rate limiting store (resets on function restart)
// For production, consider using Upstash Redis or similar
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

const RATE_LIMIT_MAX = 3; // Max 3 submissions per IP per day
const RATE_LIMIT_WINDOW = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

function checkRateLimit(clientIp: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const record = rateLimitStore.get(clientIp);

  // Clean up old entries
  if (record && now > record.resetTime) {
    rateLimitStore.delete(clientIp);
  }

  const currentRecord = rateLimitStore.get(clientIp);

  if (!currentRecord) {
    rateLimitStore.set(clientIp, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: RATE_LIMIT_MAX - 1 };
  }

  if (currentRecord.count >= RATE_LIMIT_MAX) {
    return { allowed: false, remaining: 0 };
  }

  currentRecord.count++;
  return { allowed: true, remaining: RATE_LIMIT_MAX - currentRecord.count };
}

// Validation functions
function validatePhone(phone: string): boolean {
  const digitsOnly = phone.replace(/\D/g, '');
  return digitsOnly.length >= 10 && digitsOnly.length <= 11;
}

function validateBirthDate(birthDate: string): boolean {
  const date = new Date(birthDate);
  if (isNaN(date.getTime())) return false;
  
  const minDate = new Date('1930-01-01');
  const maxDate = new Date();
  maxDate.setFullYear(maxDate.getFullYear() - 16); // Must be at least 16 years old
  
  return date >= minDate && date <= maxDate;
}

function validateName(name: string): boolean {
  const trimmed = name?.trim() || '';
  return trimmed.length >= 1 && trimmed.length <= 100;
}

function validateCity(city: string): boolean {
  const trimmed = city?.trim() || '';
  return trimmed.length >= 1 && trimmed.length <= 100;
}

function validateWorkTypes(workTypes: string[]): boolean {
  const validTypes = ['child_care', 'mother_care', 'father_care', 'hospital_companion', 'apartment_cleaning', 'office_cleaning', 'post_construction_cleaning'];
  return Array.isArray(workTypes) && 
         workTypes.length >= 1 && 
         workTypes.every(type => validTypes.includes(type));
}

function validateWorkSchedules(workSchedules: string[]): boolean {
  const validSchedules = ['live_in', 'full_time', 'part_time', 'seasonal', 'daily', 'hourly'];
  return !workSchedules || (Array.isArray(workSchedules) && workSchedules.every(s => validSchedules.includes(s)));
}

function validateQualifications(qualifications: string[]): boolean {
  const validQualifications = ['chess', 'swimming', 'yoga', 'violin', 'guitar', 'piano', 'flute', 'baglama', 'cello', 'saxophone', 'clarinet', 'drums', 'electric_guitar', 'trumpet', 'violoncello'];
  return !qualifications || (Array.isArray(qualifications) && qualifications.every(q => validQualifications.includes(q)));
}

function validateLanguages(languages: any[]): boolean {
  if (!Array.isArray(languages)) return false;
  if (languages.length > 10) return false;
  
  return languages.every(lang => 
    typeof lang === 'object' && 
    typeof lang.language === 'string' && 
    typeof lang.level === 'string' &&
    lang.language.length <= 50 &&
    lang.level.length <= 20
  );
}

function validateGender(gender: string): boolean {
  return gender === 'female' || gender === 'male';
}

function validateSmoking(smoking: string): boolean {
  return smoking === 'smoker' || smoking === 'non_smoker';
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    // Get client IP for rate limiting
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     req.headers.get('cf-connecting-ip') || 
                     'unknown';

    // Check rate limit
    const { allowed, remaining } = checkRateLimit(clientIp);
    if (!allowed) {
      return new Response(
        JSON.stringify({ 
          error: 'Çok fazla başvuru yaptınız. Lütfen 24 saat sonra tekrar deneyin.',
          code: 'RATE_LIMIT_EXCEEDED'
        }),
        { 
          status: 429, 
          headers: { 
            ...corsHeaders, 
            'Content-Type': 'application/json',
            'X-RateLimit-Remaining': '0',
            'Retry-After': '86400'
          } 
        }
      );
    }

    const body = await req.json();

    // Check honeypot field - if filled, it's a bot
    if (body.website && body.website.trim() !== '') {
      // Silently reject bot submissions with success response
      return new Response(
        JSON.stringify({ success: true, message: 'Başvurunuz alındı' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { first_name, last_name, phone, city, birth_date, gender, smoking, work_types, work_schedules, qualifications, photo_url, languages, kvkk_consent } = body;

    // Server-side validation
    const errors: string[] = [];

    if (!validateName(first_name)) {
      errors.push('Geçersiz ad. 1-100 karakter arasında olmalıdır.');
    }
    if (!validateName(last_name)) {
      errors.push('Geçersiz soyad. 1-100 karakter arasında olmalıdır.');
    }
    if (!validatePhone(phone)) {
      errors.push('Geçersiz telefon numarası. 10-11 rakam olmalıdır.');
    }
    if (!validateCity(city)) {
      errors.push('Geçersiz şehir. 1-100 karakter arasında olmalıdır.');
    }
    if (!validateBirthDate(birth_date)) {
      errors.push('Geçersiz doğum tarihi. En az 16 yaşında olmalısınız.');
    }
    if (!validateWorkTypes(work_types)) {
      errors.push('Geçersiz çalışma şekli. En az bir geçerli tür seçilmelidir.');
    }
    if (!validateWorkSchedules(work_schedules)) {
      errors.push('Geçersiz çalışma zamanı seçimi.');
    }
    if (!validateQualifications(qualifications)) {
      errors.push('Geçersiz nitelik seçimi.');
    }
    if (languages && !validateLanguages(languages)) {
      errors.push('Geçersiz dil bilgisi formatı.');
    }
    if (!validateGender(gender)) {
      errors.push('Geçersiz cinsiyet. Kadın veya Erkek seçilmelidir.');
    }
    if (!validateSmoking(smoking)) {
      errors.push('Geçersiz sigara kullanımı durumu.');
    }
    if (kvkk_consent !== true) {
      errors.push('KVKK açık rıza onayı gereklidir.');
    }

    if (errors.length > 0) {
      return new Response(
        JSON.stringify({ error: errors.join(' '), errors }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with service role for insert
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Sanitize and prepare data
    const sanitizedPhone = phone.replace(/\D/g, '');
    
    // Check for duplicate phone number
    const { data: existingPhone, error: phoneCheckError } = await supabase
      .from('applications')
      .select('id')
      .eq('phone', sanitizedPhone)
      .maybeSingle();

    if (phoneCheckError) {
      console.error('Phone check error:', phoneCheckError);
      return new Response(
        JSON.stringify({ error: 'Telefon numarası kontrol edilirken bir hata oluştu.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (existingPhone) {
      return new Response(
        JSON.stringify({ 
          error: 'Bu telefon numarası ile daha önce başvuru yapılmış. Lütfen farklı bir telefon numarası kullanın.',
          code: 'DUPLICATE_PHONE'
        }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    const applicationData = {
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      phone: sanitizedPhone,
      city: city.trim(),
      birth_date,
      gender,
      smoking,
      work_types,
      work_schedules: work_schedules || [],
      qualifications: qualifications || [],
      photo_url: photo_url || null,
      languages: languages || [],
      kvkk_consent: true,
      status: 'pending' as const
    };

    // Insert application
    const { data, error } = await supabase
      .from('applications')
      .insert([applicationData])
      .select('id')
      .single();

    if (error) {
      console.error('Database insert error:', error);
      return new Response(
        JSON.stringify({ error: 'Başvuru kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Başvurunuz başarıyla alındı',
        id: data.id,
        remaining_submissions: remaining
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json',
          'X-RateLimit-Remaining': remaining.toString()
        } 
      }
    );
  } catch (error) {
    console.error('Error in submit-application:', error);
    return new Response(
      JSON.stringify({ error: 'İstek işlenirken bir hata oluştu' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
