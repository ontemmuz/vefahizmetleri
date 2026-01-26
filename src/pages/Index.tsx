import { Briefcase, Users, Heart, Shield, Clock, Star } from "lucide-react";
import HeroCard from "@/components/HeroCard";
import Navbar from "@/components/Navbar";

const Index = () => {
  const features = [
    {
      icon: Shield,
      title: "Güvenilir Profiller",
      description: "Tüm bakıcılar referans kontrolünden geçer",
    },
    {
      icon: Clock,
      title: "Hızlı Eşleşme",
      description: "İhtiyacınıza uygun bakıcıyı anında bulun",
    },
    {
      icon: Star,
      title: "Kaliteli Hizmet",
      description: "Deneyimli ve profesyonel bakıcılar",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-primary/10 blur-3xl" />
        </div>

        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Heart className="w-4 h-4" />
              Türkiye'nin En Güvenilir Bakıcı Platformu
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6 leading-tight">
              Bakıcı<span className="text-primary">Merkezi</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
              Güvenilir bakıcılar ve bakıcı arayanlar için buluşma noktası.
              <br className="hidden md:block" />
              İhtiyacınıza uygun çözümü bugün bulun.
            </p>
          </div>

          {/* CTA Cards */}
          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <HeroCard
              icon={Briefcase}
              title="İş Arıyorum"
              description="Profilinizi oluşturun, deneyimlerinizi paylaşın ve size uygun iş fırsatlarını bekleyin."
              buttonText="Başvuru Oluştur"
              to="/apply"
              variant="primary"
            />
            <HeroCard
              icon={Users}
              title="Bakıcı Arıyorum"
              description="Onaylanmış aday profillerini inceleyin ve ihtiyacınıza en uygun çalışanı hemen bulun."
              buttonText="İlanları İncele"
              to="/workers"
              variant="secondary"
            />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-card border-t border-border">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
              Neden BakıcıMerkezi?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Aileleriniz için en iyi bakımı sağlamak önceliğimiz
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {features.map((feature, index) => (
              <div
                key={index}
                className="text-center p-6 rounded-2xl bg-background border border-border transition-all hover:border-primary/30 hover:shadow-lg"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border bg-card">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">
            Bu site{" "}
            <a
              href="https://www.ontemmuz.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline font-medium"
            >
              On Temmuz Web Tasarım
            </a>{" "}
            tarafından yapılmıştır - 2026
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
