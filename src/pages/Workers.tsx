import { MapPin, Calendar, Phone, Baby, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";

// Mock data for workers
const workers = [
  {
    id: 1,
    name: "Ayşe Y*****",
    category: "Çocuk bakımı",
    city: "İstanbul",
    birthDate: "14.05.1985",
    image: null,
  },
  {
    id: 2,
    name: "Fatma K*****",
    category: "Anne bakımı",
    city: "Ankara",
    birthDate: "22.03.1978",
    image: null,
  },
  {
    id: 3,
    name: "Zeynep A*****",
    category: "Çocuk bakımı",
    city: "İzmir",
    birthDate: "08.11.1990",
    image: null,
  },
  {
    id: 4,
    name: "Hatice M*****",
    category: "Baba bakımı",
    city: "Bursa",
    birthDate: "15.07.1982",
    image: null,
  },
];

const getCategoryIcon = (category: string) => {
  if (category.toLowerCase().includes("çocuk")) return Baby;
  return Heart;
};

const Workers = () => {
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
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {workers.map((worker) => {
            const CategoryIcon = getCategoryIcon(worker.category);
            return (
              <Card
                key={worker.id}
                className="group overflow-hidden border-0 bg-card transition-all duration-300 hover:-translate-y-1"
                style={{ boxShadow: "var(--card-shadow)" }}
              >
                {/* Image */}
                <div className="aspect-square bg-muted relative overflow-hidden">
                  <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
                    <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center">
                      <span className="text-3xl font-bold text-primary">
                        {worker.name.charAt(0)}
                      </span>
                    </div>
                  </div>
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
                    {worker.name}
                  </h3>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CategoryIcon className="w-4 h-4 text-primary" />
                      <span>{worker.category}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="w-4 h-4 text-primary" />
                      <span>{worker.city}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4 text-primary" />
                      <span>{worker.birthDate}</span>
                    </div>
                  </div>

                  <Button className="w-full" variant="outline">
                    <Phone className="w-4 h-4 mr-2" />
                    İletişime Geç
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Empty state hint */}
        {workers.length === 0 && (
          <div className="text-center py-16">
            <p className="text-muted-foreground">Henüz kayıtlı çalışan bulunmamaktadır.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Workers;
