import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Phone, Baby, Heart, Loader2, User, Globe, Filter, X, Award, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";

type WorkType = "child_care" | "mother_care" | "father_care" | "hospital_companion" | "apartment_cleaning" | "office_cleaning" | "post_construction_cleaning";
type WorkSchedule = "live_in" | "full_time" | "part_time" | "seasonal" | "daily" | "hourly";
type Gender = "female" | "male";
type SmokingStatus = "smoker" | "non_smoker";
type Qualification = "chess" | "swimming" | "yoga" | "violin" | "guitar" | "piano" | "flute" | "baglama" | "cello" | "saxophone" | "clarinet" | "drums" | "electric_guitar" | "trumpet" | "violoncello";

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
  gender?: Gender;
  smoking?: SmokingStatus;
  work_types: WorkType[];
  work_schedules?: WorkSchedule[];
  qualifications?: Qualification[];
  photo_url: string | null;
  languages: unknown;
  detail?: string | null;
}

const genderLabels: Record<Gender, string> = {
  female: "Kadın",
  male: "Erkek"
};
const smokingLabels: Record<SmokingStatus, string> = {
  smoker: "Sigara İçiyor",
  non_smoker: "Sigara İçmiyor"
};
const workTypeLabels: Record<WorkType, string> = {
  child_care: "Çocuk bakımı",
  mother_care: "Anne bakımı",
  father_care: "Baba bakımı",
  hospital_companion: "Hastane refakatçisi",
  apartment_cleaning: "Daire temizliği",
  office_cleaning: "Ofis temizliği",
  post_construction_cleaning: "İnşaat sonrası temizlik"
};

const workScheduleLabels: Record<WorkSchedule, string> = {
  live_in: "Yatılı",
  full_time: "Tam Zamanlı / Gündüzlü",
  part_time: "Yarı Zamanlı / Part Time",
  seasonal: "Dönemsel / Geçici",
  daily: "Günlük",
  hourly: "Saatlik"
};

const qualificationLabels: Record<Qualification, string> = {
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
  violoncello: "Viyolensel"
};

const allWorkTypes: WorkType[] = [
  "child_care", "mother_care", "father_care", "hospital_companion",
  "apartment_cleaning", "office_cleaning", "post_construction_cleaning"
];
const allWorkSchedules: WorkSchedule[] = [
  "live_in", "full_time", "part_time", "seasonal", "daily", "hourly"
];
const allGenders: Gender[] = ["female", "male"];
const allSmokingStatuses: SmokingStatus[] = ["non_smoker", "smoker"];
const allQualifications: Qualification[] = [
  "chess", "swimming", "yoga", "violin", "guitar", "piano", "flute", "baglama",
  "cello", "saxophone", "clarinet", "drums", "electric_guitar", "trumpet", "violoncello"
];

const getCategoryIcon = (workTypes: WorkType[]) => {
  if (workTypes.includes("child_care")) return Baby;
  return Heart;
};
const calculateAge = (birthDate: string) => {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || monthDiff === 0 && today.getDate() < birth.getDate()) {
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
  const [selectedWorkTypes, setSelectedWorkTypes] = useState<WorkType[]>([]);
  const [selectedWorkSchedules, setSelectedWorkSchedules] = useState<WorkSchedule[]>([]);
  const [selectedGenders, setSelectedGenders] = useState<Gender[]>([]);
  const [selectedSmokingStatuses, setSelectedSmokingStatuses] = useState<SmokingStatus[]>([]);
  const [selectedQualifications, setSelectedQualifications] = useState<Qualification[]>([]);
  const [selectedWorker, setSelectedWorker] = useState<Worker | null>(null);

  useEffect(() => {
    fetchWorkers();
  }, []);
  const fetchWorkers = async () => {
    try {
      // Use secure RPC function that only returns safe columns (excludes phone)
      const {
        data,
        error
      } = await supabase.rpc('get_active_worker_profiles');
      if (error) {
        if (import.meta.env.DEV) console.error("Error fetching workers:", error);
        return;
      }

      // Get signed URLs for photos via secure edge function (server-side validation)
      const workersWithPhotos = await Promise.all((data || []).map(async worker => {
        if (worker.photo_url) {
          try {
            const { data: signedData, error: signedError } = await supabase.functions.invoke('get-worker-photo', {
              body: { applicationId: worker.id }
            });

            if (!signedError && signedData?.signedUrl) {
              return {
                ...worker,
                photo_url: signedData.signedUrl
              };
            }
          } catch (err) {
            if (import.meta.env.DEV) console.error("Error getting signed URL for worker:", worker.id, err);
          }
          return {
            ...worker,
            photo_url: null
          };
        }
        return worker;
      }));
      setWorkers(workersWithPhotos);
    } catch (error) {
      if (import.meta.env.DEV) console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleWorkType = (workType: WorkType) => {
    setSelectedWorkTypes(prev =>
      prev.includes(workType)
        ? prev.filter(w => w !== workType)
        : [...prev, workType]
    );
  };

  const toggleWorkSchedule = (schedule: WorkSchedule) => {
    setSelectedWorkSchedules(prev =>
      prev.includes(schedule)
        ? prev.filter(s => s !== schedule)
        : [...prev, schedule]
    );
  };

  const toggleGender = (gender: Gender) => {
    setSelectedGenders(prev =>
      prev.includes(gender)
        ? prev.filter(g => g !== gender)
        : [...prev, gender]
    );
  };

  const toggleSmokingStatus = (status: SmokingStatus) => {
    setSelectedSmokingStatuses(prev =>
      prev.includes(status)
        ? prev.filter(s => s !== status)
        : [...prev, status]
    );
  };

  const toggleQualification = (qualification: Qualification) => {
    setSelectedQualifications(prev =>
      prev.includes(qualification)
        ? prev.filter(q => q !== qualification)
        : [...prev, qualification]
    );
  };

  const clearFilters = () => {
    setSelectedWorkTypes([]);
    setSelectedWorkSchedules([]);
    setSelectedGenders([]);
    setSelectedSmokingStatuses([]);
    setSelectedQualifications([]);
  };

  const filteredWorkers = useMemo(() => {
    return workers.filter(worker => {
      const matchesWorkType = selectedWorkTypes.length === 0 ||
        worker.work_types.some(wt => selectedWorkTypes.includes(wt));
      const matchesWorkSchedule = selectedWorkSchedules.length === 0 ||
        (worker.work_schedules && worker.work_schedules.some(ws => selectedWorkSchedules.includes(ws)));
      const matchesGender = selectedGenders.length === 0 ||
        (worker.gender && selectedGenders.includes(worker.gender));
      const matchesSmoking = selectedSmokingStatuses.length === 0 ||
        (worker.smoking && selectedSmokingStatuses.includes(worker.smoking));
      const matchesQualification = selectedQualifications.length === 0 ||
        (worker.qualifications && worker.qualifications.some(q => selectedQualifications.includes(q)));
      return matchesWorkType && matchesWorkSchedule && matchesGender && matchesSmoking && matchesQualification;
    });
  }, [workers, selectedWorkTypes, selectedWorkSchedules, selectedGenders, selectedSmokingStatuses, selectedQualifications]);

  const hasActiveFilters = selectedWorkTypes.length > 0 || selectedWorkSchedules.length > 0 || selectedGenders.length > 0 || selectedSmokingStatuses.length > 0 || selectedQualifications.length > 0;

  if (loading) {
    return <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 pt-28 pb-16 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>;
  }

  return <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-28 pb-16">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Çalışanlarımızın Profilleri</h1>
          <p className="text-muted-foreground text-lg">
            İhtiyacınıza uygun, referanslı ve güvenilir çalışanları buradan inceleyebilirsiniz.
          </p>
        </div>

        {/* Filters */}
        <div className="bg-card rounded-xl p-6 mb-8 border" style={{ boxShadow: "var(--card-shadow)" }}>
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-foreground">Filtrele</h2>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="ml-auto text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4 mr-1" />
                Filtreleri Temizle
              </Button>
            )}
          </div>

          {/* Gender Filter */}
          <div className="mb-4">
            <p className="text-sm font-medium text-muted-foreground mb-2">Cinsiyet</p>
            <div className="flex flex-wrap gap-2">
              {allGenders.map(gender => (
                <Badge
                  key={gender}
                  variant={selectedGenders.includes(gender) ? "default" : "outline"}
                  className="cursor-pointer hover:bg-primary/90 transition-colors px-3 py-1.5"
                  onClick={() => toggleGender(gender)}
                >
                  {genderLabels[gender]}
                </Badge>
              ))}
            </div>
          </div>

          {/* Work Type Filter */}
          <div className="mb-4">
            <p className="text-sm font-medium text-muted-foreground mb-2">Çalışma Şekli</p>
            <div className="flex flex-wrap gap-2">
              {allWorkTypes.map(workType => (
                <Badge
                  key={workType}
                  variant={selectedWorkTypes.includes(workType) ? "default" : "outline"}
                  className="cursor-pointer hover:bg-primary/90 transition-colors px-3 py-1.5"
                  onClick={() => toggleWorkType(workType)}
                >
                  {workTypeLabels[workType]}
                </Badge>
              ))}
            </div>
          </div>

          {/* Work Schedule Filter */}
          <div className="mb-4">
            <p className="text-sm font-medium text-muted-foreground mb-2">Çalışma Zamanı</p>
            <div className="flex flex-wrap gap-2">
              {allWorkSchedules.map(schedule => (
                <Badge
                  key={schedule}
                  variant={selectedWorkSchedules.includes(schedule) ? "default" : "outline"}
                  className="cursor-pointer hover:bg-primary/90 transition-colors px-3 py-1.5"
                  onClick={() => toggleWorkSchedule(schedule)}
                >
                  {workScheduleLabels[schedule]}
                </Badge>
              ))}
            </div>
          </div>

          {/* Smoking Filter */}
          <div className="mb-4">
            <p className="text-sm font-medium text-muted-foreground mb-2">Sigara Kullanımı</p>
            <div className="flex flex-wrap gap-2">
              {allSmokingStatuses.map(status => (
                <Badge
                  key={status}
                  variant={selectedSmokingStatuses.includes(status) ? "default" : "outline"}
                  className="cursor-pointer hover:bg-primary/90 transition-colors px-3 py-1.5"
                  onClick={() => toggleSmokingStatus(status)}
                >
                  {smokingLabels[status]}
                </Badge>
              ))}
            </div>
          </div>

          {/* Qualifications Filter */}
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-2">Nitelikler</p>
            <div className="flex flex-wrap gap-2">
              {allQualifications.map(qualification => (
                <Badge
                  key={qualification}
                  variant={selectedQualifications.includes(qualification) ? "default" : "outline"}
                  className="cursor-pointer hover:bg-primary/90 transition-colors px-3 py-1.5"
                  onClick={() => toggleQualification(qualification)}
                >
                  {qualificationLabels[qualification]}
                </Badge>
              ))}
            </div>
          </div>

          {/* Results count */}
          {hasActiveFilters && (
            <p className="text-sm text-muted-foreground mt-4">
              {filteredWorkers.length} sonuç bulundu
            </p>
          )}
        </div>

        {/* Workers Grid */}
        {filteredWorkers.length > 0 ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredWorkers.map(worker => {
          const CategoryIcon = getCategoryIcon(worker.work_types);
          return <Card key={worker.id} className="group overflow-hidden border-0 bg-card transition-all duration-300 hover:-translate-y-1" style={{
            boxShadow: "var(--card-shadow)"
          }}>
                  {/* Image */}
                  <div className="aspect-square bg-muted relative overflow-hidden">
                    {worker.photo_url ? <img src={worker.photo_url} alt={`${worker.first_name}`} className="w-full h-full object-cover" /> : <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
                        <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center">
                          <span className="text-3xl font-bold text-primary">
                            {worker.first_name.charAt(0)}
                          </span>
                        </div>
                        </div>}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    {worker.detail && (
                      <Button 
                        variant="secondary" 
                        size="sm" 
                        className="absolute bottom-4 left-1/2 -translate-x-1/2 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all"
                        onClick={() => setSelectedWorker(worker)}
                      >
                        Detayları Görüntüle
                      </Button>
                    )}
                  </div>

                  <CardContent className="p-5">
                    <h3 className="font-semibold text-lg text-foreground mb-3">
                      {worker.first_name} {maskName(worker.last_name)}
                    </h3>

                    <div className="space-y-2 mb-4">
                      {worker.work_types.length > 0 && <div className="flex items-start gap-2 text-sm text-muted-foreground">
                          <CategoryIcon className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                          <div className="flex flex-wrap gap-1">
                            {worker.work_types.map(type => <span key={type} className="bg-primary/10 text-primary px-2 py-0.5 rounded-full text-xs">
                                {workTypeLabels[type]}
                              </span>)}
                          </div>
                        </div>}
                      {worker.work_schedules && Array.isArray(worker.work_schedules) && worker.work_schedules.length > 0 && <div className="flex items-start gap-2 text-sm text-muted-foreground">
                          <Clock className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                          <div className="flex flex-wrap gap-1">
                            {worker.work_schedules.map((schedule, idx) => <span key={idx} className="bg-primary/10 text-primary px-2 py-0.5 rounded-full text-xs">
                                {workScheduleLabels[schedule]}
                              </span>)}
                          </div>
                        </div>}
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="w-4 h-4 text-primary" />
                        <span>{worker.city}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="w-4 h-4 text-primary" />
                        <span>{calculateAge(worker.birth_date)} yaşında{worker.gender ? `, ${genderLabels[worker.gender]}` : ""}{worker.smoking ? `, ${smokingLabels[worker.smoking]}` : ""}</span>
                      </div>
                      {worker.languages && Array.isArray(worker.languages) && worker.languages.length > 0 && <div className="flex items-start gap-2 text-sm text-muted-foreground">
                          <Globe className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                          <div className="flex flex-wrap gap-1">
                            {(worker.languages as LanguageEntry[]).map((lang, idx) => <span key={idx} className="bg-secondary/50 text-secondary-foreground px-2 py-0.5 rounded-full text-xs">
                                {lang.language}-{lang.level}
                              </span>)}
                          </div>
                        </div>}
                      {worker.qualifications && Array.isArray(worker.qualifications) && worker.qualifications.length > 0 && <div className="flex items-start gap-2 text-sm text-muted-foreground">
                          <Award className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                          <div className="flex flex-wrap gap-1">
                            {worker.qualifications.map((qual, idx) => <span key={idx} className="bg-accent/50 text-accent-foreground px-2 py-0.5 rounded-full text-xs">
                                {qualificationLabels[qual]}
                              </span>)}
                          </div>
                        </div>}
                    </div>

                    <Button className="w-full" variant="outline" onClick={() => navigate("/contact")}>
                      <Phone className="w-4 h-4 mr-2" />
                      İletişime Geç
                    </Button>
                  </CardContent>
                </Card>;
        })}
          </div> : <div className="text-center py-16">
            <p className="text-muted-foreground">Henüz onaylanmış çalışan bulunmamaktadır.</p>
          </div>}
      </div>
      <Footer />

      {/* Detail Popup */}
      <Dialog open={!!selectedWorker} onOpenChange={() => setSelectedWorker(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedWorker?.first_name} {selectedWorker ? maskName(selectedWorker.last_name) : ""} - Detaylar
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-foreground whitespace-pre-wrap">
              {selectedWorker?.detail}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>;
};
export default Workers;