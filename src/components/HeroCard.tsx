import { ArrowRight, LucideIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface HeroCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  buttonText: string;
  to: string;
  variant?: "primary" | "secondary";
}

const HeroCard = ({
  icon: Icon,
  title,
  description,
  buttonText,
  to,
  variant = "primary",
}: HeroCardProps) => {
  return (
    <Card className="group relative overflow-hidden border-0 bg-card transition-all duration-300 hover:-translate-y-1" style={{ boxShadow: 'var(--card-shadow)' }}>
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      <CardHeader className="relative z-10 pb-4">
        <div className={cn(
          "w-14 h-14 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110",
          variant === "primary" 
            ? "bg-primary text-primary-foreground" 
            : "bg-secondary text-foreground"
        )}>
          <Icon className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-foreground leading-none tracking-tight">{title}</h2>
        <CardDescription className="text-muted-foreground leading-relaxed">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent className="relative z-10">
        <a 
          href={to}
          className={cn(
            buttonVariants({ variant: variant === "primary" ? "default" : "outline" }),
            "w-full group/btn"
          )}
        >
          {buttonText}
          <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover/btn:translate-x-1" />
        </a>
      </CardContent>
    </Card>
  );
};

export default HeroCard;
