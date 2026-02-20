import { useEffect, useState, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle,
  XCircle,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  Loader2,
  Search,
  LogOut,
  Upload,
  X,
  Download,
  Filter,
  ChevronDown,
  FileText,
} from "lucide-react";
import ExcelJS from "exceljs";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table as DocxTable,
  TableRow as DocxTableRow,
  TableCell as DocxTableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  ImageRun,
  VerticalAlign,
} from "docx";
import { saveAs } from "file-saver";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";

type ApplicationStatus = "pending" | "approved" | "rejected" | "active" | "inactive";
type WorkType = "child_care" | "mother_care" | "father_care" | "hospital_companion" | "apartment_cleaning" | "office_cleaning" | "post_construction_cleaning";
type WorkSchedule = "live_in" | "full_time" | "part_time" | "seasonal" | "daily" | "hourly";
type Gender = "female" | "male";
type SmokingStatus = "smoker" | "non_smoker";
type Qualification = "chess" | "swimming" | "yoga" | "violin" | "guitar" | "piano" | "flute" | "baglama" | "cello" | "saxophone" | "clarinet" | "drums" | "electric_guitar" | "trumpet" | "violoncello";

interface LanguageEntry {
  language: string;
  level: string;
}

interface Application {
  id: string;
  first_name: string;
  last_name: string;
  birth_date: string;
  city: string;
  phone: string;
  gender: Gender;
  smoking: SmokingStatus;
  work_types: WorkType[];
  work_schedules: WorkSchedule[];
  qualifications: Qualification[];
  photo_url: string | null;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
  languages: unknown;
  notes: string | null;
  detail: string | null;
  kvkk_consent: boolean;
}

const statusLabels: Record<ApplicationStatus, string> = {
  pending: "Beklemede",
  approved: "Onaylandı",
  rejected: "Reddedildi",
  active: "Aktif",
  inactive: "Pasif",
};

const statusColors: Record<ApplicationStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  active: "bg-blue-100 text-blue-800",
  inactive: "bg-gray-100 text-gray-800",
};

const workTypeLabels: Record<WorkType, string> = {
  child_care: "Çocuk Bakımı",
  mother_care: "Anne Bakımı",
  father_care: "Baba Bakımı",
  hospital_companion: "Hastane Refakatçisi",
  apartment_cleaning: "Daire Temizliği",
  office_cleaning: "Ofis Temizliği",
  post_construction_cleaning: "İnşaat Sonrası Temizlik",
};

const workScheduleLabels: Record<WorkSchedule, string> = {
  live_in: "Yatılı",
  full_time: "Tam Zamanlı / Gündüzlü",
  part_time: "Yarı Zamanlı / Part Time",
  seasonal: "Dönemsel / Geçici",
  daily: "Günlük",
  hourly: "Saatlik",
};

const genderLabels: Record<Gender, string> = {
  female: "Kadın",
  male: "Erkek",
};

const smokingLabels: Record<SmokingStatus, string> = {
  smoker: "Sigara İçiyor",
  non_smoker: "Sigara İçmiyor",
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
  violoncello: "Viyolensel",
};

const Admin = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  
  const [applications, setApplications] = useState<Application[]>([]);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [deletingApp, setDeletingApp] = useState<Application | null>(null);
  
  const [cityFilter, setCityFilter] = useState<string[]>([]);
  const [serviceFilter, setServiceFilter] = useState<WorkType[]>([]);
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus[]>([]);
  const [languageFilter, setLanguageFilter] = useState<string[]>([]);
  const [genderFilter, setGenderFilter] = useState<Gender[]>([]);
  const [smokingFilter, setSmokingFilter] = useState<SmokingStatus[]>([]);
  const [qualificationFilter, setQualificationFilter] = useState<Qualification[]>([]);
  
  const [editForm, setEditForm] = useState({
    first_name: "",
    last_name: "",
    birth_date: "",
    city: "",
    phone: "",
    gender: "female" as Gender,
    smoking: "non_smoker" as SmokingStatus,
    work_types: {
      child_care: false,
      mother_care: false,
      father_care: false,
      hospital_companion: false,
      apartment_cleaning: false,
      office_cleaning: false,
      post_construction_cleaning: false,
    },
    work_schedules: {
      live_in: false,
      full_time: false,
      part_time: false,
      seasonal: false,
      daily: false,
      hourly: false,
    },
    qualifications: {
      chess: false,
      swimming: false,
      yoga: false,
      violin: false,
      guitar: false,
      piano: false,
      flute: false,
      baglama: false,
      cello: false,
      saxophone: false,
      clarinet: false,
      drums: false,
      electric_guitar: false,
      trumpet: false,
      violoncello: false,
    },
    languages: [] as LanguageEntry[],
    photo_url: null as string | null,
    notes: "",
    detail: "",
  });

  const [newPhoto, setNewPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          navigate("/login");
          return;
        }
        if (mounted) {
          setIsAdmin(true);
          setAuthLoading(false);
        }
      } catch (error) {
        if (import.meta.env.DEV) console.error("Error:", error);
        await supabase.auth.signOut();
        navigate("/login");
      }
    };
    checkAuth();
    return () => { mounted = false; };
  }, [navigate]);

  const uniqueCities = useMemo(() => {
    const cities = [...new Set(applications.map((app) => app.city.trim()))];
    return cities.sort((a, b) => a.localeCompare(b, "tr"));
  }, [applications]);

  const uniqueLanguages = useMemo(() => {
    const langs = new Set<string>();
    applications.forEach((app) => {
      if (app.languages) {
        (app.languages as LanguageEntry[]).forEach((l) => langs.add(l.language));
      }
    });
    return [...langs].sort((a, b) => a.localeCompare(b, "tr"));
  }, [applications]);

  const allWorkTypes: WorkType[] = [
    "child_care", "mother_care", "father_care", "hospital_companion", 
    "apartment_cleaning", "office_cleaning", "post_construction_cleaning"
  ];

  const allStatuses: ApplicationStatus[] = ["pending", "rejected", "active", "inactive"];
  const allGenders: Gender[] = ["female", "male"];
  const allSmokingStatuses: SmokingStatus[] = ["non_smoker", "smoker"];
  const allQualifications: Qualification[] = [
    "chess", "swimming", "yoga", "violin", "guitar", "piano", "flute", "baglama",
    "cello", "saxophone", "clarinet", "drums", "electric_guitar", "trumpet", "violoncello"
  ];

  useEffect(() => {
    if (isAdmin) fetchApplications();
  }, [isAdmin]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const getSignedUrl = async (photoUrl: string): Promise<string | null> => {
    if (!photoUrl) return null;
    let filePath = photoUrl;
    const match = photoUrl.match(/profile-photos\/([^?]+)/);
    if (match) filePath = match[1];
    
    const { data, error } = await supabase.storage
      .from("profile-photos")
      .createSignedUrl(filePath, 3600);
    
    if (error) return null;
    return data.signedUrl;
  };

  const fetchApplications = async () => {
    try {
      const { data, error } = await supabase
        .from("applications")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setApplications(data || []);
      
      if (data) {
        const urls: Record<string, string> = {};
        await Promise.all(
          data.map(async (app) => {
            if (app.photo_url) {
              const signedUrl = await getSignedUrl(app.photo_url);
              if (signedUrl) urls[app.id] = signedUrl;
            }
          })
        );
        setSignedUrls(urls);
      }
    } catch (error) {
      toast({ title: "Hata", description: "Veriler yüklenemedi.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const uploadPhoto = async (file: File, applicationId: string): Promise<string | null> => {
    const formDataFile = new FormData();
    formDataFile.append('file', file);
    const { data, error } = await supabase.functions.invoke('upload-photo', { body: formDataFile });
    if (error || data?.error) return null;
    return data.fileName;
  };

  const saveEdit = async () => {
    if (!editingApp) return;
    setUploadingPhoto(true);

    try {
      let photoUrl = editForm.photo_url;

      if (newPhoto) {
        const newPhotoFileName = await uploadPhoto(newPhoto, editingApp.id);
        if (newPhotoFileName) photoUrl = newPhotoFileName;
      }

      const workTypes = Object.entries(editForm.work_types).filter(([_, s]) => s).map(([t]) => t as WorkType);
      const workSchedules = Object.entries(editForm.work_schedules).filter(([_, s]) => s).map(([sc]) => sc as WorkSchedule);
      const qualifications = Object.entries(editForm.qualifications).filter(([_, s]) => s).map(([q]) => q as Qualification);

      const { error } = await supabase
        .from("applications")
        .update({
          first_name: editForm.first_name,
          last_name: editForm.last_name,
          birth_date: editForm.birth_date,
          city: editForm.city,
          phone: editForm.phone,
          gender: editForm.gender,
          smoking: editForm.smoking,
          work_types: workTypes,
          work_schedules: workSchedules,
          qualifications: qualifications,
          languages: JSON.parse(JSON.stringify(editForm.languages)),
          photo_url: photoUrl,
          notes: editForm.notes || null,
          detail: editForm.detail || null,
        })
        .eq("id", editingApp.id);

      if (error) throw error;

      if (photoUrl) {
        const signedUrl = await getSignedUrl(photoUrl);
        if (signedUrl) setSignedUrls((prev) => ({ ...prev, [editingApp.id]: signedUrl }));
      }

      setApplications((prev) =>
        prev.map((app) => app.id === editingApp.id ? { ...app, ...editForm, work_types: workTypes, work_schedules: workSchedules, qualifications: qualifications, photo_url: photoUrl } : app)
      );

      toast({ title: "Başarılı", description: "Başvuru güncellendi." });
      setEditingApp(null);
      setNewPhoto(null);
      setPhotoPreview(null);
    } catch (error) {
      toast({ title: "Hata", description: "Güncelleme başarısız.", variant: "destructive" });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const updateStatus = async (id: string, status: ApplicationStatus) => {
    try {
      const { error } = await supabase.from("applications").update({ status }).eq("id", id);
      if (error) throw error;
      setApplications((prev) => prev.map((app) => app.id === id ? { ...app, status } : app));
      toast({ title: "Başarılı", description: "Durum güncellendi." });
    } catch (error) {
      toast({ title: "Hata", description: "Durum güncellenemedi.", variant: "destructive" });
    }
  };

  const deleteApplication = async () => {
    if (!deletingApp) return;
    try {
      if (deletingApp.photo_url) {
        let filePath = deletingApp.photo_url;
        const match = deletingApp.photo_url.match(/profile-photos\/([^?]+)/);
        if (match) filePath = match[1];
        await supabase.storage.from("profile-photos").remove([filePath]);
      }
      const { error } = await supabase.from("applications").delete().eq("id", deletingApp.id);
      if (error) throw error;
      setApplications((prev) => prev.filter((app) => app.id !== deletingApp.id));
      toast({ title: "Başarılı", description: "Başvuru silindi." });
    } catch (error) {
      toast({ title: "Hata", description: "Silme işlemi başarısız.", variant: "destructive" });
    } finally {
      setDeletingApp(null);
    }
  };

  const startEditing = (app: Application) => {
    setEditingApp(app);
    setEditForm({
      first_name: app.first_name,
      last_name: app.last_name,
      birth_date: app.birth_date,
      city: app.city,
      phone: app.phone,
      gender: app.gender,
      smoking: app.smoking || "non_smoker",
      work_types: {
        child_care: app.work_types.includes("child_care"),
        mother_care: app.work_types.includes("mother_care"),
        father_care: app.work_types.includes("father_care"),
        hospital_companion: app.work_types.includes("hospital_companion"),
        apartment_cleaning: app.work_types.includes("apartment_cleaning"),
        office_cleaning: app.work_types.includes("office_cleaning"),
        post_construction_cleaning: app.work_types.includes("post_construction_cleaning"),
      },
      work_schedules: {
        live_in: (app.work_schedules || []).includes("live_in"),
        full_time: (app.work_schedules || []).includes("full_time"),
        part_time: (app.work_schedules || []).includes("part_time"),
        seasonal: (app.work_schedules || []).includes("seasonal"),
        daily: (app.work_schedules || []).includes("daily"),
        hourly: (app.work_schedules || []).includes("hourly"),
      },
      qualifications: {
        chess: (app.qualifications || []).includes("chess"),
        swimming: (app.qualifications || []).includes("swimming"),
        yoga: (app.qualifications || []).includes("yoga"),
        violin: (app.qualifications || []).includes("violin"),
        guitar: (app.qualifications || []).includes("guitar"),
        piano: (app.qualifications || []).includes("piano"),
        flute: (app.qualifications || []).includes("flute"),
        baglama: (app.qualifications || []).includes("baglama"),
        cello: (app.qualifications || []).includes("cello"),
        saxophone: (app.qualifications || []).includes("saxophone"),
        clarinet: (app.qualifications || []).includes("clarinet"),
        drums: (app.qualifications || []).includes("drums"),
        electric_guitar: (app.qualifications || []).includes("electric_guitar"),
        trumpet: (app.qualifications || []).includes("trumpet"),
        violoncello: (app.qualifications || []).includes("violoncello"),
      },
      languages: (app.languages as LanguageEntry[]) || [],
      photo_url: app.photo_url,
      notes: app.notes || "",
      detail: app.detail || "",
    });
    setPhotoPreview(signedUrls[app.id] || null);
    setNewPhoto(null);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => { setPhotoPreview(reader.result as string); };
      reader.readAsDataURL(file);
    }
  };

  const exportToExcel = async () => { /* Mevcut ExcelJS kodun buraya gelebilir */ };
  const exportActiveWorkersToWord = async () => { /* Mevcut docx kodun buraya gelebilir */ };

  const clearAllFilters = () => {
    setCityFilter([]); setServiceFilter([]); setStatusFilter([]);
    setLanguageFilter([]); setGenderFilter([]); setSmokingFilter([]); setQualificationFilter([]);
  };

  const hasActiveFilters = cityFilter.length > 0 || serviceFilter.length > 0 || statusFilter.length > 0 || languageFilter.length > 0 || genderFilter.length > 0 || smokingFilter.length > 0 || qualificationFilter.length > 0;

  const filteredApplications = applications.filter((app) => {
    const matchesSearch = app.first_name.toLowerCase().includes(searchTerm.toLowerCase()) || app.last_name.toLowerCase().includes(searchTerm.toLowerCase()) || app.city.toLowerCase().includes(searchTerm.toLowerCase()) || app.phone.includes(searchTerm);
    const matchesCity = cityFilter.length === 0 || cityFilter.includes(app.city.trim());
    const matchesService = serviceFilter.length === 0 || app.work_types.some((wt) => serviceFilter.includes(wt));
    const matchesStatus = statusFilter.length === 0 || statusFilter.includes(app.status);
    const matchesLanguage = languageFilter.length === 0 || (app.languages && (app.languages as LanguageEntry[]).some((l) => languageFilter.includes(l.language)));
    const matchesGender = genderFilter.length === 0 || genderFilter.includes(app.gender);
    const matchesSmoking = smokingFilter.length === 0 || smokingFilter.includes(app.smoking);
    const matchesQualification = qualificationFilter.length === 0 || (app.qualifications && app.qualifications.some((q) => qualificationFilter.includes(q)));
    return matchesSearch && matchesCity && matchesService && matchesStatus && matchesLanguage && matchesGender && matchesSmoking && matchesQualification;
  });

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;
  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 pt-28 pb-16">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Yönetici Paneli</h1>
          <div className="flex gap-4">
            <Input placeholder="Ara..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-64" />
            <Button variant="outline" onClick={handleLogout} className="gap-2"><LogOut className="w-4 h-4" />Çıkış</Button>
          </div>
        </div>

        <div className="bg-card rounded-xl border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fotoğraf</TableHead>
                <TableHead>Ad Soyad</TableHead>
                <TableHead>Şehir</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead>İşlemler</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredApplications.map((app) => (
                <TableRow key={app.id}>
                  <TableCell>
                    {signedUrls[app.id] ? <img src={signedUrls[app.id]} className="w-10 h-10 rounded-full object-cover" /> : <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">{app.first_name[0]}</div>}
                  </TableCell>
                  <TableCell>{app.first_name} {app.last_name}</TableCell>
                  <TableCell>{app.city}</TableCell>
                  <TableCell><Badge className={statusColors[app.status]}>{statusLabels[app.status]}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="icon" variant="ghost" onClick={() => startEditing(app)}><Edit className="w-4 h-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => setDeletingApp(app)}><Trash2 className="w-4 h-4 text-red-600" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={!!editingApp} onOpenChange={() => setEditingApp(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Düzenle</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="flex flex-col items-center">
              <div className="relative">
                {photoPreview ? <img src={photoPreview} className="w-24 h-24 rounded-full object-cover" /> : <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center">{editForm.first_name[0]}</div>}
                <Button size="icon" variant="secondary" className="absolute bottom-0 right-0 rounded-full" onClick={() => fileInputRef.current?.click()}><Upload className="w-4 h-4" /></Button>
                <input ref={fileInputRef} type="file" className="hidden" onChange={handlePhotoChange} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input placeholder="Ad" value={editForm.first_name} onChange={(e) => setEditForm({...editForm, first_name: e.target.value})} />
              <Input placeholder="Soyad" value={editForm.last_name} onChange={(e) => setEditForm({...editForm, last_name: e.target.value})} />
            </div>
            <Input type="date" value={editForm.birth_date} onChange={(e) => setEditForm({...editForm, birth_date: e.target.value})} />
            <Input placeholder="Şehir" value={editForm.city} onChange={(e) => setEditForm({...editForm, city: e.target.value})} />
            <Input placeholder="Telefon" value={editForm.phone} onChange={(e) => setEditForm({...editForm, phone: e.target.value})} />
            <div className="space-y-2">
               <Label>Hizmet Türleri</Label>
               <div className="grid grid-cols-1 gap-1">
                 {Object.entries(workTypeLabels).map(([key, label]) => (
                   <div key={key} className="flex items-center gap-2">
                     <Checkbox id={key} checked={editForm.work_types[key as WorkType]} onCheckedChange={(c) => setEditForm({...editForm, work_types: {...editForm.work_types, [key]: !!c}})} />
                     <Label htmlFor={key} className="text-sm font-normal">{label}</Label>
                   </div>
                 ))}
               </div>
            </div>
            <div className="space-y-2">
              <Label>Yönetici Notu</Label>
              <textarea value={editForm.notes} onChange={(e) => setEditForm({...editForm, notes: e.target.value})} className="w-full border rounded p-2 text-sm min-h-[80px]" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingApp(null)}>İptal</Button>
            <Button onClick={saveEdit} disabled={uploadingPhoto}>{uploadingPhoto ? <Loader2 className="animate-spin w-4 h-4" /> : "Kaydet"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Footer />
    </div>
  );
};

export default Admin;