import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Upload, User, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import { supabase } from "@/integrations/supabase/client";

type WorkType = "child_care" | "mother_care" | "father_care" | "hospital_companion" | "apartment_cleaning" | "office_cleaning" | "post_construction_cleaning";

const Apply = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    birthDate: "",
    city: "",
    phone: "",
    workTypes: {
      child_care: false,
      mother_care: false,
      father_care: false,
      hospital_companion: false,
      apartment_cleaning: false,
      office_cleaning: false,
      post_construction_cleaning: false,
    },
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleWorkTypeChange = (type: WorkType) => {
    setFormData((prev) => ({
      ...prev,
      workTypes: {
        ...prev.workTypes,
        [type]: !prev.workTypes[type],
      },
    }));
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = (): boolean => {
    // Phone validation (10-11 digits only)
    const phoneDigits = formData.phone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      toast({
        title: "Geçersiz telefon numarası",
        description: "Telefon numarası 10-11 rakam olmalıdır.",
        variant: "destructive",
      });
      return false;
    }

    // Birth date validation (must be at least 16 years old)
    const birthDate = new Date(formData.birthDate);
    const minAge = new Date();
    minAge.setFullYear(minAge.getFullYear() - 16);
    if (birthDate > minAge) {
      toast({
        title: "Yaş sınırı",
        description: "Başvuru yapabilmek için en az 16 yaşında olmalısınız.",
        variant: "destructive",
      });
      return false;
    }

    // Work type validation (at least one must be selected)
    const selectedWorkTypes = Object.values(formData.workTypes).filter(Boolean);
    if (selectedWorkTypes.length === 0) {
      toast({
        title: "Çalışma şekli seçilmedi",
        description: "En az bir çalışma şekli seçmelisiniz.",
        variant: "destructive",
      });
      return false;
    }

    // Name length validation
    if (formData.firstName.trim().length < 1 || formData.firstName.length > 100) {
      toast({
        title: "Geçersiz ad",
        description: "Ad 1-100 karakter arasında olmalıdır.",
        variant: "destructive",
      });
      return false;
    }

    if (formData.lastName.trim().length < 1 || formData.lastName.length > 100) {
      toast({
        title: "Geçersiz soyad",
        description: "Soyad 1-100 karakter arasında olmalıdır.",
        variant: "destructive",
      });
      return false;
    }

    // City validation
    if (formData.city.trim().length < 1 || formData.city.length > 100) {
      toast({
        title: "Geçersiz şehir",
        description: "Şehir 1-100 karakter arasında olmalıdır.",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const validatePhoto = (): boolean => {
    if (photoFile) {
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (photoFile.size > maxSize) {
        toast({
          title: "Dosya çok büyük",
          description: "Fotoğraf 5MB'dan küçük olmalıdır.",
          variant: "destructive",
        });
        return false;
      }

      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!validTypes.includes(photoFile.type)) {
        toast({
          title: "Geçersiz dosya türü",
          description: "Sadece JPG, PNG veya WebP formatı kabul edilir.",
          variant: "destructive",
        });
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form first
    if (!validateForm() || !validatePhoto()) {
      return;
    }
    
    setIsSubmitting(true);

    try {
      let photoUrl: string | null = null;

      // Upload photo if provided
      if (photoFile) {
        const fileExt = photoFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        
        const { error: uploadError, data: uploadData } = await supabase.storage
          .from('profile-photos')
          .upload(fileName, photoFile);

        if (uploadError) {
          console.error('Upload error:', uploadError);
        } else {
          const { data: { publicUrl } } = supabase.storage
            .from('profile-photos')
            .getPublicUrl(fileName);
          photoUrl = publicUrl;
        }
      }

      // Get selected work types as array
      const selectedWorkTypes = (Object.entries(formData.workTypes)
        .filter(([_, selected]) => selected)
        .map(([type]) => type)) as WorkType[];

      // Insert application with sanitized phone (digits only)
      const sanitizedPhone = formData.phone.replace(/\D/g, '');
      const { error } = await supabase
        .from('applications')
        .insert({
          first_name: formData.firstName.trim(),
          last_name: formData.lastName.trim(),
          birth_date: formData.birthDate,
          city: formData.city.trim(),
          phone: sanitizedPhone,
          work_types: selectedWorkTypes,
          photo_url: photoUrl,
          status: 'pending',
        });

      if (error) {
        console.error('Insert error:', error);
        throw error;
      }

      toast({
        title: "Başvurunuz alındı!",
        description: "En kısa sürede sizinle iletişime geçeceğiz.",
      });
      navigate("/");
    } catch (error) {
      console.error('Error submitting application:', error);
      toast({
        title: "Hata",
        description: "Başvuru gönderilirken bir hata oluştu. Lütfen tekrar deneyin.",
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
        <div className="max-w-2xl mx-auto">
          <Card className="border-0 shadow-xl">
            <CardHeader className="text-center pb-2">
              <CardTitle className="text-2xl md:text-3xl font-bold text-foreground">
                İş Başvuru Formu
              </CardTitle>
              <CardDescription className="text-base">
                Bilgilerinizi eksiksiz doldurarak hayalinizdeki işe bir adım daha yaklaşın.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Profile Photo */}
                <div className="flex flex-col items-center gap-4">
                  <Label className="text-sm font-medium text-foreground">
                    Profil Fotoğrafı
                  </Label>
                  <div className="relative">
                    <label className="cursor-pointer">
                      <div className="w-28 h-28 rounded-full bg-muted border-2 border-dashed border-border flex items-center justify-center hover:border-primary transition-colors overflow-hidden">
                        {photoPreview ? (
                          <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-10 h-10 text-muted-foreground" />
                        )}
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                      <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-colors">
                        <Upload className="w-4 h-4" />
                      </div>
                    </label>
                  </div>
                  <p className="text-xs text-muted-foreground">Net bir fotoğraf yükleyiniz</p>
                </div>

                {/* Name Fields */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">Ad</Label>
                    <Input
                      id="firstName"
                      name="firstName"
                      placeholder="Adınız"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Soyad</Label>
                    <Input
                      id="lastName"
                      name="lastName"
                      placeholder="Soyadınız"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                {/* Birth Date */}
                <div className="space-y-2">
                  <Label htmlFor="birthDate">Doğum Tarihi</Label>
                  <Input
                    id="birthDate"
                    name="birthDate"
                    type="date"
                    value={formData.birthDate}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                {/* City */}
                <div className="space-y-2">
                  <Label htmlFor="city">Yaşadığınız İl</Label>
                  <Input
                    id="city"
                    name="city"
                    placeholder="İstanbul"
                    value={formData.city}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                {/* Phone */}
                <div className="space-y-2">
                  <Label htmlFor="phone">Cep Telefonu</Label>
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    placeholder="05XX XXX XX XX"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                {/* Work Types */}
                <div className="space-y-4">
                  <Label>Çalışma Şekli (Birden fazla seçebilirsiniz)</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { id: "child_care" as WorkType, label: "Çocuk Bakımı" },
                      { id: "mother_care" as WorkType, label: "Anne Bakımı" },
                      { id: "father_care" as WorkType, label: "Baba Bakımı" },
                      { id: "hospital_companion" as WorkType, label: "Hastane Refakatçisi" },
                      { id: "apartment_cleaning" as WorkType, label: "Daire Temizliği" },
                      { id: "office_cleaning" as WorkType, label: "Ofis Temizliği" },
                      { id: "post_construction_cleaning" as WorkType, label: "İnşaat Sonrası Temizlik" },
                    ].map((type) => (
                      <label
                        key={type.id}
                        className="flex items-center gap-3 p-3 rounded-xl border border-border bg-background hover:border-primary/50 cursor-pointer transition-colors"
                      >
                        <Checkbox
                          checked={formData.workTypes[type.id]}
                          onCheckedChange={() => handleWorkTypeChange(type.id)}
                        />
                        <span className="text-sm font-medium text-foreground">{type.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Submit Button */}
                <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Gönderiliyor...
                    </>
                  ) : (
                    "Başvuruyu Tamamla"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Apply;
