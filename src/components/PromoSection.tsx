import { PromoConfig } from '../data/products';
import { PromoMedia } from './PromoMedia';

interface PromoSectionProps {
  promo: PromoConfig;
  onFilterOffers: () => void;
}

export function PromoSection({ promo, onFilterOffers }: PromoSectionProps) {
  if (!promo.active) return null;

  return (
    <section id="promociones" className="max-w-7xl mx-auto px-page-margin pb-section">
      <div className="rounded-xl overflow-hidden bg-light-surface-container-low border border-light-outline-variant grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-gutter-lg sm:p-gutter-xl flex flex-col justify-center gap-gutter-md">
          <span
            role="status"
            className="self-start inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container"
          >
            <span className="text-label-sm">{promo.badgeLabel}</span>
          </span>

          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface text-balance">
            {promo.headline}
          </h2>

          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
            {promo.description}
          </p>

          <div className="pt-gutter-xs">
            <button
              type="button"
              onClick={onFilterOffers}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-primary text-light-on-primary font-body hover:bg-light-primary-container transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary"
            >
              <span className="text-label-lg">{promo.ctaLabel}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 min-h-[260px] lg:min-h-[340px]">
          <PromoMedia promo={promo} className="w-full h-72 lg:h-full object-cover" />
        </div>
      </div>
    </section>
  );
}
