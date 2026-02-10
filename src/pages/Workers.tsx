import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Phone, Baby, Heart, Loader2, User, Globe, Filter, X, Award, Clock, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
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
  age_range: string;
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
const ageRangeLabels: Record<string, string> = {
  "18-24": "18-24 yaş",
  "25-29": "25-29 yaş",
  "30-34": "30-34 yaş",
  "35-39": "35-39 yaş",
  "40-44": "40-44 yaş",
  "45-49": "45-49 yaş",
  "50-54": "50-54 yaş",
  "55-59": "55-59 yaş",
  "60+": "60+ yaş"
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
  
  // Dropdown selection states for "add" style filters
  const [pendingWorkType, setPendingWorkType] = useState<WorkType | "">("");
  const [pendingWorkSchedule, setPendingWorkSchedule] = useState<WorkSchedule | "">("");
  const [pendingQualification, setPendingQualification] = useState<Qualification | "">();

  useEffect(() => {
    fetchWorkers();
  }, []);
  const fetchWorkers = async () => {
    try {
      // Query active worker profiles directly via RLS policy (excludes phone, birth_date via select)
      const {
        data,
        error
      } = await supabase
        .from('applications')
        .select('id, first_name, last_name, city, birth_date, work_types, work_schedules, photo_url, languages, gender, smoking, qualifications, created_at, detail')
        .eq('status', 'active')
        .order('created_at', { ascending: false });
      if (error) {
        if (import.meta.env.DEV) console.error("Error fetching workers:", error);
        return;
      }

      // Calculate age_range from birth_date and get signed URLs
      const workersWithPhotos = await Promise.all((data || []).map(async (row) => {
        const birthDate = new Date(row.birth_date);
        const age = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
        let age_range: string;
        if (age < 25) age_range = '18-24';
        else if (age < 30) age_range = '25-29';
        else if (age < 35) age_range = '30-34';
        else if (age < 40) age_range = '35-39';
        else if (age < 45) age_range = '40-44';
        else if (age < 50) age_range = '45-49';
        else if (age < 55) age_range = '50-54';
        else if (age < 60) age_range = '55-59';
        else age_range = '60+';

        const worker: Worker = { ...row, age_range };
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

  const handleAddWorkType = () => {
    if (!pendingWorkType || selectedWorkTypes.includes(pendingWorkType)) return;
    setSelectedWorkTypes(prev => [...prev, pendingWorkType]);
    setPendingWorkType("");
  };

  const handleRemoveWorkType = (workType: WorkType) => {
    setSelectedWorkTypes(prev => prev.filter(w => w !== workType));
  };

  const handleAddWorkSchedule = () => {
    if (!pendingWorkSchedule || selectedWorkSchedules.includes(pendingWorkSchedule)) return;
    setSelectedWorkSchedules(prev => [...prev, pendingWorkSchedule]);
    setPendingWorkSchedule("");
  };

  const handleRemoveWorkSchedule = (schedule: WorkSchedule) => {
    setSelectedWorkSchedules(prev => prev.filter(s => s !== schedule));
  };

  const handleAddQualification = () => {
    if (!pendingQualification || selectedQualifications.includes(pendingQualification)) return;
    setSelectedQualifications(prev => [...prev, pendingQualification]);
    setPendingQualification("");
  };

  const handleRemoveQualification = (qualification: Qualification) => {
    setSelectedQualifications(prev => prev.filter(q => q !== qualification));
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

  const clearFilters = () => {
    setSelectedWorkTypes([]);
    setSelectedWorkSchedules([]);
    setSelectedGenders([]);
    setSelectedSmokingStatuses([]);
    setSelectedQualifications([]);
    setPendingWorkType("");
    setPendingWorkSchedule("");
    setPendingQualification("");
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

          {/* Row 1: Gender and Smoking Filters (Badge style) */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {/* Gender Filter */}
            <div>
              <Label className="text-sm font-medium text-muted-foreground mb-2 block">Cinsiyet</Label>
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

            {/* Smoking Filter */}
            <div>
              <Label className="text-sm font-medium text-muted-foreground mb-2 block">Sigara Kullanımı</Label>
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
          </div>

          {/* Row 2: Work Type and Work Schedule Filters (Dropdown + Add style) */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {/* Work Type Filter */}
            <div className="space-y-3">
              <Label className="text-sm font-medium text-muted-foreground">Çalışma Şekli</Label>
              <div className="flex gap-2">
                <Select value={pendingWorkType} onValueChange={(v) => setPendingWorkType(v as WorkType)}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Çalışma şekli seçiniz" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover">
                    {allWorkTypes.filter(type => !selectedWorkTypes.includes(type)).map((workType) => (
                      <SelectItem key={workType} value={workType}>
                        {workTypeLabels[workType]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={handleAddWorkType}
                  disabled={!pendingWorkType}
                  size="icon"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              {selectedWorkTypes.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedWorkTypes.map((type) => (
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
                  ))}
                </div>
              )}
            </div>

            {/* Work Schedule Filter */}
            <div className="space-y-3">
              <Label className="text-sm font-medium text-muted-foreground">Çalışma Zamanı</Label>
              <div className="flex gap-2">
                <Select value={pendingWorkSchedule} onValueChange={(v) => setPendingWorkSchedule(v as WorkSchedule)}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Çalışma zamanı seçiniz" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover">
                    {allWorkSchedules.filter(schedule => !selectedWorkSchedules.includes(schedule)).map((schedule) => (
                      <SelectItem key={schedule} value={schedule}>
                        {workScheduleLabels[schedule]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={handleAddWorkSchedule}
                  disabled={!pendingWorkSchedule}
                  size="icon"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              {selectedWorkSchedules.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedWorkSchedules.map((schedule) => (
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
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Row 3: Qualifications Filter (Dropdown + Add style, full width) */}
          <div className="space-y-3">
            <Label className="text-sm font-medium text-muted-foreground">Nitelikler</Label>
            <div className="flex gap-2 max-w-md">
              <Select value={pendingQualification} onValueChange={(v) => setPendingQualification(v as Qualification)}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Nitelik seçiniz" />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  {allQualifications.filter(q => !selectedQualifications.includes(q)).map((qualification) => (
                    <SelectItem key={qualification} value={qualification}>
                      {qualificationLabels[qualification]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button 
                type="button" 
                variant="outline" 
                onClick={handleAddQualification}
                disabled={!pendingQualification}
                size="icon"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {selectedQualifications.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedQualifications.map((qualification) => (
                  <div
                    key={qualification}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm"
                  >
                    <span>{qualificationLabels[qualification]}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveQualification(qualification)}
                      className="hover:text-destructive transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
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
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity" />
                    {worker.detail && (
                      <Button 
                        variant="secondary" 
                        size="sm" 
                        className="absolute bottom-4 left-1/2 -translate-x-1/2 translate-y-0 opacity-100 md:translate-y-4 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 transition-all"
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
                        <span>{ageRangeLabels[worker.age_range] || worker.age_range}{worker.gender ? `, ${genderLabels[worker.gender]}` : ""}{worker.smoking ? `, ${smokingLabels[worker.smoking]}` : ""}</span>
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