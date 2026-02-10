import { Link, useLocation } from "react-router-dom";
import { Menu, X, Globe } from "lucide-react";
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
  const [currentLang, setCurrentLang] = useState<'tr' | 'en'>('tr');
  const translateInitialized = useRef(false);

  useEffect(() => {
    if (translateInitialized.current) return;

    const initTranslate = () => {
      if (window.google?.translate?.TranslateElement) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: 'tr',
            includedLanguages: 'tr,en',
            autoDisplay: false,
          },
          'google_translate_element_hidden'
        );
        translateInitialized.current = true;
      }
    };

    // Set callback before loading script
    window.googleTranslateElementInit = initTranslate;

    // If already loaded, init directly
    if (window.google?.translate?.TranslateElement) {
      initTranslate();
    } else {
      // Load script dynamically to ensure callback is ready
      const existing = document.querySelector('script[src*="translate.google.com"]');
      if (!existing) {
        const script = document.createElement('script');
        script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
        script.async = true;
        document.head.appendChild(script);
      }
    }
  }, []);

  const toggleLanguage = () => {
    const newLang = currentLang === 'tr' ? 'en' : 'tr';
    setCurrentLang(newLang);
    
    // Trigger Google Translate
    const select = document.querySelector('.goog-te-combo') as HTMLSelectElement;
    if (select) {
      select.value = newLang;
      select.dispatchEvent(new Event('change'));
    }
  };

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
    {/* Hidden Google Translate element */}
    <div id="google_translate_element_hidden" className="hidden" />
    <nav className="fixed top-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-md border-b border-border shadow-sm">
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
            <button
              onClick={toggleLanguage}
              className="notranslate ml-2 flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              translate="no"
            >
              <Globe className="w-4 h-4" />
              {currentLang === 'tr' ? 'EN' : 'TR'}
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={toggleLanguage}
              className="notranslate flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              translate="no"
            >
              <Globe className="w-3.5 h-3.5" />
              {currentLang === 'tr' ? 'EN' : 'TR'}
            </button>
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(!isOpen)}>
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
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
