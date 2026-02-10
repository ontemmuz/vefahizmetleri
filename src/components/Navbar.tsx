import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo.png";

declare global {
  interface Window {
    google: any;
    googleTranslateElementInit: () => void;
  }
}

const Navbar = () => {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const translateInitialized = useRef(false);

  useEffect(() => {
    if (translateInitialized.current) return;

    const initTranslate = () => {
      if (window.google?.translate?.TranslateElement) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: 'tr',
            includedLanguages: 'tr,en,de,fr,ar,ru,es,zh-CN,ja,ko',
            layout: window.google.translate.TranslateElement.InlineLayout.HORIZONTAL,
            autoDisplay: false,
          },
          'google_translate_element'
        );
        translateInitialized.current = true;
      }
    };

    window.googleTranslateElementInit = initTranslate;

    if (window.google?.translate?.TranslateElement) {
      initTranslate();
    }
  }, []);

  const navLinks = [{
    href: "/",
    label: "Ana Sayfa"
  }, {
    href: "/apply",
    label: "İş Arıyorum"
  }, {
    href: "/workers",
    label: "İşçi Arıyorum"
  }, {
    href: "/admin",
    label: "Yönetici"
  }, {
    href: "/contact",
    label: "İletişim"
  }];
  const isActive = (path: string) => location.pathname === path;

  return <>
    {/* Google Translate - always visible bar above navbar */}
    <div className="fixed top-0 left-0 right-0 z-[60] bg-muted border-b border-border flex items-center justify-end px-4 py-1 min-h-[32px]">
      <div id="google_translate_element" />
    </div>
    <nav className="fixed top-[32px] left-0 right-0 z-50 bg-card/95 backdrop-blur-md border-b border-border shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center group transition-transform hover:scale-105">
            <img src={logo} alt="Vefa Hizmetleri" className="h-12 w-auto" />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map(link => <Link key={link.href} to={link.href} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isActive(link.href) ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"}`}>
                {link.label}
              </Link>)}
          </div>

          {/* Mobile Menu Button */}
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>

        {/* Mobile Navigation */}
        {isOpen && <div className="md:hidden py-4 border-t border-border">
            {navLinks.map(link => <Link key={link.href} to={link.href} onClick={() => setIsOpen(false)} className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${isActive(link.href) ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"}`}>
                {link.label}
              </Link>)}
          </div>}
      </div>
    </nav>
  </>;
};
export default Navbar;
