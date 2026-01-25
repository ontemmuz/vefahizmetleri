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

type WorkType = "child_care" | "mother_care" | "father_care";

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

      // Insert application
      const { error } = await supabase
        .from('applications')
        .insert({
          first_name: formData.firstName,
          last_name: formData.lastName,
          birth_date: formData.birthDate,
          city: formData.city,
          phone: formData.phone,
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
                  <div className="grid gap-3">
                    {[
                      { id: "child_care" as WorkType, label: "Çocuk Bakımı" },
                      { id: "mother_care" as WorkType, label: "Anne Bakımı" },
                      { id: "father_care" as WorkType, label: "Baba Bakımı" },
                    ].map((type) => (
                      <label
                        key={type.id}
                        className="flex items-center gap-3 p-4 rounded-xl border border-border bg-background hover:border-primary/50 cursor-pointer transition-colors"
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
