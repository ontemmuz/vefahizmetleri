import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Send, Loader2, Phone, Mail, MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// Captcha sayı-kelime çevirisi
const numberWords: Record<number, string> = {
  0: "Sıfır",
  1: "Bir",
  2: "İki",
  3: "Üç",
  4: "Dört",
  5: "Beş",
  6: "Altı",
  7: "Yedi",
  8: "Sekiz",
  9: "Dokuz",
};

const contactFormSchema = z.object({
  name: z.string().min(1, "İsim gereklidir").max(100, "İsim çok uzun"),
  email: z
    .string()
    .email("Geçerli bir e-posta adresi giriniz")
    .max(255)
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .max(20, "Telefon numarası çok uzun")
    .optional()
    .or(z.literal("")),
  subject: z
    .string()
    .max(200, "Konu çok uzun")
    .optional()
    .or(z.literal("")),
  message: z
    .string()
    .min(1, "Mesaj gereklidir")
    .max(2000, "Mesaj çok uzun (maks. 2000 karakter)"),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

const Contact = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const [captchaInput, setCaptchaInput] = useState("");

  // Rastgele captcha oluştur
  const captcha = useMemo(() => {
    const a = Math.floor(Math.random() * 10);
    const b = Math.floor(Math.random() * 10);
    return { a, b, answer: a + b, text: `${numberWords[a]} + ${b} = ?` };
  }, []);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      subject: "",
      message: "",
    },
  });

  const onSubmit = async (values: ContactFormValues) => {
    // Captcha kontrolü
    if (parseInt(captchaInput) !== captcha.answer) {
      toast({
        title: "Hata",
        description: "Güvenlik sorusunu doğru cevaplayınız.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("contact_messages").insert({
        name: values.name,
        email: values.email || null,
        phone: values.phone || null,
        subject: values.subject || null,
        message: values.message,
      });

      if (error) throw error;

      toast({
        title: "Mesajınız gönderildi",
        description: "En kısa sürede size dönüş yapacağız.",
      });

      form.reset();
      setCaptchaInput("");
    } catch (error: any) {
      console.error("Mesaj gönderme hatası:", error);
      toast({
        title: "Hata",
        description: "Mesajınız gönderilemedi. Lütfen tekrar deneyiniz.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 pt-28 pb-16">
        {/* Başlık */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold italic text-foreground mb-3">
            İletişim
          </h1>
          <p className="text-muted-foreground">
            Sorularınız veya önerileriniz için bizimle iletişime geçebilirsiniz.
          </p>
        </div>

        {/* DÜZENLENEN KISIM: Grid yapısı max-w-6xl ve lg:grid-cols-3 olarak güncellendi */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          
          {/* Sol Panel - İletişim Bilgileri (lg:col-span-1 eklendi) */}
          <div className="space-y-6 lg:col-span-1">
            <div className="flex items-start gap-4 p-5 rounded-xl border border-border bg-card">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Phone className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Telefon</h3>
                <p className="text-foreground">0 533 543 32 11</p>
                <p className="text-sm text-muted-foreground">
                  Pazartesi - Cuma, 09:00 - 18:00
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-5 rounded-xl border border-border bg-card">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Mail className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">E-posta</h3>
                <p className="text-foreground">bilgi@vefahizmetleri.com</p>
                <p className="text-sm text-muted-foreground">7/24 destek</p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-5 rounded-xl border border-border bg-card">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Adres</h3>
                <p className="text-foreground">
                  604/1 Sokak. No:21 41650 Gölcük / Kocaeli
                </p>
                <p className="text-sm text-muted-foreground">Merkez ofisimiz</p>
              </div>
            </div>
          </div>

          {/* Sağ Panel - İletişim Formu (lg:col-span-2 eklendi) */}
          <div className="rounded-xl border border-border bg-card p-6 lg:p-8 lg:col-span-2">
            <h2 className="text-2xl font-bold text-foreground mb-2">
              Bize Ulaşın
            </h2>
            <p className="text-muted-foreground mb-6">
              Formu doldurun, en kısa sürede size dönüş yapalım.
            </p>

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-5"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Adınız Soyadınız{" "}
                          <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="Adınız Soyadınız" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>E-posta</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="ornek@email.com"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefon Numarası</FormLabel>
                        <FormControl>
                          <Input
                            type="tel"
                            placeholder="05XX XXX XX XX"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="subject"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Konu</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Mesajınızın konusu"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Mesajınız{" "}
                        <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Mesajınızı buraya yazın..."
                          className="min-h-[120px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Captcha */}
                <div className="space-y-2">
                  <FormLabel>
                    {captcha.text}{" "}
                    <span className="text-destructive">*</span>
                  </FormLabel>
                  <Input
                    type="text"
                    placeholder="Cevabınızı yazın"
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value)}
                  />
                </div>

                <Button
                  type="submit"
                  className="gap-2"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Gönderiliyor...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Mesaj Gönder
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Contact;