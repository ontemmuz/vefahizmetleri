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
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      throw new Error("RESEND_API_KEY is not configured");
    }

    const { name, email, phone, subject, message }: ContactFormRequest = await req.json();

    // Validate required fields
    if (!name || !message) {
      throw new Error("İsim ve mesaj alanları zorunludur");
    }

    const emailSubject = subject ? `İletişim Formu: ${subject}` : "İletişim Formu - Yeni Mesaj";

    const emailHtml = `
      <h2>Yeni İletişim Formu Mesajı</h2>
      <table style="border-collapse: collapse; width: 100%; max-width: 600px;">
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold; width: 150px;">Ad Soyad:</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${name}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">E-posta:</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${email || "Belirtilmedi"}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Telefon:</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${phone || "Belirtilmedi"}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold;">Konu:</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${subject || "Belirtilmedi"}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold; vertical-align: top;">Mesaj:</td>
          <td style="padding: 10px; border: 1px solid #ddd; white-space: pre-wrap;">${message}</td>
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
