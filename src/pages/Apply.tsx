import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Upload, User, Loader2, Plus, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";

type WorkType = "child_care" | "mother_care" | "father_care" | "hospital_companion" | "apartment_cleaning" | "office_cleaning" | "post_construction_cleaning";
type Gender = "female" | "male";
type SmokingStatus = "smoker" | "non_smoker";
type Qualification = "chess" | "swimming" | "yoga" | "violin" | "guitar" | "piano" | "flute" | "baglama" | "cello" | "saxophone" | "clarinet" | "drums" | "electric_guitar" | "trumpet" | "violoncello";
type WorkSchedule = "live_in" | "full_time" | "part_time" | "seasonal" | "daily" | "hourly";

interface LanguageEntry {
  language: string;
  level: string;
}

const LANGUAGES = [
  "Türkçe", "İngilizce", "Almanca", "Fransızca", "İspanyolca", "İtalyanca", "Portekizce",
  "Rusça", "Arapça", "Çince (Mandarin)", "Japonca", "Korece", "Felemenkçe (Hollandaca)",
  "İsveççe", "Norveççe", "Danca", "Fince", "Lehçe (Polonya Dili)", "Çekçe", "Slovakça",
  "Macarca", "Rumence", "Bulgarca", "Yunanca", "Sırpça", "Hırvatça", "Boşnakça",
  "Arnavutça", "Ukraynaca", "Belarusça", "Estonca", "Letonca", "Litvanca", "Hintçe",
  "Urduca", "Bengalce", "Pencapça", "Tamilce", "Telugu", "Marathi", "Endonezce",
  "Malayca", "Tayca", "Vietnamca", "Filipince (Tagalog)", "Moğolca", "Nepalce"
];

const LANGUAGE_LEVELS = ["Az", "Orta", "İyi", "Çok İyi"];

const Apply = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [languages, setLanguages] = useState<LanguageEntry[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("");
  const [selectedLevel, setSelectedLevel] = useState<string>("");
  const [selectedWorkType, setSelectedWorkType] = useState<WorkType | "">("");
  const [selectedWorkTypes, setSelectedWorkTypes] = useState<WorkType[]>([]);
  const [selectedWorkSchedule, setSelectedWorkSchedule] = useState<WorkSchedule | "">("");
  const [selectedWorkSchedules, setSelectedWorkSchedules] = useState<WorkSchedule[]>([]);
  const [selectedQualification, setSelectedQualification] = useState<Qualification | "">("");
  const [selectedQualifications, setSelectedQualifications] = useState<Qualification[]>([]);
  // Honeypot field for bot detection
  const [honeypot, setHoneypot] = useState("");
  // Math CAPTCHA for additional security
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  // KVKK consent
  const [kvkkConsent, setKvkkConsent] = useState(false);
  const [gender, setGender] = useState<Gender | "">("");
  const [smoking, setSmoking] = useState<SmokingStatus | "">("");
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    birthDate: "",
    city: "",
    phone: "",
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddWorkType = () => {
    if (!selectedWorkType) return;
    if (selectedWorkTypes.includes(selectedWorkType)) {
      toast({
        title: "Zaten ekli",
        description: "Bu çalışma şekli zaten listenizde mevcut.",
        variant: "destructive",
      });
      return;
    }
    setSelectedWorkTypes([...selectedWorkTypes, selectedWorkType]);
    setSelectedWorkType("");
  };

  const handleRemoveWorkType = (type: WorkType) => {
    setSelectedWorkTypes(selectedWorkTypes.filter(t => t !== type));
  };

  const handleAddWorkSchedule = () => {
    if (!selectedWorkSchedule) return;
    if (selectedWorkSchedules.includes(selectedWorkSchedule)) {
      toast({
        title: "Zaten ekli",
        description: "Bu çalışma zamanı zaten listenizde mevcut.",
        variant: "destructive",
      });
      return;
    }
    setSelectedWorkSchedules([...selectedWorkSchedules, selectedWorkSchedule]);
    setSelectedWorkSchedule("");
  };

  const handleRemoveWorkSchedule = (schedule: WorkSchedule) => {
    setSelectedWorkSchedules(selectedWorkSchedules.filter(s => s !== schedule));
  };

  const handleAddQualification = () => {
    if (!selectedQualification) return;
    if (selectedQualifications.includes(selectedQualification)) {
      toast({
        title: "Zaten ekli",
        description: "Bu nitelik zaten listenizde mevcut.",
        variant: "destructive",
      });
      return;
    }
    setSelectedQualifications([...selectedQualifications, selectedQualification]);
    setSelectedQualification("");
  };

  const handleRemoveQualification = (qual: Qualification) => {
    setSelectedQualifications(selectedQualifications.filter(q => q !== qual));
  };

  const handleAddLanguage = () => {
    if (!selectedLanguage || !selectedLevel) {
      toast({
        title: "Eksik bilgi",
        description: "Lütfen dil ve seviye seçiniz.",
        variant: "destructive",
      });
      return;
    }

    if (languages.length >= 10) {
      toast({
        title: "Maksimum dil sayısı",
        description: "En fazla 10 dil ekleyebilirsiniz.",
        variant: "destructive",
      });
      return;
    }

    if (languages.some(l => l.language === selectedLanguage)) {
      toast({
        title: "Dil zaten ekli",
        description: "Bu dil zaten listenizde mevcut.",
        variant: "destructive",
      });
      return;
    }

    setLanguages([...languages, { language: selectedLanguage, level: selectedLevel }]);
    setSelectedLanguage("");
    setSelectedLevel("");
  };

  const handleRemoveLanguage = (index: number) => {
    setLanguages(languages.filter((_, i) => i !== index));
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

  const validateCaptcha = (answer: string): boolean => {
    const normalizedAnswer = answer.trim().toLowerCase();
    return normalizedAnswer === "7" || normalizedAnswer === "yedi";
  };

  const validateForm = (): boolean => {
    // CAPTCHA validation
    if (!validateCaptcha(captchaAnswer)) {
      toast({
        title: "Güvenlik sorusu hatalı",
        description: "Başvuru formunu göndermek için işlemin sonucunu doğru giriniz!",
        variant: "destructive",
      });
      return false;
    }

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

    // Gender validation
    if (!gender) {
      toast({
        title: "Cinsiyet seçilmedi",
        description: "Lütfen cinsiyetinizi seçiniz.",
        variant: "destructive",
      });
      return false;
    }

    // Smoking validation
    if (!smoking) {
      toast({
        title: "Sigara kullanımı seçilmedi",
        description: "Lütfen sigara kullanımı durumunuzu seçiniz.",
        variant: "destructive",
      });
      return false;
    }

    // KVKK consent validation
    if (!kvkkConsent) {
      toast({
        title: "KVKK onayı gerekli",
        description: "Başvuru yapabilmek için KVKK açık rıza metnini onaylamanız gerekmektedir.",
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
      let photoFileName: string | null = null;

      // Upload photo via secure edge function (rate-limited and validated)
      if (photoFile) {
        const formDataFile = new FormData();
        formDataFile.append('file', photoFile);

        const { data: uploadData, error: uploadError } = await supabase.functions.invoke('upload-photo', {
          body: formDataFile,
        });

        if (uploadError) {
          if (import.meta.env.DEV) console.error('Upload error:', uploadError);
          toast({
            title: "Fotoğraf yükleme hatası",
            description: "Fotoğraf yüklenirken bir hata oluştu. Lütfen tekrar deneyin.",
            variant: "destructive",
          });
          setIsSubmitting(false);
          return;
        }

        if (uploadData?.error) {
          // Handle rate limit error
          if (uploadData.code === 'RATE_LIMIT_EXCEEDED') {
            toast({
              title: "Çok fazla yükleme",
              description: uploadData.error,
              variant: "destructive",
            });
            setIsSubmitting(false);
            return;
          }
          throw new Error(uploadData.error);
        }

        // Store only the filename, not the full URL
        photoFileName = uploadData.fileName;
      }

      // Work types and qualifications are already arrays from state

      // Submit application via secure edge function with rate limiting
      const { data, error } = await supabase.functions.invoke('submit-application', {
        body: {
          first_name: formData.firstName.trim(),
          last_name: formData.lastName.trim(),
          birth_date: formData.birthDate,
          city: formData.city.trim(),
          phone: formData.phone,
          gender: gender,
          smoking: smoking,
          work_types: selectedWorkTypes,
          work_schedules: selectedWorkSchedules,
          qualifications: selectedQualifications,
          photo_url: photoFileName,
          languages: languages,
          kvkk_consent: kvkkConsent,
          website: honeypot, // Honeypot field for bot detection
        }
      });

      if (error) {
        if (import.meta.env.DEV) console.error('Submit error:', error);
        throw error;
      }

      if (data?.error) {
        // Handle rate limit error
        if (data.code === 'RATE_LIMIT_EXCEEDED') {
          toast({
            title: "Çok fazla başvuru",
            description: data.error,
            variant: "destructive",
          });
          return;
        }
        // Handle duplicate phone error
        if (data.code === 'DUPLICATE_PHONE') {
          toast({
            title: "Telefon numarası kullanımda",
            description: data.error,
            variant: "destructive",
          });
          return;
        }
        throw new Error(data.error);
      }

      toast({
        title: "Başvurunuz alındı!",
        description: "En kısa sürede sizinle iletişime geçeceğiz.",
      });
      navigate("/");
    } catch (error) {
      if (import.meta.env.DEV) console.error('Error submitting application:', error);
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
                {/* Honeypot field for bot detection - hidden from users */}
                <input
                  type="text"
                  name="website"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  style={{ display: 'none' }}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                />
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

                {/* Birth Date & Gender */}
                <div className="grid md:grid-cols-2 gap-4">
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
                  <div className="space-y-2">
                    <Label>Cinsiyet</Label>
                    <div className="flex gap-4 h-10 items-center">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="gender"
                          value="female"
                          checked={gender === "female"}
                          onChange={(e) => setGender(e.target.value as Gender)}
                          className="w-4 h-4 text-primary"
                        />
                        <span className="text-sm font-medium">Kadın</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="gender"
                          value="male"
                          checked={gender === "male"}
                          onChange={(e) => setGender(e.target.value as Gender)}
                          className="w-4 h-4 text-primary"
                        />
                        <span className="text-sm font-medium">Erkek</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* City & Phone */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">Yaşadığınız İl</Label>
                    <Select
                      value={formData.city}
                      onValueChange={(value) => setFormData((prev) => ({ ...prev, city: value }))}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="İl seçiniz" />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {/* Öncelikli iller */}
                        <SelectItem value="Kocaeli">Kocaeli</SelectItem>
                        <SelectItem value="İstanbul">İstanbul</SelectItem>
                        <SelectItem value="İzmir">İzmir</SelectItem>
                        <SelectItem value="Ankara">Ankara</SelectItem>
                        {/* Diğer iller alfabetik */}
                        <SelectItem value="Adana">Adana</SelectItem>
                        <SelectItem value="Adıyaman">Adıyaman</SelectItem>
                        <SelectItem value="Afyonkarahisar">Afyonkarahisar</SelectItem>
                        <SelectItem value="Ağrı">Ağrı</SelectItem>
                        <SelectItem value="Aksaray">Aksaray</SelectItem>
                        <SelectItem value="Amasya">Amasya</SelectItem>
                        <SelectItem value="Antalya">Antalya</SelectItem>
                        <SelectItem value="Ardahan">Ardahan</SelectItem>
                        <SelectItem value="Artvin">Artvin</SelectItem>
                        <SelectItem value="Aydın">Aydın</SelectItem>
                        <SelectItem value="Balıkesir">Balıkesir</SelectItem>
                        <SelectItem value="Bartın">Bartın</SelectItem>
                        <SelectItem value="Batman">Batman</SelectItem>
                        <SelectItem value="Bayburt">Bayburt</SelectItem>
                        <SelectItem value="Bilecik">Bilecik</SelectItem>
                        <SelectItem value="Bingöl">Bingöl</SelectItem>
                        <SelectItem value="Bitlis">Bitlis</SelectItem>
                        <SelectItem value="Bolu">Bolu</SelectItem>
                        <SelectItem value="Burdur">Burdur</SelectItem>
                        <SelectItem value="Bursa">Bursa</SelectItem>
                        <SelectItem value="Çanakkale">Çanakkale</SelectItem>
                        <SelectItem value="Çankırı">Çankırı</SelectItem>
                        <SelectItem value="Çorum">Çorum</SelectItem>
                        <SelectItem value="Denizli">Denizli</SelectItem>
                        <SelectItem value="Diyarbakır">Diyarbakır</SelectItem>
                        <SelectItem value="Düzce">Düzce</SelectItem>
                        <SelectItem value="Edirne">Edirne</SelectItem>
                        <SelectItem value="Elazığ">Elazığ</SelectItem>
                        <SelectItem value="Erzincan">Erzincan</SelectItem>
                        <SelectItem value="Erzurum">Erzurum</SelectItem>
                        <SelectItem value="Eskişehir">Eskişehir</SelectItem>
                        <SelectItem value="Gaziantep">Gaziantep</SelectItem>
                        <SelectItem value="Giresun">Giresun</SelectItem>
                        <SelectItem value="Gümüşhane">Gümüşhane</SelectItem>
                        <SelectItem value="Hakkari">Hakkari</SelectItem>
                        <SelectItem value="Hatay">Hatay</SelectItem>
                        <SelectItem value="Iğdır">Iğdır</SelectItem>
                        <SelectItem value="Isparta">Isparta</SelectItem>
                        <SelectItem value="Kahramanmaraş">Kahramanmaraş</SelectItem>
                        <SelectItem value="Karabük">Karabük</SelectItem>
                        <SelectItem value="Karaman">Karaman</SelectItem>
                        <SelectItem value="Kars">Kars</SelectItem>
                        <SelectItem value="Kastamonu">Kastamonu</SelectItem>
                        <SelectItem value="Kayseri">Kayseri</SelectItem>
                        <SelectItem value="Kilis">Kilis</SelectItem>
                        <SelectItem value="Kırıkkale">Kırıkkale</SelectItem>
                        <SelectItem value="Kırklareli">Kırklareli</SelectItem>
                        <SelectItem value="Kırşehir">Kırşehir</SelectItem>
                        <SelectItem value="Konya">Konya</SelectItem>
                        <SelectItem value="Kütahya">Kütahya</SelectItem>
                        <SelectItem value="Malatya">Malatya</SelectItem>
                        <SelectItem value="Manisa">Manisa</SelectItem>
                        <SelectItem value="Mardin">Mardin</SelectItem>
                        <SelectItem value="Mersin">Mersin</SelectItem>
                        <SelectItem value="Muğla">Muğla</SelectItem>
                        <SelectItem value="Muş">Muş</SelectItem>
                        <SelectItem value="Nevşehir">Nevşehir</SelectItem>
                        <SelectItem value="Niğde">Niğde</SelectItem>
                        <SelectItem value="Ordu">Ordu</SelectItem>
                        <SelectItem value="Osmaniye">Osmaniye</SelectItem>
                        <SelectItem value="Rize">Rize</SelectItem>
                        <SelectItem value="Sakarya">Sakarya</SelectItem>
                        <SelectItem value="Samsun">Samsun</SelectItem>
                        <SelectItem value="Şanlıurfa">Şanlıurfa</SelectItem>
                        <SelectItem value="Siirt">Siirt</SelectItem>
                        <SelectItem value="Sinop">Sinop</SelectItem>
                        <SelectItem value="Şırnak">Şırnak</SelectItem>
                        <SelectItem value="Sivas">Sivas</SelectItem>
                        <SelectItem value="Tekirdağ">Tekirdağ</SelectItem>
                        <SelectItem value="Tokat">Tokat</SelectItem>
                        <SelectItem value="Trabzon">Trabzon</SelectItem>
                        <SelectItem value="Tunceli">Tunceli</SelectItem>
                        <SelectItem value="Uşak">Uşak</SelectItem>
                        <SelectItem value="Van">Van</SelectItem>
                        <SelectItem value="Yalova">Yalova</SelectItem>
                        <SelectItem value="Yozgat">Yozgat</SelectItem>
                        <SelectItem value="Zonguldak">Zonguldak</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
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
                </div>

                {/* Work Types */}
                <div className="space-y-4">
                  <Label>Çalışma Şekli (Birden fazla seçebilirsiniz)</Label>
                  
                  {/* Add Work Type Form */}
                  <div className="flex flex-col md:flex-row gap-3">
                    <Select value={selectedWorkType} onValueChange={(v) => setSelectedWorkType(v as WorkType)}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Çalışma şekli seçiniz" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover">
                        {[
                          { id: "child_care" as WorkType, label: "Çocuk Bakımı" },
                          { id: "mother_care" as WorkType, label: "Anne Bakımı" },
                          { id: "father_care" as WorkType, label: "Baba Bakımı" },
                          { id: "hospital_companion" as WorkType, label: "Hastane Refakatçisi" },
                          { id: "apartment_cleaning" as WorkType, label: "Daire Temizliği" },
                          { id: "office_cleaning" as WorkType, label: "Ofis Temizliği" },
                          { id: "post_construction_cleaning" as WorkType, label: "İnşaat Sonrası Temizlik" },
                        ].filter(type => !selectedWorkTypes.includes(type.id)).map((type) => (
                          <SelectItem key={type.id} value={type.id}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={handleAddWorkType}
                      disabled={!selectedWorkType}
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Ekle
                    </Button>
                  </div>

                  {/* Added Work Types List */}
                  {selectedWorkTypes.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selectedWorkTypes.map((type) => {
                        const workTypeLabels: Record<WorkType, string> = {
                          child_care: "Çocuk Bakımı",
                          mother_care: "Anne Bakımı",
                          father_care: "Baba Bakımı",
                          hospital_companion: "Hastane Refakatçisi",
                          apartment_cleaning: "Daire Temizliği",
                          office_cleaning: "Ofis Temizliği",
                          post_construction_cleaning: "İnşaat Sonrası Temizlik",
                        };
                        return (
                          <div
                            key={type}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm"
                          >
                            <span>{workTypeLabels[type]}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveWorkType(type)}
                              className="hover:text-destructive transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Work Schedules */}
                <div className="space-y-4">
                  <Label>Çalışma Zamanı (Birden fazla seçebilirsiniz)</Label>
                  
                  {/* Add Work Schedule Form */}
                  <div className="flex flex-col md:flex-row gap-3">
                    <Select value={selectedWorkSchedule} onValueChange={(v) => setSelectedWorkSchedule(v as WorkSchedule)}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Çalışma zamanı seçiniz" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover">
                        {[
                          { id: "live_in" as WorkSchedule, label: "Yatılı" },
                          { id: "full_time" as WorkSchedule, label: "Tam Zamanlı / Gündüzlü" },
                          { id: "part_time" as WorkSchedule, label: "Yarı Zamanlı / Part Time" },
                          { id: "seasonal" as WorkSchedule, label: "Dönemsel / Geçici" },
                          { id: "daily" as WorkSchedule, label: "Günlük" },
                          { id: "hourly" as WorkSchedule, label: "Saatlik" },
                        ].filter(schedule => !selectedWorkSchedules.includes(schedule.id)).map((schedule) => (
                          <SelectItem key={schedule.id} value={schedule.id}>
                            {schedule.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={handleAddWorkSchedule}
                      disabled={!selectedWorkSchedule}
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Ekle
                    </Button>
                  </div>

                  {/* Added Work Schedules List */}
                  {selectedWorkSchedules.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selectedWorkSchedules.map((schedule) => {
                        const workScheduleLabels: Record<WorkSchedule, string> = {
                          live_in: "Yatılı",
                          full_time: "Tam Zamanlı / Gündüzlü",
                          part_time: "Yarı Zamanlı / Part Time",
                          seasonal: "Dönemsel / Geçici",
                          daily: "Günlük",
                          hourly: "Saatlik",
                        };
                        return (
                          <div
                            key={schedule}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm"
                          >
                            <span>{workScheduleLabels[schedule]}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveWorkSchedule(schedule)}
                              className="hover:text-destructive transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Qualifications */}
                <div className="space-y-4">
                  <Label>Nitelikleriniz (Birden fazla seçebilirsiniz)</Label>
                  
                  {/* Add Qualification Form */}
                  <div className="flex flex-col md:flex-row gap-3">
                    <Select value={selectedQualification} onValueChange={(v) => setSelectedQualification(v as Qualification)}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Nitelik seçiniz" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover">
                        {[
                          { id: "chess" as Qualification, label: "Satranç" },
                          { id: "swimming" as Qualification, label: "Yüzme" },
                          { id: "yoga" as Qualification, label: "Yoga" },
                          { id: "violin" as Qualification, label: "Keman" },
                          { id: "guitar" as Qualification, label: "Gitar" },
                          { id: "piano" as Qualification, label: "Piyano" },
                          { id: "flute" as Qualification, label: "Flüt" },
                          { id: "baglama" as Qualification, label: "Bağlama" },
                          { id: "cello" as Qualification, label: "Çello" },
                          { id: "saxophone" as Qualification, label: "Saksafon" },
                          { id: "clarinet" as Qualification, label: "Klarnet" },
                          { id: "drums" as Qualification, label: "Davul" },
                          { id: "electric_guitar" as Qualification, label: "Elektro Gitar" },
                          { id: "trumpet" as Qualification, label: "Trompet" },
                          { id: "violoncello" as Qualification, label: "Viyolensel" },
                        ].filter(qual => !selectedQualifications.includes(qual.id)).map((qual) => (
                          <SelectItem key={qual.id} value={qual.id}>
                            {qual.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={handleAddQualification}
                      disabled={!selectedQualification}
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Ekle
                    </Button>
                  </div>

                  {/* Added Qualifications List */}
                  {selectedQualifications.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selectedQualifications.map((qual) => {
                        const qualLabels: Record<Qualification, string> = {
                          chess: "Satranç",
                          swimming: "Yüzme",
                          yoga: "Yoga",
                          violin: "Keman",
                          guitar: "Gitar",
                          piano: "Piyano",
                          flute: "Flüt",
                          baglama: "Bağlama",
                          cello: "Çello",
                          saxophone: "Saksafon",
                          clarinet: "Klarnet",
                          drums: "Davul",
                          electric_guitar: "Elektro Gitar",
                          trumpet: "Trompet",
                          violoncello: "Viyolensel",
                        };
                        return (
                          <div
                            key={qual}
                            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm"
                          >
                            <span>{qualLabels[qual]}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveQualification(qual)}
                              className="hover:text-destructive transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Smoking Status */}
                <div className="space-y-2">
                  <Label>Sigara Kullanımı</Label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="smoking"
                        value="non_smoker"
                        checked={smoking === "non_smoker"}
                        onChange={(e) => setSmoking(e.target.value as SmokingStatus)}
                        className="w-4 h-4 text-primary"
                      />
                      <span className="text-sm font-medium">Sigara İçmiyorum</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="smoking"
                        value="smoker"
                        checked={smoking === "smoker"}
                        onChange={(e) => setSmoking(e.target.value as SmokingStatus)}
                        className="w-4 h-4 text-primary"
                      />
                      <span className="text-sm font-medium">Sigara İçiyorum</span>
                    </label>
                  </div>
                </div>

                {/* Language Skills */}
                <div className="space-y-4">
                  <Label>Yabancı Dil Bilgisi (En fazla 10)</Label>
                  
                  {/* Add Language Form */}
                  <div className="flex flex-col md:flex-row gap-3">
                    <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Dil seçiniz" />
                      </SelectTrigger>
                      <SelectContent className="max-h-64 bg-popover">
                        {LANGUAGES.filter(l => !languages.some(lang => lang.language === l)).map((lang) => (
                          <SelectItem key={lang} value={lang}>
                            {lang}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={selectedLevel} onValueChange={setSelectedLevel}>
                      <SelectTrigger className="w-full md:w-32">
                        <SelectValue placeholder="Seviye" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover">
                        {LANGUAGE_LEVELS.map((level) => (
                          <SelectItem key={level} value={level}>
                            {level}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={handleAddLanguage}
                      disabled={!selectedLanguage || !selectedLevel}
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Ekle
                    </Button>
                  </div>

                  {/* Added Languages List */}
                  {languages.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {languages.map((lang, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm"
                        >
                          <span>{lang.language} - {lang.level}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveLanguage(index)}
                            className="hover:text-destructive transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Math CAPTCHA */}
                <div className="space-y-2">
                  <Label htmlFor="captcha">
                    Üç + 4 = ? <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="captcha"
                    placeholder="Cevabınızı yazın"
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value)}
                    required
                  />
                </div>

                {/* KVKK Consent */}
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="kvkk"
                    checked={kvkkConsent}
                    onCheckedChange={(checked) => setKvkkConsent(checked === true)}
                  />
                  <label htmlFor="kvkk" className="text-sm leading-relaxed cursor-pointer">
                    Kişisel verilerimin 6698 sayılı{" "}
                    <a
                      href="/documents/kvkk-acik-riza-metni.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline hover:text-primary/80 font-medium"
                    >
                      KVKK
                    </a>{" "}
                    kapsamında işlenmesine açık rıza veriyorum.{" "}
                    <span className="text-destructive">*</span>
                  </label>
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
      <Footer />
    </div>
  );
};

export default Apply;
