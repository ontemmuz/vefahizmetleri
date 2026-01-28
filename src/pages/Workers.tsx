import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Phone, Baby, Heart, Loader2, User, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Navbar from "@/components/Navbar";
import { supabase } from "@/integrations/supabase/client";

type WorkType = "child_care" | "mother_care" | "father_care" | "hospital_companion" | "apartment_cleaning" | "office_cleaning" | "post_construction_cleaning";

interface LanguageEntry {
  language: string;
  level: string;
}

interface Worker {
  id: string;
  first_name: string;
  last_name: string;
  city: string;
  birth_date: string;
  work_types: WorkType[];
  photo_url: string | null;
  languages: unknown;
}

const workTypeLabels: Record<WorkType, string> = {
  child_care: "Çocuk bakımı",
  mother_care: "Anne bakımı",
  father_care: "Baba bakımı",
  hospital_companion: "Hastane refakatçisi",
  apartment_cleaning: "Daire temizliği",
  office_cleaning: "Ofis temizliği",
  post_construction_cleaning: "İnşaat sonrası temizlik",
};

const getCategoryIcon = (workTypes: WorkType[]) => {
  if (workTypes.includes("child_care")) return Baby;
  return Heart;
};

const calculateAge = (birthDate: string) => {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

const maskName = (lastName: string) => {
  if (lastName.length <= 1) return lastName + "*****";
  return lastName.charAt(0) + "*****";
};

const Workers = () => {
  const navigate = useNavigate();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWorkers();
  }, []);

  const fetchWorkers = async () => {
    try {
      // Fetch active applications only (public can only see active)
      // Only select needed columns to prevent phone number exposure
      const { data, error } = await supabase
        .from("applications")
        .select("id, first_name, last_name, city, birth_date, work_types, photo_url, languages")
        .eq("status", "active");

      if (error) {
        console.error("Error fetching workers:", error);
        return;
      }

      // Get signed URLs for photos since bucket is now private
      const workersWithPhotos = await Promise.all(
        (data || []).map(async (worker) => {
          if (worker.photo_url) {
            // Extract the file path from the URL
            const urlParts = worker.photo_url.split('/profile-photos/');
            if (urlParts.length > 1) {
              const filePath = urlParts[1];
              const { data: signedData } = await supabase.storage
                .from("profile-photos")
                .createSignedUrl(filePath, 3600); // 1 hour expiry
              
              return {
                ...worker,
                photo_url: signedData?.signedUrl || null
              };
            }
          }
          return worker;
        })
      );

      setWorkers(workersWithPhotos);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 pt-28 pb-16 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-28 pb-16">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Çalışan Profilleri
          </h1>
          <p className="text-muted-foreground text-lg">
            İhtiyacınıza uygun, referanslı ve güvenilir çalışanları buradan inceleyebilirsiniz.
          </p>
        </div>

        {/* Workers Grid */}
        {workers.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {workers.map((worker) => {
              const CategoryIcon = getCategoryIcon(worker.work_types);
              return (
                <Card
                  key={worker.id}
                  className="group overflow-hidden border-0 bg-card transition-all duration-300 hover:-translate-y-1"
                  style={{ boxShadow: "var(--card-shadow)" }}
                >
                  {/* Image */}
                  <div className="aspect-square bg-muted relative overflow-hidden">
                    {worker.photo_url ? (
                      <img 
                        src={worker.photo_url} 
                        alt={`${worker.first_name}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
                        <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center">
                          <span className="text-3xl font-bold text-primary">
                            {worker.first_name.charAt(0)}
                          </span>
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <Button
                      variant="secondary"
                      size="sm"
                      className="absolute bottom-4 left-1/2 -translate-x-1/2 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all"
                    >
                      Detayları Görüntüle
                    </Button>
                  </div>

                  <CardContent className="p-5">
                    <h3 className="font-semibold text-lg text-foreground mb-3">
                      {worker.first_name} {maskName(worker.last_name)}
                    </h3>

                    <div className="space-y-2 mb-4">
                      {worker.work_types.length > 0 && (
                        <div className="flex items-start gap-2 text-sm text-muted-foreground">
                          <CategoryIcon className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                          <div className="flex flex-wrap gap-1">
                            {worker.work_types.map((type) => (
                              <span key={type} className="bg-primary/10 text-primary px-2 py-0.5 rounded-full text-xs">
                                {workTypeLabels[type]}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="w-4 h-4 text-primary" />
                        <span>{worker.city}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="w-4 h-4 text-primary" />
                        <span>{calculateAge(worker.birth_date)} yaşında</span>
                      </div>
                      {worker.languages && Array.isArray(worker.languages) && worker.languages.length > 0 && (
                        <div className="flex items-start gap-2 text-sm text-muted-foreground">
                          <Globe className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                          <div className="flex flex-wrap gap-1">
                            {(worker.languages as LanguageEntry[]).map((lang, idx) => (
                              <span key={idx} className="bg-secondary/50 text-secondary-foreground px-2 py-0.5 rounded-full text-xs">
                                {lang.language}-{lang.level}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <Button className="w-full" variant="outline" onClick={() => navigate("/contact")}>
                      <Phone className="w-4 h-4 mr-2" />
                      İletişime Geç
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-muted-foreground">Henüz onaylanmış çalışan bulunmamaktadır.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Workers;
