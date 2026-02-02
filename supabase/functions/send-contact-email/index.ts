import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ContactFormRequest {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  captchaAnswer?: string;
  website?: string; // honeypot field
}

// In-memory rate limiting store (resets on function restart)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

const RATE_LIMIT_MAX = 5; // Max 5 messages per hour per IP
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour in milliseconds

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

// Server-side CAPTCHA validation (3 + 4 = 7)
function validateCaptcha(answer: string | undefined): boolean {
  if (!answer) return false;
  const normalizedAnswer = answer.trim().toLowerCase();
  return normalizedAnswer === "7" || normalizedAnswer === "yedi";
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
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
          success: false,
          error: 'Çok fazla mesaj gönderdiniz. Lütfen 1 saat sonra tekrar deneyin.',
          code: 'RATE_LIMIT_EXCEEDED'
        }),
        { 
          status: 429, 
          headers: { 
            ...corsHeaders, 
            'Content-Type': 'application/json',
            'X-RateLimit-Remaining': '0',
            'Retry-After': '3600'
          } 
        }
      );
    }

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      throw new Error("RESEND_API_KEY is not configured");
    }

    const { name, email, phone, subject, message, captchaAnswer, website }: ContactFormRequest = await req.json();

    // Honeypot check - if filled, it's likely a bot
    if (website && website.trim() !== '') {
      console.log("Honeypot triggered, rejecting submission");
      // Return success to not reveal the honeypot to bots
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      });
    }

    // Server-side CAPTCHA validation
    if (!validateCaptcha(captchaAnswer)) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'İletişim formunu göndermek için işlemin sonucunu doğru giriniz!' 
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Validate required fields
    if (!name || !message) {
      throw new Error("İsim ve mesaj alanları zorunludur");
    }

    // Sanitize inputs - basic length limits
    const sanitizedName = name.trim().substring(0, 100);
    const sanitizedEmail = email ? email.trim().substring(0, 255) : '';
    const sanitizedPhone = phone ? phone.trim().substring(0, 20) : '';
    const sanitizedSubject = subject ? subject.trim().substring(0, 200) : '';
    const sanitizedMessage = message.trim().substring(0, 5000);

    const emailSubject = sanitizedSubject ? `İletişim Formu: ${sanitizedSubject}` : "İletişim Formu - Yeni Mesaj";

    // Escape HTML entities to prevent XSS in email
    const escapeHtml = (str: string): string => {
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    };

    const emailHtml = `
      <h2>Yeni İletişim Formu Mesajı</h2>
      <table style="border-collapse: collapse; width: 100%; max-width: 600px;">
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold; width: 150px;">Ad Soyad:</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${escapeHtml(sanitizedName)}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">E-posta:</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${escapeHtml(sanitizedEmail) || "Belirtilmedi"}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Telefon:</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${escapeHtml(sanitizedPhone) || "Belirtilmedi"}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Konu:</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${escapeHtml(sanitizedSubject) || "Belirtilmedi"}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold; vertical-align: top;">Mesaj:</td>
          <td style="padding: 10px; border: 1px solid #ddd; white-space: pre-wrap;">${escapeHtml(sanitizedMessage)}</td>
        </tr>
      </table>
      <p style="margin-top: 20px; color: #666; font-size: 12px;">Bu mesaj vefahizmetleri.com iletişim formundan gönderilmiştir.</p>
    `;

    // Send email using Resend API directly
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Vefa Hizmetleri <noreply@vefahizmetleri.com>",
        to: ["bilgi@vefahizmetleri.com"],
        subject: emailSubject,
        html: emailHtml,
      }),
    });

    const responseData = await response.json();

    if (!response.ok) {
      console.error("Resend API error:", responseData);
      throw new Error(responseData.message || "E-posta gönderilemedi");
    }

    console.log("Contact email sent successfully:", responseData);

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
        'X-RateLimit-Remaining': remaining.toString()
      },
    });
  } catch (error: unknown) {
    console.error("Error in send-contact-email function:", error);
    const errorMessage = error instanceof Error ? error.message : "Bilinmeyen hata";
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
