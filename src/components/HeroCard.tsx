import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, LucideIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface HeroCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  buttonText: string;
  to: string;
  variant?: "primary" | "secondary";
}

const HeroCard = forwardRef<HTMLDivElement, HeroCardProps>(({
  icon: Icon,
  title,
  description,
  buttonText,
  to,
  variant = "primary",
}, ref) => {
  return (
    <Card ref={ref} className="group relative overflow-hidden border-0 bg-card transition-all duration-300 hover:-translate-y-1" style={{ boxShadow: 'var(--card-shadow)' }}>
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <CardHeader className="pb-4">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110 ${
          variant === "primary" 
            ? "bg-primary text-primary-foreground" 
            : "bg-secondary text-foreground"
        }`}>
          <Icon className="w-7 h-7" />
        </div>
        <CardTitle className="text-xl font-bold text-foreground">{title}</CardTitle>
        <CardDescription className="text-muted-foreground leading-relaxed">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button 
          className="w-full group/btn" 
          variant={variant === "primary" ? "default" : "outline"}
          onClick={() => window.location.href = to}
        >
          <span className="flex items-center justify-center gap-2">
            {buttonText}
            <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
          </span>
        </Button>
      </CardContent>
    </Card>
  );
});

HeroCard.displayName = "HeroCard";

export default HeroCard;
