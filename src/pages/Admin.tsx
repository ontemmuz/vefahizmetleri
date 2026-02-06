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
  HeadingLevel,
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
  
  // Auth state
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  
  const [applications, setApplications] = useState<Application[]>([]);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [deletingApp, setDeletingApp] = useState<Application | null>(null);
  
  // Column filters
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

  // Check auth on mount
  useEffect(() => {
    let mounted = true;
    
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          window.location.href = "/login";
          return;
        }

        // Check if user has admin role
        const { data: roleData, error } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .eq("role", "admin")
          .maybeSingle();

        if (error) {
          if (import.meta.env.DEV) console.error("Error checking admin role:", error);
          if (mounted) {
            toast({
              title: "Hata",
              description: "Yetki kontrolü yapılırken bir hata oluştu.",
              variant: "destructive",
            });
          }
          // Sign out and redirect to login
          await supabase.auth.signOut();
          window.location.href = "/login";
          return;
        }

        if (!roleData) {
          // User exists but has no admin role - could be deleted user or unauthorized
          // Sign out and redirect to login
          await supabase.auth.signOut();
          if (mounted) {
            toast({
              title: "Yetkisiz Erişim",
              description: "Yönetici yetkisi bulunamadı. Lütfen tekrar giriş yapın.",
              variant: "destructive",
            });
          }
          window.location.href = "/login";
          return;
        }

        if (mounted) {
          setIsAdmin(true);
          setAuthLoading(false);
        }
      } catch (error) {
        if (import.meta.env.DEV) console.error("Error:", error);
        await supabase.auth.signOut();
        window.location.href = "/login";
      }
    };

    checkAuth();
    
    return () => {
      mounted = false;
    };
  }, [toast]);

  // Get unique cities from applications
  const uniqueCities = useMemo(() => {
    const cities = [...new Set(applications.map((app) => app.city.trim()))];
    return cities.sort((a, b) => a.localeCompare(b, "tr"));
  }, [applications]);

  // Get unique languages from applications
  const uniqueLanguages = useMemo(() => {
    const langs = new Set<string>();
    applications.forEach((app) => {
      if (app.languages) {
        (app.languages as LanguageEntry[]).forEach((l) => langs.add(l.language));
      }
    });
    return [...langs].sort((a, b) => a.localeCompare(b, "tr"));
  }, [applications]);

  // Get all work types
  const allWorkTypes: WorkType[] = [
    "child_care",
    "mother_care",
    "father_care",
    "hospital_companion",
    "apartment_cleaning",
    "office_cleaning",
    "post_construction_cleaning",
  ];

  // Get all statuses
  const allStatuses: ApplicationStatus[] = [
    "pending",
    "rejected",
    "active",
    "inactive",
  ];

  // Get all genders
  const allGenders: Gender[] = ["female", "male"];

  // Get all smoking statuses
  const allSmokingStatuses: SmokingStatus[] = ["non_smoker", "smoker"];

  // Get all qualifications
  const allQualifications: Qualification[] = [
    "chess", "swimming", "yoga", "violin", "guitar", "piano", "flute", "baglama",
    "cello", "saxophone", "clarinet", "drums", "electric_guitar", "trumpet", "violoncello"
  ];

  useEffect(() => {
    if (isAdmin) {
      fetchApplications();
    }
  }, [isAdmin]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const getSignedUrl = async (photoUrl: string): Promise<string | null> => {
    if (!photoUrl) return null;
    
    // Handle both formats:
    // 1. Old format (full URL): https://xxx.supabase.co/storage/v1/object/public/profile-photos/filename.jpg
    // 2. New format (filename only): filename.jpg
    let filePath = photoUrl;
    
    // Check if it's a full URL and extract the filename
    const match = photoUrl.match(/profile-photos\/([^?]+)/);
    if (match) {
      filePath = match[1];
    }
    
    const { data, error } = await supabase.storage
      .from("profile-photos")
      .createSignedUrl(filePath, 3600); // 1 hour expiry
    
    if (error) {
      if (import.meta.env.DEV) console.error("Error creating signed URL:", error);
      return null;
    }
    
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
      
      // Fetch signed URLs for all photos
      if (data) {
        const urls: Record<string, string> = {};
        await Promise.all(
          data.map(async (app) => {
            if (app.photo_url) {
              const signedUrl = await getSignedUrl(app.photo_url);
              if (signedUrl) {
                urls[app.id] = signedUrl;
              }
            }
          })
        );
        setSignedUrls(urls);
      }
    } catch (error) {
      if (import.meta.env.DEV) console.error("Error fetching applications:", error);
      toast({
        title: "Hata",
        description: "Başvurular yüklenirken bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, status: ApplicationStatus) => {
    try {
      const { error } = await supabase
        .from("applications")
        .update({ status })
        .eq("id", id);

      if (error) throw error;

      setApplications((prev) =>
        prev.map((app) => (app.id === id ? { ...app, status } : app))
      );

      toast({
        title: "Başarılı",
        description: `Durum "${statusLabels[status]}" olarak güncellendi.`,
      });
    } catch (error) {
      if (import.meta.env.DEV) console.error("Error updating status:", error);
      toast({
        title: "Hata",
        description: "Durum güncellenirken bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  const deleteApplication = async () => {
    if (!deletingApp) return;

    try {
      // Delete photo from storage if exists
      if (deletingApp.photo_url) {
        // Handle both formats:
        // 1. Old format (full URL): https://xxx.supabase.co/storage/v1/object/public/profile-photos/filename.jpg
        // 2. New format (filename only): filename.jpg
        let filePath = deletingApp.photo_url;
        const match = deletingApp.photo_url.match(/profile-photos\/([^?]+)/);
        if (match) {
          filePath = match[1];
        }
        await supabase.storage.from("profile-photos").remove([filePath]);
      }

      const { error } = await supabase
        .from("applications")
        .delete()
        .eq("id", deletingApp.id);

      if (error) throw error;

      setApplications((prev) =>
        prev.filter((app) => app.id !== deletingApp.id)
      );

      toast({
        title: "Başarılı",
        description: "Başvuru silindi.",
      });
    } catch (error) {
      if (import.meta.env.DEV) console.error("Error deleting application:", error);
      toast({
        title: "Hata",
        description: "Başvuru silinirken bir hata oluştu.",
        variant: "destructive",
      });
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
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadPhoto = async (file: File, applicationId: string): Promise<string | null> => {
    // Use secure edge function for upload (rate-limited and validated)
    const formDataFile = new FormData();
    formDataFile.append('file', file);

    const { data, error } = await supabase.functions.invoke('upload-photo', {
      body: formDataFile,
    });

    if (error) {
      if (import.meta.env.DEV) console.error("Error uploading photo:", error);
      return null;
    }

    if (data?.error) {
      if (import.meta.env.DEV) console.error("Upload error:", data.error);
      toast({
        title: "Fotoğraf yükleme hatası",
        description: data.error,
        variant: "destructive",
      });
      return null;
    }

    // Return only the filename (not full URL)
    return data.fileName;
  };

  const saveEdit = async () => {
    if (!editingApp) return;

    setUploadingPhoto(true);

    try {
      let photoUrl = editForm.photo_url;

      // Upload new photo if selected
      if (newPhoto) {
        // Delete old photo if exists
        if (editingApp.photo_url) {
          // Handle both formats:
          // 1. Old format (full URL): https://xxx.supabase.co/storage/v1/object/public/profile-photos/filename.jpg
          // 2. New format (filename only): filename.jpg
          let filePath = editingApp.photo_url;
          const match = editingApp.photo_url.match(/profile-photos\/([^?]+)/);
          if (match) {
            filePath = match[1];
          }
          await supabase.storage.from("profile-photos").remove([filePath]);
        }

        const newPhotoUrl = await uploadPhoto(newPhoto, editingApp.id);
        if (newPhotoUrl) {
          photoUrl = newPhotoUrl;
        }
      }

      const workTypes = Object.entries(editForm.work_types)
        .filter(([_, selected]) => selected)
        .map(([type]) => type as WorkType);

      const workSchedules = Object.entries(editForm.work_schedules)
        .filter(([_, selected]) => selected)
        .map(([schedule]) => schedule as WorkSchedule);

      const qualifications = Object.entries(editForm.qualifications)
        .filter(([_, selected]) => selected)
        .map(([qualification]) => qualification as Qualification);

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

      // Refresh signed URL if photo was updated
      if (photoUrl && photoUrl !== editingApp.photo_url) {
        const signedUrl = await getSignedUrl(photoUrl);
        if (signedUrl) {
          setSignedUrls((prev) => ({ ...prev, [editingApp.id]: signedUrl }));
        }
      }

      setApplications((prev) =>
        prev.map((app) =>
          app.id === editingApp.id
            ? {
                ...app,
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
                languages: editForm.languages,
                photo_url: photoUrl,
                notes: editForm.notes || null,
                detail: editForm.detail || null,
              }
            : app
        )
      );

      toast({
        title: "Başarılı",
        description: "Başvuru güncellendi.",
      });

      setEditingApp(null);
      setNewPhoto(null);
      setPhotoPreview(null);
    } catch (error) {
      if (import.meta.env.DEV) console.error("Error updating application:", error);
      toast({
        title: "Hata",
        description: "Başvuru güncellenirken bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const exportToExcel = async () => {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Başvurular");
      
      // Define columns
      worksheet.columns = [
        { header: "Ad", key: "firstName", width: 15 },
        { header: "Soyad", key: "lastName", width: 15 },
        { header: "Doğum Tarihi", key: "birthDate", width: 15 },
        { header: "Cinsiyet", key: "gender", width: 12 },
        { header: "Sigara", key: "smoking", width: 15 },
        { header: "Şehir", key: "city", width: 15 },
        { header: "Telefon", key: "phone", width: 18 },
        { header: "Hizmetler", key: "services", width: 40 },
        { header: "Çalışma Zamanı", key: "schedules", width: 35 },
        { header: "Dil", key: "languages", width: 30 },
        { header: "Durum", key: "status", width: 12 },
        { header: "Başvuru Tarihi", key: "applicationDate", width: 15 },
      ];
      
      // Style header row
      worksheet.getRow(1).font = { bold: true };
      worksheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE0E7FF" },
      };
      
      // Add data rows
      filteredApplications.forEach((app) => {
        worksheet.addRow({
          firstName: app.first_name,
          lastName: app.last_name,
          birthDate: new Date(app.birth_date).toLocaleDateString("tr-TR"),
          gender: app.gender ? genderLabels[app.gender] : "",
          smoking: app.smoking ? smokingLabels[app.smoking] : "",
          city: app.city,
          phone: app.phone,
          services: app.work_types.map((wt) => workTypeLabels[wt]).join(", "),
          schedules: (app.work_schedules || []).map((ws) => workScheduleLabels[ws]).join(", "),
          languages: app.languages 
            ? (app.languages as LanguageEntry[]).map((l) => `${l.language}-${l.level}`).join(", ")
            : "",
          status: statusLabels[app.status],
          applicationDate: new Date(app.created_at).toLocaleDateString("tr-TR"),
        });
      });
      
      // Generate and download file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      saveAs(blob, "basvurular.xlsx");

      toast({
        title: "Başarılı",
        description: "Excel dosyası indirildi.",
      });
    } catch (error) {
      if (import.meta.env.DEV) console.error("Error exporting to Excel:", error);
      toast({
        title: "Hata",
        description: "Excel dosyası oluşturulurken bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  const exportActiveWorkersToWord = async () => {
    const activeWorkers = filteredApplications.filter(
      (app) => app.status === "active"
    );

    if (activeWorkers.length === 0) {
      toast({
        title: "Uyarı",
        description: "Aktif çalışan bulunmamaktadır.",
        variant: "destructive",
      });
      return;
    }

    try {
      const currentDate = new Date().toLocaleDateString("tr-TR", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });

      // Helper function to create a worker card cell
      const createWorkerCell = async (worker: Application, index: number): Promise<DocxTableCell> => {
        const age = new Date().getFullYear() - new Date(worker.birth_date).getFullYear();
        const maskedLastName = worker.last_name.charAt(0) + ".";
        const genderText = worker.gender ? genderLabels[worker.gender] : "";
        const languagesText = worker.languages 
          ? (worker.languages as LanguageEntry[]).map((l) => l.language).join(", ")
          : "";

        const cellChildren: Paragraph[] = [];

        // Photo
        if (worker.photo_url && signedUrls[worker.id]) {
          try {
            const response = await fetch(signedUrls[worker.id]);
            const blob = await response.blob();
            const arrayBuffer = await blob.arrayBuffer();
            const uint8Array = new Uint8Array(arrayBuffer);

            cellChildren.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 100 },
                children: [
                  new ImageRun({
                    data: uint8Array,
                    transformation: {
                      width: 100,
                      height: 100,
                    },
                    type: "jpg",
                  }),
                ],
              })
            );
          } catch (err) {
            console.error("Error loading photo:", err);
          }
        }

        // Name with masked surname
        cellChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 50 },
            children: [
              new TextRun({
                text: `${worker.first_name} ${maskedLastName}`,
                bold: true,
                size: 24,
                color: "1F2937",
              }),
            ],
          })
        );

        // Age and Gender
        cellChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 50 },
            children: [
              new TextRun({
                text: `${age} yaşında${genderText ? `, ${genderText}` : ""}`,
                size: 20,
                color: "4B5563",
              }),
            ],
          })
        );

        // City
        cellChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 50 },
            children: [
              new TextRun({
                text: worker.city,
                size: 20,
                color: "4B5563",
              }),
            ],
          })
        );

        // Languages (if any)
        if (languagesText) {
          cellChildren.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 50 },
              children: [
                new TextRun({
                  text: `Dil: ${languagesText}`,
                  size: 18,
                  color: "6B7280",
                }),
              ],
            })
          );
        }

        // Work types
        cellChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 50 },
            children: [
              new TextRun({
                text: worker.work_types.map((wt) => workTypeLabels[wt]).join(", "),
                size: 18,
                color: "6B7280",
              }),
            ],
          })
        );

        // Work schedules (if any)
        if (worker.work_schedules && worker.work_schedules.length > 0) {
          cellChildren.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 100 },
              children: [
                new TextRun({
                  text: `Zaman: ${worker.work_schedules.map((ws) => workScheduleLabels[ws]).join(", ")}`,
                  size: 18,
                  color: "6B7280",
                }),
              ],
            })
          );
        }

        return new DocxTableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.TOP,
          margins: {
            top: 200,
            bottom: 200,
            left: 150,
            right: 150,
          },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 4, color: "E5E7EB" },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "E5E7EB" },
            left: { style: BorderStyle.SINGLE, size: 4, color: "E5E7EB" },
            right: { style: BorderStyle.SINGLE, size: 4, color: "E5E7EB" },
          },
          children: cellChildren,
        });
      };

      // Create empty cell for odd number of workers
      const createEmptyCell = (): DocxTableCell => {
        return new DocxTableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.TOP,
          borders: {
            top: { style: BorderStyle.NONE },
            bottom: { style: BorderStyle.NONE },
            left: { style: BorderStyle.NONE },
            right: { style: BorderStyle.NONE },
          },
          children: [new Paragraph({ children: [] })],
        });
      };

      // Create rows with 2 workers each
      const workerRows: DocxTableRow[] = [];
      for (let i = 0; i < activeWorkers.length; i += 2) {
        const leftCell = await createWorkerCell(activeWorkers[i], i);
        const rightCell = i + 1 < activeWorkers.length 
          ? await createWorkerCell(activeWorkers[i + 1], i + 1)
          : createEmptyCell();

        workerRows.push(
          new DocxTableRow({
            children: [leftCell, rightCell],
          })
        );
      }

      // Create workers table
      const workersTable = new DocxTable({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: { style: BorderStyle.NONE },
          bottom: { style: BorderStyle.NONE },
          left: { style: BorderStyle.NONE },
          right: { style: BorderStyle.NONE },
          insideHorizontal: { style: BorderStyle.NONE },
          insideVertical: { style: BorderStyle.NONE },
        },
        rows: workerRows,
      });

      const doc = new Document({
        sections: [
          {
            children: [
              // Header
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 200 },
                children: [
                  new TextRun({
                    text: "VEFA HİZMETLERİ",
                    bold: true,
                    size: 48,
                    color: "2563EB",
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 100 },
                children: [
                  new TextRun({
                    text: "ÇALIŞAN LİSTESİ",
                    bold: true,
                    size: 36,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 400 },
                children: [
                  new TextRun({
                    text: `Oluşturulma Tarihi: ${currentDate}`,
                    size: 22,
                    color: "666666",
                  }),
                ],
              }),
              // Divider
              new Paragraph({
                border: {
                  bottom: { style: BorderStyle.SINGLE, size: 6, color: "2563EB" },
                },
                spacing: { after: 300 },
                children: [],
              }),
              // Workers table (2 per row)
              workersTable,
              // Footer divider
              new Paragraph({
                spacing: { before: 600 },
                border: {
                  bottom: { style: BorderStyle.SINGLE, size: 6, color: "2563EB" },
                },
                children: [],
              }),
              // Contact info
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 300, after: 100 },
                children: [
                  new TextRun({
                    text: "İLETİŞİM",
                    bold: true,
                    size: 28,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 50 },
                children: [
                  new TextRun({
                    text: "Telefon: 0 533 543 32 11",
                    size: 22,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 50 },
                children: [
                  new TextRun({
                    text: "E-posta: bilgi@vefahizmetleri.com",
                    size: 22,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 50 },
                children: [
                  new TextRun({
                    text: "Adres: 604/1 Sokak. No:21 41650 Gölcük / Kocaeli",
                    size: 22,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 200 },
                children: [
                  new TextRun({
                    text: "www.vefahizmetleri.com",
                    size: 22,
                    color: "2563EB",
                  }),
                ],
              }),
            ],
          },
        ],
      });

      const blob = await Packer.toBlob(doc);
      saveAs(blob, "Vefa Hizmetleri - Çalışan Listesi.docx");

      toast({
        title: "Başarılı",
        description: `${activeWorkers.length} çalışan Word dosyası olarak indirildi.`,
      });
    } catch (error) {
      console.error("Error exporting to Word:", error);
      toast({
        title: "Hata",
        description: "Word dosyası oluşturulurken bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  const clearAllFilters = () => {
    setCityFilter([]);
    setServiceFilter([]);
    setStatusFilter([]);
    setLanguageFilter([]);
    setGenderFilter([]);
    setSmokingFilter([]);
    setQualificationFilter([]);
  };

  const hasActiveFilters = cityFilter.length > 0 || serviceFilter.length > 0 || statusFilter.length > 0 || languageFilter.length > 0 || genderFilter.length > 0 || smokingFilter.length > 0 || qualificationFilter.length > 0;

  const filteredApplications = applications.filter((app) => {
    const matchesSearch =
      app.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.phone.includes(searchTerm);
    
    const matchesCity = cityFilter.length === 0 || cityFilter.includes(app.city.trim());
    const matchesService = serviceFilter.length === 0 || app.work_types.some((wt) => serviceFilter.includes(wt));
    const matchesStatus = statusFilter.length === 0 || statusFilter.includes(app.status);
    const matchesLanguage = languageFilter.length === 0 || 
      (app.languages && (app.languages as LanguageEntry[]).some((l) => languageFilter.includes(l.language)));
    const matchesGender = genderFilter.length === 0 || genderFilter.includes(app.gender);
    const matchesSmoking = smokingFilter.length === 0 || smokingFilter.includes(app.smoking);
    const matchesQualification = qualificationFilter.length === 0 || 
      (app.qualifications && app.qualifications.some((q) => qualificationFilter.includes(q)));

    return matchesSearch && matchesCity && matchesService && matchesStatus && matchesLanguage && matchesGender && matchesSmoking && matchesQualification;
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container mx-auto px-4 pt-28 pb-16">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Yönetici Paneli</h1>
            <p className="text-muted-foreground mt-1">
              Başvuruları görüntüle ve yönet
            </p>
          </div>
          <div className="flex items-center gap-4 flex-wrap">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 w-64"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Download className="w-4 h-4" />
                  Dışa Aktar
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuCheckboxItem
                  checked={false}
                  onCheckedChange={() => exportToExcel()}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Excel'e Aktar
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={false}
                  onCheckedChange={() => exportActiveWorkersToWord()}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Aktif Çalışanları Word'e Aktar
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" onClick={handleLogout} className="gap-2">
              <LogOut className="w-4 h-4" />
              Çıkış
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-card rounded-xl p-4 border border-border">
            <p className="text-sm text-muted-foreground">Toplam</p>
            <p className="text-2xl font-bold">{applications.length}</p>
          </div>
          <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
            <p className="text-sm text-yellow-700">Beklemede</p>
            <p className="text-2xl font-bold text-yellow-800">
              {applications.filter((a) => a.status === "pending").length}
            </p>
          </div>
          <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
            <p className="text-sm text-blue-700">Aktif</p>
            <p className="text-2xl font-bold text-blue-800">
              {applications.filter((a) => a.status === "active").length}
            </p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
            <p className="text-sm text-gray-700">Pasif</p>
            <p className="text-2xl font-bold text-gray-800">
              {applications.filter((a) => a.status === "inactive").length}
            </p>
          </div>
          <div className="bg-red-50 rounded-xl p-4 border border-red-200">
            <p className="text-sm text-red-700">Reddedilen</p>
            <p className="text-2xl font-bold text-red-800">
              {applications.filter((a) => a.status === "rejected").length}
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-sm text-muted-foreground">Aktif filtreler:</span>
            {cityFilter.map((city) => (
              <Badge key={city} variant="secondary" className="gap-1">
                {city}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() => setCityFilter(cityFilter.filter((c) => c !== city))}
                />
              </Badge>
            ))}
            {serviceFilter.map((service) => (
              <Badge key={service} variant="secondary" className="gap-1">
                {workTypeLabels[service]}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() =>
                    setServiceFilter(serviceFilter.filter((s) => s !== service))
                  }
                />
              </Badge>
            ))}
            {statusFilter.map((status) => (
              <Badge key={status} variant="secondary" className="gap-1">
                {statusLabels[status]}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() =>
                    setStatusFilter(statusFilter.filter((s) => s !== status))
                  }
                />
              </Badge>
            ))}
            {languageFilter.map((lang) => (
              <Badge key={lang} variant="secondary" className="gap-1">
                {lang}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() =>
                    setLanguageFilter(languageFilter.filter((l) => l !== lang))
                  }
                />
              </Badge>
            ))}
            {genderFilter.map((gender) => (
              <Badge key={gender} variant="secondary" className="gap-1">
                {genderLabels[gender]}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() =>
                    setGenderFilter(genderFilter.filter((g) => g !== gender))
                  }
                />
              </Badge>
            ))}
            {smokingFilter.map((smoking) => (
              <Badge key={smoking} variant="secondary" className="gap-1">
                {smokingLabels[smoking]}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() =>
                    setSmokingFilter(smokingFilter.filter((s) => s !== smoking))
                  }
                />
              </Badge>
            ))}
            {qualificationFilter.map((qualification) => (
              <Badge key={qualification} variant="secondary" className="gap-1">
                {qualificationLabels[qualification]}
                <X
                  className="w-3 h-3 cursor-pointer"
                  onClick={() =>
                    setQualificationFilter(qualificationFilter.filter((q) => q !== qualification))
                  }
                />
              </Badge>
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="text-xs"
            >
              Tümünü Temizle
            </Button>
          </div>
        )}

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fotoğraf</TableHead>
                    <TableHead>Ad Soyad</TableHead>
                    <TableHead>Doğum Tarihi</TableHead>
                    <TableHead>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`gap-1 -ml-3 ${
                              cityFilter.length > 0 ? "text-primary" : ""
                            }`}
                          >
                            Şehir
                            <Filter className="w-3 h-3" />
                            {cityFilter.length > 0 && (
                              <Badge variant="secondary" className="ml-1 text-xs">
                                {cityFilter.length}
                              </Badge>
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-56 max-h-80 overflow-y-auto">
                          {uniqueCities.map((city) => (
                            <DropdownMenuCheckboxItem
                              key={city}
                              checked={cityFilter.includes(city)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setCityFilter([...cityFilter, city]);
                                } else {
                                  setCityFilter(cityFilter.filter((c) => c !== city));
                                }
                              }}
                            >
                              {city}
                            </DropdownMenuCheckboxItem>
                          ))}
                          {cityFilter.length > 0 && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuCheckboxItem
                                checked={false}
                                onCheckedChange={() => setCityFilter([])}
                              >
                                Filtreyi Temizle
                              </DropdownMenuCheckboxItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableHead>
                    <TableHead>Telefon</TableHead>
                    <TableHead>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`gap-1 -ml-3 ${
                              serviceFilter.length > 0 ? "text-primary" : ""
                            }`}
                          >
                            Hizmetler
                            <Filter className="w-3 h-3" />
                            {serviceFilter.length > 0 && (
                              <Badge variant="secondary" className="ml-1 text-xs">
                                {serviceFilter.length}
                              </Badge>
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-56">
                          {allWorkTypes.map((wt) => (
                            <DropdownMenuCheckboxItem
                              key={wt}
                              checked={serviceFilter.includes(wt)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setServiceFilter([...serviceFilter, wt]);
                                } else {
                                  setServiceFilter(serviceFilter.filter((s) => s !== wt));
                                }
                              }}
                            >
                              {workTypeLabels[wt]}
                            </DropdownMenuCheckboxItem>
                          ))}
                          {serviceFilter.length > 0 && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuCheckboxItem
                                checked={false}
                                onCheckedChange={() => setServiceFilter([])}
                              >
                                Filtreyi Temizle
                              </DropdownMenuCheckboxItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableHead>
                    <TableHead>Çalışma Zamanı</TableHead>
                    <TableHead>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`gap-1 -ml-3 ${
                              languageFilter.length > 0 ? "text-primary" : ""
                            }`}
                          >
                            Dil
                            <Filter className="w-3 h-3" />
                            {languageFilter.length > 0 && (
                              <Badge variant="secondary" className="ml-1 text-xs">
                                {languageFilter.length}
                              </Badge>
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-56 max-h-80 overflow-y-auto">
                          {uniqueLanguages.map((lang) => (
                            <DropdownMenuCheckboxItem
                              key={lang}
                              checked={languageFilter.includes(lang)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setLanguageFilter([...languageFilter, lang]);
                                } else {
                                  setLanguageFilter(languageFilter.filter((l) => l !== lang));
                                }
                              }}
                            >
                              {lang}
                            </DropdownMenuCheckboxItem>
                          ))}
                          {languageFilter.length > 0 && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuCheckboxItem
                                checked={false}
                                onCheckedChange={() => setLanguageFilter([])}
                              >
                                Filtreyi Temizle
                              </DropdownMenuCheckboxItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableHead>
                    <TableHead>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`gap-1 -ml-3 ${
                              statusFilter.length > 0 ? "text-primary" : ""
                            }`}
                          >
                            Durum
                            <Filter className="w-3 h-3" />
                            {statusFilter.length > 0 && (
                              <Badge variant="secondary" className="ml-1 text-xs">
                                {statusFilter.length}
                              </Badge>
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-56">
                          {allStatuses.map((status) => (
                            <DropdownMenuCheckboxItem
                              key={status}
                              checked={statusFilter.includes(status)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setStatusFilter([...statusFilter, status]);
                                } else {
                                  setStatusFilter(statusFilter.filter((s) => s !== status));
                                }
                              }}
                            >
                              {statusLabels[status]}
                            </DropdownMenuCheckboxItem>
                          ))}
                          {statusFilter.length > 0 && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuCheckboxItem
                                checked={false}
                                onCheckedChange={() => setStatusFilter([])}
                              >
                                Filtreyi Temizle
                              </DropdownMenuCheckboxItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableHead>
                    <TableHead>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`gap-1 -ml-3 ${
                              genderFilter.length > 0 ? "text-primary" : ""
                            }`}
                          >
                            Cinsiyet
                            <Filter className="w-3 h-3" />
                            {genderFilter.length > 0 && (
                              <Badge variant="secondary" className="ml-1 text-xs">
                                {genderFilter.length}
                              </Badge>
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-56">
                          {allGenders.map((gender) => (
                            <DropdownMenuCheckboxItem
                              key={gender}
                              checked={genderFilter.includes(gender)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setGenderFilter([...genderFilter, gender]);
                                } else {
                                  setGenderFilter(genderFilter.filter((g) => g !== gender));
                                }
                              }}
                            >
                              {genderLabels[gender]}
                            </DropdownMenuCheckboxItem>
                          ))}
                          {genderFilter.length > 0 && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuCheckboxItem
                                checked={false}
                                onCheckedChange={() => setGenderFilter([])}
                              >
                                Filtreyi Temizle
                              </DropdownMenuCheckboxItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableHead>
                    <TableHead>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`gap-1 -ml-3 ${
                              smokingFilter.length > 0 ? "text-primary" : ""
                            }`}
                          >
                            Sigara
                            <Filter className="w-3 h-3" />
                            {smokingFilter.length > 0 && (
                              <Badge variant="secondary" className="ml-1 text-xs">
                                {smokingFilter.length}
                              </Badge>
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-56">
                          {allSmokingStatuses.map((status) => (
                            <DropdownMenuCheckboxItem
                              key={status}
                              checked={smokingFilter.includes(status)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSmokingFilter([...smokingFilter, status]);
                                } else {
                                  setSmokingFilter(smokingFilter.filter((s) => s !== status));
                                }
                              }}
                            >
                              {smokingLabels[status]}
                            </DropdownMenuCheckboxItem>
                          ))}
                          {smokingFilter.length > 0 && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuCheckboxItem
                                checked={false}
                                onCheckedChange={() => setSmokingFilter([])}
                              >
                                Filtreyi Temizle
                              </DropdownMenuCheckboxItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableHead>
                    <TableHead>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`gap-1 -ml-3 ${
                              qualificationFilter.length > 0 ? "text-primary" : ""
                            }`}
                          >
                            Nitelikler
                            <Filter className="w-3 h-3" />
                            {qualificationFilter.length > 0 && (
                              <Badge variant="secondary" className="ml-1 text-xs">
                                {qualificationFilter.length}
                              </Badge>
                            )}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-56 max-h-80 overflow-y-auto">
                          {allQualifications.map((qual) => (
                            <DropdownMenuCheckboxItem
                              key={qual}
                              checked={qualificationFilter.includes(qual)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setQualificationFilter([...qualificationFilter, qual]);
                                } else {
                                  setQualificationFilter(qualificationFilter.filter((q) => q !== qual));
                                }
                              }}
                            >
                              {qualificationLabels[qual]}
                            </DropdownMenuCheckboxItem>
                          ))}
                          {qualificationFilter.length > 0 && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuCheckboxItem
                                checked={false}
                                onCheckedChange={() => setQualificationFilter([])}
                              >
                                Filtreyi Temizle
                              </DropdownMenuCheckboxItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableHead>
                    <TableHead>KVKK</TableHead>
                    <TableHead>Bilgi</TableHead>
                    <TableHead>Detay</TableHead>
                    <TableHead>İşlemler</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredApplications.map((app) => (
                    <TableRow key={app.id}>
                      <TableCell>
                        {signedUrls[app.id] ? (
                          <img
                            src={signedUrls[app.id]}
                            alt={`${app.first_name} ${app.last_name}`}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                            <span className="text-lg font-medium text-muted-foreground">
                              {app.first_name[0]}
                            </span>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        {app.first_name} {app.last_name}
                      </TableCell>
                      <TableCell>
                        {new Date(app.birth_date).toLocaleDateString("tr-TR")}
                      </TableCell>
                      <TableCell>{app.city}</TableCell>
                      <TableCell>{app.phone}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {app.work_types.slice(0, 2).map((wt) => (
                            <Badge key={wt} variant="outline" className="text-xs">
                              {workTypeLabels[wt]}
                            </Badge>
                          ))}
                          {app.work_types.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{app.work_types.length - 2}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {app.work_schedules && app.work_schedules.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {app.work_schedules.slice(0, 2).map((ws) => (
                              <Badge key={ws} variant="outline" className="text-xs">
                                {workScheduleLabels[ws]}
                              </Badge>
                            ))}
                            {app.work_schedules.length > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{app.work_schedules.length - 2}
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {app.languages && (app.languages as LanguageEntry[]).length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {(app.languages as LanguageEntry[]).slice(0, 2).map((l, i) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                {l.language}-{l.level}
                              </Badge>
                            ))}
                            {(app.languages as LanguageEntry[]).length > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{(app.languages as LanguageEntry[]).length - 2}
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge className={statusColors[app.status]}>
                          {statusLabels[app.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {app.gender ? genderLabels[app.gender] : "-"}
                      </TableCell>
                      <TableCell>
                        {app.smoking ? smokingLabels[app.smoking] : "-"}
                      </TableCell>
                      <TableCell>
                        {app.qualifications && app.qualifications.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {app.qualifications.slice(0, 2).map((q) => (
                              <Badge key={q} variant="outline" className="text-xs">
                                {qualificationLabels[q]}
                              </Badge>
                            ))}
                            {app.qualifications.length > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{app.qualifications.length - 2}
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={app.kvkk_consent ? "default" : "destructive"} className="text-xs">
                          {app.kvkk_consent ? "Onaylandı" : "Onaylanmadı"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {app.notes ? (
                          <span className="text-sm max-w-[200px] truncate block" title={app.notes}>
                            {app.notes.length > 50 ? app.notes.slice(0, 50) + "..." : app.notes}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {app.detail ? (
                          <span className="text-sm max-w-[200px] truncate block" title={app.detail}>
                            {app.detail.length > 50 ? app.detail.slice(0, 50) + "..." : app.detail}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {app.status === "pending" && (
                            <>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => updateStatus(app.id, "active")}
                                title="Aktif Yap"
                              >
                                <CheckCircle className="w-4 h-4 text-green-600" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => updateStatus(app.id, "rejected")}
                                title="Reddet"
                              >
                                <XCircle className="w-4 h-4 text-red-600" />
                              </Button>
                            </>
                          )}
                          {app.status === "active" && (
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => updateStatus(app.id, "inactive")}
                              title="Pasif Yap"
                            >
                              <EyeOff className="w-4 h-4 text-gray-600" />
                            </Button>
                          )}
                          {app.status === "inactive" && (
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => updateStatus(app.id, "active")}
                              title="Aktif Yap"
                            >
                              <Eye className="w-4 h-4 text-blue-600" />
                            </Button>
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => startEditing(app)}
                            title="Düzenle"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setDeletingApp(app)}
                            title="Sil"
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingApp} onOpenChange={() => setEditingApp(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Başvuru Düzenle</DialogTitle>
            <DialogDescription>
              Başvuru bilgilerini güncelleyin
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Photo Upload */}
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="w-24 h-24 rounded-full object-cover border-2 border-border"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center">
                    <span className="text-2xl font-medium text-muted-foreground">
                      {editForm.first_name[0]}
                    </span>
                  </div>
                )}
                <Button
                  size="icon"
                  variant="secondary"
                  className="absolute bottom-0 right-0 rounded-full w-8 h-8"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-4 h-4" />
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Ad</Label>
                <Input
                  value={editForm.first_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, first_name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Soyad</Label>
                <Input
                  value={editForm.last_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, last_name: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Doğum Tarihi</Label>
              <Input
                type="date"
                value={editForm.birth_date}
                onChange={(e) =>
                  setEditForm({ ...editForm, birth_date: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Şehir</Label>
              <Input
                value={editForm.city}
                onChange={(e) =>
                  setEditForm({ ...editForm, city: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Telefon</Label>
              <Input
                value={editForm.phone}
                onChange={(e) =>
                  setEditForm({ ...editForm, phone: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Cinsiyet</Label>
              <div className="flex gap-4">
                {allGenders.map((gender) => (
                  <div key={gender} className="flex items-center gap-2">
                    <input
                      type="radio"
                      id={`gender-${gender}`}
                      name="gender"
                      checked={editForm.gender === gender}
                      onChange={() => setEditForm({ ...editForm, gender })}
                      className="h-4 w-4"
                    />
                    <label htmlFor={`gender-${gender}`} className="text-sm cursor-pointer">
                      {genderLabels[gender]}
                    </label>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Sigara Kullanımı</Label>
              <div className="flex gap-4">
                {allSmokingStatuses.map((status) => (
                  <div key={status} className="flex items-center gap-2">
                    <input
                      type="radio"
                      id={`smoking-${status}`}
                      name="smoking"
                      checked={editForm.smoking === status}
                      onChange={() => setEditForm({ ...editForm, smoking: status })}
                      className="h-4 w-4"
                    />
                    <label htmlFor={`smoking-${status}`} className="text-sm cursor-pointer">
                      {smokingLabels[status]}
                    </label>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Hizmet Türleri</Label>
              <div className="grid grid-cols-1 gap-2">
                {Object.entries(workTypeLabels).map(([key, label]) => (
                  <div key={key} className="flex items-center gap-2">
                    <Checkbox
                      id={key}
                      checked={editForm.work_types[key as WorkType]}
                      onCheckedChange={(checked) =>
                        setEditForm({
                          ...editForm,
                          work_types: {
                            ...editForm.work_types,
                            [key]: !!checked,
                          },
                        })
                      }
                    />
                    <label htmlFor={key} className="text-sm cursor-pointer">
                      {label}
                    </label>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Çalışma Zamanı</Label>
              <div className="grid grid-cols-1 gap-2">
                {Object.entries(workScheduleLabels).map(([key, label]) => (
                  <div key={key} className="flex items-center gap-2">
                    <Checkbox
                      id={`schedule-${key}`}
                      checked={editForm.work_schedules[key as WorkSchedule]}
                      onCheckedChange={(checked) =>
                        setEditForm({
                          ...editForm,
                          work_schedules: {
                            ...editForm.work_schedules,
                            [key]: !!checked,
                          },
                        })
                      }
                    />
                    <label htmlFor={`schedule-${key}`} className="text-sm cursor-pointer">
                      {label}
                    </label>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Nitelikler</Label>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(qualificationLabels).map(([key, label]) => (
                  <div key={key} className="flex items-center gap-2">
                    <Checkbox
                      id={`qual-${key}`}
                      checked={editForm.qualifications[key as Qualification]}
                      onCheckedChange={(checked) =>
                        setEditForm({
                          ...editForm,
                          qualifications: {
                            ...editForm.qualifications,
                            [key]: !!checked,
                          },
                        })
                      }
                    />
                    <label htmlFor={`qual-${key}`} className="text-sm cursor-pointer">
                      {label}
                    </label>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Yabancı Dil Bilgisi</Label>
              <div className="space-y-2">
                {editForm.languages.map((lang, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      placeholder="Dil"
                      value={lang.language}
                      onChange={(e) => {
                        const updated = [...editForm.languages];
                        updated[index] = { ...updated[index], language: e.target.value };
                        setEditForm({ ...editForm, languages: updated });
                      }}
                      className="flex-1"
                    />
                    <select
                      value={lang.level}
                      onChange={(e) => {
                        const updated = [...editForm.languages];
                        updated[index] = { ...updated[index], level: e.target.value };
                        setEditForm({ ...editForm, languages: updated });
                      }}
                      className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="Az">Az</option>
                      <option value="Orta">Orta</option>
                      <option value="İyi">İyi</option>
                      <option value="Çok İyi">Çok İyi</option>
                    </select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        const updated = editForm.languages.filter((_, i) => i !== index);
                        setEditForm({ ...editForm, languages: updated });
                      }}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {editForm.languages.length < 10 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditForm({
                        ...editForm,
                        languages: [...editForm.languages, { language: "", level: "Az" }],
                      });
                    }}
                  >
                    + Dil Ekle
                  </Button>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Bilgi (Yönetici Notu - Sadece Yönetici Görür)</Label>
              <textarea
                value={editForm.notes}
                onChange={(e) => {
                  const value = e.target.value.slice(0, 500);
                  setEditForm({ ...editForm, notes: value });
                }}
                placeholder="Bu kişi hakkında dahili notlarınızı buraya yazabilirsiniz... (max 500 karakter)"
                className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground text-right">
                {editForm.notes.length}/500
              </p>
            </div>
            <div className="space-y-2">
              <Label>Detay (Çalışan Profilinde Görünür)</Label>
              <textarea
                value={editForm.detail}
                onChange={(e) => {
                  const value = e.target.value.slice(0, 500);
                  setEditForm({ ...editForm, detail: value });
                }}
                placeholder="Çalışan profilinde gösterilecek detay bilgisi... (max 500 karakter)"
                className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground text-right">
                {editForm.detail.length}/500
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingApp(null)}>
              İptal
            </Button>
            <Button onClick={saveEdit} disabled={uploadingPhoto}>
              {uploadingPhoto ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Kaydediliyor...
                </>
              ) : (
                "Kaydet"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingApp} onOpenChange={() => setDeletingApp(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Başvuruyu Sil</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingApp?.first_name} {deletingApp?.last_name} adlı kişinin
              başvurusunu silmek istediğinizden emin misiniz? Bu işlem geri
              alınamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>İptal</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteApplication}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Sil
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Footer />
    </div>
  );
};

export default Admin;
