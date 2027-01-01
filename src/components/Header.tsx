import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface HeaderProps {
  cartCount: number;
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  onOpenCart: () => void;
}

const NAV_ITEMS = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'catalogo', label: 'Catálogo' },
  { id: 'categorias', label: 'Categorías' },
  { id: 'promociones', label: 'Promociones' },
];

export function Header({ cartCount, activeSection, onNavigate, onOpenCart }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleNavClick(e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate(sectionId);
  }

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-lg">
        {/* Brand Mark */}
        <a
          href="#inicio"
          onClick={(e) => handleNavClick(e, 'inicio')}
          className="flex items-center gap-gutter-sm group whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-full pr-2"
        >
          <BrandMark />
          <span className="flex flex-col">
            <span className="font-headline text-title-lg text-light-on-surface leading-tight">
              Crown Star
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              crownstar.store
            </span>
          </span>
        </a>

        {/* Primary Navigation */}
        <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-gutter-xl">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`font-label text-label-lg whitespace-nowrap shrink-0 pb-gutter-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm ${
                  isActive
                    ? 'text-light-primary border-b-2 border-light-primary'
                    : 'text-light-on-surface-variant hover:text-light-primary border-b-2 border-transparent'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Abrir carrito con ${cartCount} ${cartCount === 1 ? 'producto' : 'productos'}`}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <ShoppingBag className="w-4 h-4 text-light-primary" aria-hidden="true" />
            <span className="font-label text-label-lg">Carrito</span>
            <span
              aria-hidden="true"
              className="inline-flex items-center justify-center min-w-[20px] h-5 px-gutter-xs rounded-full bg-light-primary text-light-on-primary tabular-nums text-label-sm"
            >
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <nav
          aria-label="Navegación móvil"
          className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-page-margin py-gutter-md flex flex-col gap-gutter-xs"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors duration-150 ${
                  isActive
                    ? 'bg-light-surface-container-low text-light-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
