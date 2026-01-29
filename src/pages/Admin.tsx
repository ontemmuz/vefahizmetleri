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
import * as XLSX from "xlsx";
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
import { supabase } from "@/integrations/supabase/client";
import { useAdminCheck } from "@/hooks/useAdminCheck";

type ApplicationStatus = "pending" | "approved" | "rejected" | "active" | "inactive";
type WorkType = "child_care" | "mother_care" | "father_care" | "hospital_companion" | "apartment_cleaning" | "office_cleaning" | "post_construction_cleaning";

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
  work_types: WorkType[];
  photo_url: string | null;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
  languages: unknown;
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

const Admin = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAdmin, isLoading: authLoading } = useAdminCheck();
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
  
  const [editForm, setEditForm] = useState({
    first_name: "",
    last_name: "",
    city: "",
    phone: "",
    work_types: {
      child_care: false,
      mother_care: false,
      father_care: false,
      hospital_companion: false,
      apartment_cleaning: false,
      office_cleaning: false,
      post_construction_cleaning: false,
    },
    photo_url: null as string | null,
  });
  const [newPhoto, setNewPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    
    // Extract file path from the URL - handle both public URL and path formats
    // URL format: https://xxx.supabase.co/storage/v1/object/public/profile-photos/filename.jpg
    const match = photoUrl.match(/profile-photos\/([^?]+)/);
    if (!match) return photoUrl;
    
    const filePath = match[1];
    const { data, error } = await supabase.storage
      .from("profile-photos")
      .createSignedUrl(filePath, 3600); // 1 hour expiry
    
    if (error) {
      console.error("Error creating signed URL:", error);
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
      console.error("Error fetching applications:", error);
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
      console.error("Error updating status:", error);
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
      const { error } = await supabase
        .from("applications")
        .delete()
        .eq("id", deletingApp.id);

      if (error) throw error;

      setApplications((prev) => prev.filter((app) => app.id !== deletingApp.id));
      setDeletingApp(null);

      toast({
        title: "Başarılı",
        description: "Başvuru silindi.",
      });
    } catch (error) {
      console.error("Error deleting application:", error);
      toast({
        title: "Hata",
        description: "Başvuru silinirken bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  const openEditDialog = (app: Application) => {
    setEditingApp(app);
    setEditForm({
      first_name: app.first_name,
      last_name: app.last_name,
      city: app.city,
      phone: app.phone,
      work_types: {
        child_care: app.work_types.includes("child_care"),
        mother_care: app.work_types.includes("mother_care"),
        father_care: app.work_types.includes("father_care"),
        hospital_companion: app.work_types.includes("hospital_companion"),
        apartment_cleaning: app.work_types.includes("apartment_cleaning"),
        office_cleaning: app.work_types.includes("office_cleaning"),
        post_construction_cleaning: app.work_types.includes("post_construction_cleaning"),
      },
      photo_url: app.photo_url,
    });
    setNewPhoto(null);
    setPhotoPreview(null);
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

  const removeNewPhoto = () => {
    setNewPhoto(null);
    setPhotoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeExistingPhoto = () => {
    setEditForm({ ...editForm, photo_url: null });
  };

  const saveEdit = async () => {
    if (!editingApp) return;

    try {
      setUploadingPhoto(true);
      const selectedWorkTypes = (Object.entries(editForm.work_types)
        .filter(([_, selected]) => selected)
        .map(([type]) => type)) as WorkType[];

      let photoUrl = editForm.photo_url;

      // Upload new photo if selected
      if (newPhoto) {
        const fileExt = newPhoto.name.split(".").pop();
        const fileName = `${editingApp.id}-${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("profile-photos")
          .upload(fileName, newPhoto, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("profile-photos")
          .getPublicUrl(fileName);

        photoUrl = urlData.publicUrl;
      }

      const { error } = await supabase
        .from("applications")
        .update({
          first_name: editForm.first_name,
          last_name: editForm.last_name,
          city: editForm.city,
          phone: editForm.phone,
          work_types: selectedWorkTypes,
          photo_url: photoUrl,
        })
        .eq("id", editingApp.id);

      if (error) throw error;

      setApplications((prev) =>
        prev.map((app) =>
          app.id === editingApp.id
            ? {
                ...app,
                first_name: editForm.first_name,
                last_name: editForm.last_name,
                city: editForm.city,
                phone: editForm.phone,
                work_types: selectedWorkTypes,
                photo_url: photoUrl,
              }
            : app
        )
      );

      setEditingApp(null);
      setNewPhoto(null);
      setPhotoPreview(null);
      toast({
        title: "Başarılı",
        description: "Başvuru güncellendi.",
      });
    } catch (error) {
      console.error("Error updating application:", error);
      toast({
        title: "Hata",
        description: "Başvuru güncellenirken bir hata oluştu.",
        variant: "destructive",
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      // Text search filter
      const matchesSearch =
        app.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.phone.includes(searchTerm);

      // City filter
      const matchesCity =
        cityFilter.length === 0 || cityFilter.includes(app.city.trim());

      // Service filter (any match)
      const matchesService =
        serviceFilter.length === 0 ||
        app.work_types.some((type) => serviceFilter.includes(type));

      // Status filter
      const matchesStatus =
        statusFilter.length === 0 || statusFilter.includes(app.status);

      // Language filter
      const matchesLanguage =
        languageFilter.length === 0 ||
        (app.languages && (app.languages as LanguageEntry[]).some((l) => languageFilter.includes(l.language)));

      return matchesSearch && matchesCity && matchesService && matchesStatus && matchesLanguage;
    });
  }, [applications, searchTerm, cityFilter, serviceFilter, statusFilter, languageFilter]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("tr-TR");
  };

  const exportToExcel = () => {
    // Export filtered data, not all applications
    const exportData = filteredApplications.map((app) => ({
      "Ad": app.first_name,
      "Soyad": app.last_name,
      "Doğum Tarihi": formatDate(app.birth_date),
      "Şehir": app.city,
      "Telefon": app.phone,
      "Hizmet Türleri": app.work_types.map((t) => workTypeLabels[t]).join(", "),
      "Dil Bilgisi": app.languages ? (app.languages as LanguageEntry[]).map((l) => `${l.language}-${l.level}`).join(", ") : "",
      "Durum": statusLabels[app.status],
      "Başvuru Tarihi": formatDate(app.created_at),
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Başvurular");
    XLSX.writeFile(workbook, "başvuru listesi.xlsx");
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

  const exportToWord = async () => {
    try {
      // Only export active workers
      const activeWorkers = filteredApplications.filter((app) => app.status === "active");
      
      if (activeWorkers.length === 0) {
        toast({
          title: "Uyarı",
          description: "Dışa aktarılacak aktif çalışan bulunamadı.",
          variant: "destructive",
        });
        return;
      }

      // Fetch images for all workers with photos
      const workerImages: Record<string, Uint8Array> = {};
      
      for (const worker of activeWorkers) {
        const photoUrl = signedUrls[worker.id];
        if (photoUrl) {
          try {
            const response = await fetch(photoUrl);
            if (response.ok) {
              const blob = await response.blob();
              const arrayBuffer = await blob.arrayBuffer();
              workerImages[worker.id] = new Uint8Array(arrayBuffer);
            }
          } catch (error) {
            console.error("Error fetching image for worker:", worker.id, error);
          }
        }
      }

      const currentDate = new Date().toLocaleDateString("tr-TR");

      // Helper function to create worker cell content
      const createWorkerCellContent = (worker: Application) => {
        const lastName = worker.last_name.charAt(0) + ".";
        const age = calculateAge(worker.birth_date);
        const services = worker.work_types.map((t) => workTypeLabels[t]);
        const paragraphs: Paragraph[] = [];

        // Add photo if available
        if (workerImages[worker.id]) {
          paragraphs.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 150 },
              children: [
                new ImageRun({
                  data: workerImages[worker.id],
                  transformation: { width: 100, height: 100 },
                  type: "jpg",
                }),
              ],
            })
          );
        }

        // Name
        paragraphs.push(
          new Paragraph({
            spacing: { after: 80 },
            children: [
              new TextRun({ text: "ADI SOYADI: ", bold: true, size: 22 }),
              new TextRun({ text: `${worker.first_name} ${lastName}`, size: 22 }),
            ],
          })
        );

        // Age
        paragraphs.push(
          new Paragraph({
            spacing: { after: 80 },
            children: [
              new TextRun({ text: "YAŞ: ", bold: true, size: 22 }),
              new TextRun({ text: `${age}`, size: 22 }),
            ],
          })
        );

        // City
        paragraphs.push(
          new Paragraph({
            spacing: { after: 80 },
            children: [
              new TextRun({ text: "BÖLGE: ", bold: true, size: 22 }),
              new TextRun({ text: worker.city, size: 22 }),
            ],
          })
        );

        // Services header
        paragraphs.push(
          new Paragraph({
            spacing: { after: 50 },
            children: [
              new TextRun({ text: "HİZMET ALANLARI:", bold: true, size: 22 }),
            ],
          })
        );

        // Service items
        services.forEach((service) => {
          paragraphs.push(
            new Paragraph({
              spacing: { after: 30 },
              bullet: { level: 0 },
              children: [new TextRun({ text: service, size: 20 })],
            })
          );
        });

        return paragraphs;
      };

      // Create worker sections with 2 workers per row
      const workerSections: (Paragraph | DocxTable)[] = [];

      // Process workers in pairs
      for (let i = 0; i < activeWorkers.length; i += 2) {
        const worker1 = activeWorkers[i];
        const worker2 = activeWorkers[i + 1]; // May be undefined if odd number

        const row = new DocxTableRow({
          children: [
            // First worker cell
            new DocxTableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              margins: {
                top: 150,
                bottom: 150,
                left: 100,
                right: 100,
              },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 1, color: "DDDDDD" },
                bottom: { style: BorderStyle.SINGLE, size: 1, color: "DDDDDD" },
                left: { style: BorderStyle.SINGLE, size: 1, color: "DDDDDD" },
                right: { style: BorderStyle.SINGLE, size: 1, color: "DDDDDD" },
              },
              children: createWorkerCellContent(worker1),
            }),
            // Second worker cell (or empty)
            new DocxTableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.TOP,
              margins: {
                top: 150,
                bottom: 150,
                left: 100,
                right: 100,
              },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 1, color: "DDDDDD" },
                bottom: { style: BorderStyle.SINGLE, size: 1, color: "DDDDDD" },
                left: { style: BorderStyle.SINGLE, size: 1, color: "DDDDDD" },
                right: { style: BorderStyle.SINGLE, size: 1, color: "DDDDDD" },
              },
              children: worker2 
                ? createWorkerCellContent(worker2) 
                : [new Paragraph({ children: [] })],
            }),
          ],
        });

        const workerPairTable = new DocxTable({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [row],
        });

        // Add spacing between rows
        if (i > 0) {
          workerSections.push(
            new Paragraph({
              spacing: { before: 200 },
              children: [],
            })
          );
        }

        workerSections.push(workerPairTable);
      }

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
              // Workers
              ...workerSections,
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
                    text: "Telefon: +90 (212) 123 45 67",
                    size: 22,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 50 },
                children: [
                  new TextRun({
                    text: "E-posta: info@vefahizmetleri.com",
                    size: 22,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 50 },
                children: [
                  new TextRun({
                    text: "Adres: İstanbul, Türkiye",
                    size: 22,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 200 },
                children: [
                  new TextRun({
                    text: "www.vefahizmetleri.com",
                    bold: true,
                    size: 24,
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
  };

  const hasActiveFilters = cityFilter.length > 0 || serviceFilter.length > 0 || statusFilter.length > 0 || languageFilter.length > 0;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return null; // Will redirect via hook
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
            <Button variant="outline" onClick={exportToExcel}>
              <Download className="w-4 h-4 mr-2" />
              Excel {hasActiveFilters && `(${filteredApplications.length})`}
            </Button>
            <Button variant="outline" onClick={exportToWord}>
              <FileText className="w-4 h-4 mr-2" />
              Word {hasActiveFilters && `(${filteredApplications.filter(a => a.status === "active").length})`}
            </Button>
            {hasActiveFilters && (
              <Button variant="outline" onClick={clearAllFilters}>
                <X className="w-4 h-4 mr-2" />
                Filtreleri Temizle
              </Button>
            )}
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Çıkış
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Toplam", count: applications.length, color: "bg-primary" },
            { label: "Beklemede", count: applications.filter((a) => a.status === "pending").length, color: "bg-yellow-500" },
            { label: "Aktif", count: applications.filter((a) => a.status === "active").length, color: "bg-blue-500" },
            { label: "Pasif", count: applications.filter((a) => a.status === "inactive").length, color: "bg-gray-500" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-card rounded-xl p-4 border border-border"
            >
              <div className={`w-2 h-2 rounded-full ${stat.color} mb-2`} />
              <p className="text-2xl font-bold text-foreground">{stat.count}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fotoğraf</TableHead>
                  <TableHead>Ad Soyad</TableHead>
                  <TableHead>Doğum Tarihi</TableHead>
                  <TableHead>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 px-2 -ml-2 font-medium">
                          Şehir
                          <ChevronDown className="ml-1 h-4 w-4" />
                          {cityFilter.length > 0 && (
                            <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                              {cityFilter.length}
                            </Badge>
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-56 max-h-64 overflow-y-auto bg-popover">
                        <DropdownMenuCheckboxItem
                          checked={cityFilter.length === 0}
                          onCheckedChange={() => setCityFilter([])}
                        >
                          Tümü
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuSeparator />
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
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableHead>
                  <TableHead>Telefon</TableHead>
                  <TableHead>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 px-2 -ml-2 font-medium">
                          Hizmet
                          <ChevronDown className="ml-1 h-4 w-4" />
                          {serviceFilter.length > 0 && (
                            <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                              {serviceFilter.length}
                            </Badge>
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-64 bg-popover">
                        <DropdownMenuCheckboxItem
                          checked={serviceFilter.length === 0}
                          onCheckedChange={() => setServiceFilter([])}
                        >
                          Tümü
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuSeparator />
                        {allWorkTypes.map((type) => (
                          <DropdownMenuCheckboxItem
                            key={type}
                            checked={serviceFilter.includes(type)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setServiceFilter([...serviceFilter, type]);
                              } else {
                                setServiceFilter(serviceFilter.filter((t) => t !== type));
                              }
                            }}
                          >
                            {workTypeLabels[type]}
                          </DropdownMenuCheckboxItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableHead>
                  <TableHead>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 px-2 -ml-2 font-medium">
                          Dil
                          <ChevronDown className="ml-1 h-4 w-4" />
                          {languageFilter.length > 0 && (
                            <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                              {languageFilter.length}
                            </Badge>
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-56 max-h-64 overflow-y-auto bg-popover">
                        <DropdownMenuCheckboxItem
                          checked={languageFilter.length === 0}
                          onCheckedChange={() => setLanguageFilter([])}
                        >
                          Tümü
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuSeparator />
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
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableHead>
                  <TableHead>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 px-2 -ml-2 font-medium">
                          Durum
                          <ChevronDown className="ml-1 h-4 w-4" />
                          {statusFilter.length > 0 && (
                            <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                              {statusFilter.length}
                            </Badge>
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-48 bg-popover">
                        <DropdownMenuCheckboxItem
                          checked={statusFilter.length === 0}
                          onCheckedChange={() => setStatusFilter([])}
                        >
                          Tümü
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuSeparator />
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
                            <Badge className={`${statusColors[status]} mr-2`}>
                              {statusLabels[status]}
                            </Badge>
                          </DropdownMenuCheckboxItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableHead>
                  <TableHead>Tarih</TableHead>
                  <TableHead className="text-right">İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApplications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                      Başvuru bulunamadı.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredApplications.map((app) => (
                    <TableRow key={app.id}>
                      <TableCell>
                        <div className="w-10 h-10 rounded-full bg-muted overflow-hidden">
                          {(signedUrls[app.id] || app.photo_url) ? (
                            <img
                              src={signedUrls[app.id] || app.photo_url || ''}
                              alt={app.first_name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-sm font-medium text-muted-foreground">
                              {app.first_name.charAt(0)}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {app.first_name} {app.last_name}
                      </TableCell>
                      <TableCell>{formatDate(app.birth_date)}</TableCell>
                      <TableCell>{app.city}</TableCell>
                      <TableCell>{app.phone}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {app.work_types.map((type) => (
                            <Badge key={type} variant="secondary" className="text-xs">
                              {workTypeLabels[type]}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {app.languages && (app.languages as LanguageEntry[]).map((lang, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {lang.language}-{lang.level}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={statusColors[app.status]}>
                          {statusLabels[app.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(app.created_at)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          {/* Onay butonu: sadece pending durumundakiler için göster */}
                          {app.status === "pending" && (
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => updateStatus(app.id, "active")}
                              title="Onayla ve Aktif Yap"
                            >
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            </Button>
                          )}
                          {/* Reddet butonu: sadece pending durumundakiler için göster */}
                          {app.status === "pending" && (
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => updateStatus(app.id, "rejected")}
                              title="Reddet"
                            >
                              <XCircle className="w-4 h-4 text-red-600" />
                            </Button>
                          )}
                          {/* Aktif/Pasif butonu: sadece onaylanmış başvurular için göster */}
                          {(app.status === "approved" || app.status === "active" || app.status === "inactive") && (
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() =>
                                updateStatus(
                                  app.id,
                                  app.status === "active" ? "inactive" : "active"
                                )
                              }
                              title={app.status === "active" ? "Pasife Al" : "Aktif Yap"}
                            >
                              {app.status === "active" ? (
                                <EyeOff className="w-4 h-4 text-gray-600" />
                              ) : (
                                <Eye className="w-4 h-4 text-blue-600" />
                              )}
                            </Button>
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => openEditDialog(app)}
                            title="Düzenle"
                          >
                            <Edit className="w-4 h-4 text-primary" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setDeletingApp(app)}
                            title="Sil"
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingApp} onOpenChange={() => setEditingApp(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Başvuruyu Düzenle</DialogTitle>
            <DialogDescription>
              Başvuru bilgilerini güncelleyin.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-first-name">Ad</Label>
                <Input
                  id="edit-first-name"
                  value={editForm.first_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, first_name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-last-name">Soyad</Label>
                <Input
                  id="edit-last-name"
                  value={editForm.last_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, last_name: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-city">Şehir</Label>
              <Input
                id="edit-city"
                value={editForm.city}
                onChange={(e) =>
                  setEditForm({ ...editForm, city: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-phone">Telefon</Label>
              <Input
                id="edit-phone"
                value={editForm.phone}
                onChange={(e) =>
                  setEditForm({ ...editForm, phone: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Hizmet Türleri</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["child_care", "mother_care", "father_care", "hospital_companion", "apartment_cleaning", "office_cleaning", "post_construction_cleaning"] as WorkType[]).map(
                  (type) => (
                    <label
                      key={type}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Checkbox
                        checked={editForm.work_types[type]}
                        onCheckedChange={(checked) =>
                          setEditForm({
                            ...editForm,
                            work_types: {
                              ...editForm.work_types,
                              [type]: !!checked,
                            },
                          })
                        }
                      />
                      <span className="text-sm">{workTypeLabels[type]}</span>
                    </label>
                  )
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Fotoğraf</Label>
              <div className="flex items-start gap-4">
                {/* Current/New Photo Preview */}
                <div className="w-20 h-20 rounded-lg bg-muted overflow-hidden relative shrink-0">
                  {photoPreview ? (
                    <>
                      <img
                        src={photoPreview}
                        alt="Yeni fotoğraf"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={removeNewPhoto}
                        className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : editForm.photo_url ? (
                    <>
                      <img
                        src={editForm.photo_url}
                        alt="Mevcut fotoğraf"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={removeExistingPhoto}
                        className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <Upload className="w-6 h-6" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                    id="edit-photo-input"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Fotoğraf Değiştir
                  </Button>
                  <p className="text-xs text-muted-foreground mt-1">
                    JPG, PNG veya WebP formatında
                  </p>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingApp(null)} disabled={uploadingPhoto}>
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
              Bu başvuruyu silmek istediğinizden emin misiniz? Bu işlem geri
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
    </div>
  );
};

export default Admin;
