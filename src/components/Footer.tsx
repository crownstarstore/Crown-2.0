import { MessageCircle } from 'lucide-react';
import { isSafeExternalUrl, SocialLinks } from '../data/products';

interface FooterProps {
  socialLinks: SocialLinks;
  onNavigate: (sectionId: string) => void;
}

function InstagramIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

export function Footer({ socialLinks, onNavigate }: FooterProps) {
  function handleNav(e: React.MouseEvent<HTMLAnchorElement>, viewId: string) {
    e.preventDefault();
    onNavigate(viewId);
  }

  const activeSocials = [
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      url: socialLinks.whatsapp,
      icon: <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      key: 'instagram',
      label: 'Instagram',
      url: socialLinks.instagram,
      icon: <InstagramIcon />,
    },
    {
      key: 'facebook',
      label: 'Facebook',
      url: socialLinks.facebook,
      icon: <FacebookIcon />,
    },
  ].filter((item) => isSafeExternalUrl(item.url));

  return (
    <footer className="bg-light-surface-container-lowest border-t border-light-outline-variant mt-auto">
      <div className="max-w-7xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <a
              href="#inicio"
              onClick={(e) => handleNav(e, 'inicio')}
              className="font-headline text-title-md text-light-on-surface hover:text-light-primary transition-colors duration-150 self-start"
            >
              Crown Star
            </a>
            <span className="font-body text-body-md text-light-on-surface-variant">
              crownstar.store · Retiro en Mall Valle y envíos online
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-lg">
            <a
              href="#inicio"
              onClick={(e) => handleNav(e, 'inicio')}
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-150"
            >
              Inicio
            </a>
            <a
              href="#catalogo"
              onClick={(e) => handleNav(e, 'catalogo')}
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-150"
            >
              Catálogo
            </a>
            <a
              href="#categorias"
              onClick={(e) => handleNav(e, 'categorias')}
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-150"
            >
              Categorías
            </a>
            <a
              href="#promociones"
              onClick={(e) => handleNav(e, 'promociones')}
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-150"
            >
              Promociones
            </a>
            <a
              href="#admin"
              onClick={(e) => handleNav(e, 'admin')}
              className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-150"
            >
              Admin
            </a>
          </div>
        </div>

        {/* Social links appear only when configured in Admin */}
        {activeSocials.length > 0 && (
          <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-md border-t border-light-outline-variant/60">
            <span className="font-label text-label-sm text-light-on-surface-variant mr-1">
              Síguenos y contáctanos:
            </span>
            {activeSocials.map((social) => (
              <a
                key={social.key}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface hover:border-light-primary hover:text-light-primary font-label text-label-sm transition-colors duration-150"
              >
                {social.icon}
                <span>{social.label}</span>
              </a>
            ))}
          </div>
        )}
      </div>
    </footer>
  );
}
