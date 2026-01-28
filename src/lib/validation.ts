import { z } from "zod";

// Contact form validation schema
export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "Ad Soyad zorunludur" })
    .max(100, { message: "Ad Soyad en fazla 100 karakter olabilir" })
    .regex(/^[a-zA-ZğüşöçıİĞÜŞÖÇ\s]+$/, { message: "Ad Soyad sadece harf içerebilir" }),
  email: z
    .string()
    .trim()
    .email({ message: "Geçerli bir e-posta adresi giriniz" })
    .max(255, { message: "E-posta en fazla 255 karakter olabilir" })
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9\s\-\+\(\)]*$/, { message: "Geçerli bir telefon numarası giriniz" })
    .max(20, { message: "Telefon numarası en fazla 20 karakter olabilir" })
    .optional()
    .or(z.literal("")),
  subject: z
    .string()
    .trim()
    .max(200, { message: "Konu en fazla 200 karakter olabilir" })
    .optional()
    .or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(1, { message: "Mesaj zorunludur" })
    .max(2000, { message: "Mesaj en fazla 2000 karakter olabilir" }),
});

export type ContactFormData = z.infer<typeof contactFormSchema>;

// Application form validation schema
export const applicationFormSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, { message: "Ad zorunludur" })
    .max(50, { message: "Ad en fazla 50 karakter olabilir" })
    .regex(/^[a-zA-ZğüşöçıİĞÜŞÖÇ\s]+$/, { message: "Ad sadece harf içerebilir" }),
  last_name: z
    .string()
    .trim()
    .min(1, { message: "Soyad zorunludur" })
    .max(50, { message: "Soyad en fazla 50 karakter olabilir" })
    .regex(/^[a-zA-ZğüşöçıİĞÜŞÖÇ\s]+$/, { message: "Soyad sadece harf içerebilir" }),
  phone: z
    .string()
    .trim()
    .min(10, { message: "Telefon numarası en az 10 karakter olmalıdır" })
    .max(20, { message: "Telefon numarası en fazla 20 karakter olabilir" })
    .regex(/^[0-9\s\-\+\(\)]+$/, { message: "Geçerli bir telefon numarası giriniz" }),
  city: z
    .string()
    .trim()
    .min(1, { message: "Şehir zorunludur" })
    .max(50, { message: "Şehir en fazla 50 karakter olabilir" }),
  birth_date: z
    .string()
    .min(1, { message: "Doğum tarihi zorunludur" }),
  work_types: z
    .array(z.enum(["child_care", "mother_care", "father_care"]))
    .min(1, { message: "En az bir hizmet türü seçmelisiniz" }),
});

export type ApplicationFormData = z.infer<typeof applicationFormSchema>;
