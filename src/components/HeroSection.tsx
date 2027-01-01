import { HERO_IMAGE_URL } from '../data/products';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  onExploreCatalog: () => void;
  onViewPromos: () => void;
}

export function HeroSection({ onExploreCatalog, onViewPromos }: HeroSectionProps) {
  return (
    <section id="inicio" className="max-w-7xl mx-auto px-page-margin py-section">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant">
            <span
              role="status"
              aria-label="Nueva colección disponible"
              className="inline-block w-2 h-2 rounded-full bg-light-primary"
            />
            <span className="font-label text-label-sm text-light-primary">
              Nueva Colección Rosa &amp; Seda
            </span>
          </div>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance">
            Cosméticos pensados para resaltar tu brillo natural
          </h1>

          <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
            Elige tus tonos favoritos, arma tu pedido en segundos y recíbelo en casa o retíralo en
            Mall Valle sin esperas.
          </p>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <button
              type="button"
              onClick={onExploreCatalog}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-primary text-light-on-primary font-body hover:bg-light-primary-container transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary"
            >
              <span className="text-label-lg">Explorar catálogo</span>
            </button>

            <button
              type="button"
              onClick={onViewPromos}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-body hover:bg-light-surface-container-low transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary"
            >
              <span className="text-label-lg">Ver promociones</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-light-on-surface">
                Retiro Mall Valle
              </span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Entrega presencial
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-light-on-surface">Envío Online</span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Directo a tu puerta
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-md text-light-on-surface">
                Pedido WhatsApp
              </span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Atención directa
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-xl overflow-hidden bg-light-surface-container-lowest border border-light-outline-variant p-gutter-sm">
            <SafeImage
              src={HERO_IMAGE_URL}
              alt="Colección de labiales, rubor y accesorios Crown Star sobre seda rosa y porcelana blanca"
              className="w-full h-[320px] sm:h-[380px] lg:h-[440px] object-cover rounded-lg"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
