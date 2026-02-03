const Footer = () => {
  return (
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
  );
};

export default Footer;
