import { ArrowRight } from 'lucide-react';
import { formatPrice, Product, PromoConfig } from '../data/products';
import { ProductCard } from './ProductCard';
import { PromoMedia } from './PromoMedia';

interface PromotionsViewProps {
  products: Product[];
  promo: PromoConfig;
  onAddToCart: (product: Product, shade: string) => void;
  onSelectProduct: (product: Product, selectedShade: string) => void;
  onBrowseAll: () => void;
}

export function PromotionsView({
  products,
  promo,
  onAddToCart,
  onSelectProduct,
  onBrowseAll,
}: PromotionsViewProps) {
  const offerProducts = products.filter((p) => p.isOffer);
  const totalSavings = offerProducts.reduce(
    (sum, p) => sum + ((p.originalPrice ?? p.price) - p.price),
    0
  );

  return (
    <section className="max-w-7xl mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      {/* Campaign Banner */}
      <div className="rounded-xl overflow-hidden bg-light-surface-container-low border border-light-outline-variant grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-gutter-lg sm:p-gutter-xl flex flex-col justify-center gap-gutter-md">
          <span
            role="status"
            className="self-start inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-sm"
          >
            {promo.badgeLabel}
          </span>

          <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-light-on-surface text-balance">
            {promo.headline}
          </h1>

          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
            {promo.description}
            {totalSavings > 0 && (
              <>
                {' '}
                Ahorra hasta{' '}
                <strong className="text-light-primary tabular-nums">
                  {formatPrice(totalSavings)}
                </strong>{' '}
                en los productos seleccionados.
              </>
            )}
          </p>

          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
            <a
              href="#productos-en-oferta"
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById('productos-en-oferta')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150 whitespace-nowrap"
            >
              <span>{promo.ctaLabel}</span>
            </a>
            <button
              type="button"
              onClick={onBrowseAll}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container font-label text-label-lg transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <span>Ver catálogo completo</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 min-h-[260px] lg:min-h-[340px]">
          <PromoMedia promo={promo} className="w-full h-72 lg:h-full object-cover" />
        </div>
      </div>

      {/* Discounted Products Grid */}
      <div id="productos-en-oferta" className="flex flex-col gap-gutter-lg scroll-mt-24">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Productos incluidos en la promoción
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
            {offerProducts.length}{' '}
            {offerProducts.length === 1 ? 'producto disponible' : 'productos disponibles'} con
            descuento directo
          </p>
        </div>

        {offerProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {offerProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
                onQuickView={onSelectProduct}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Por el momento no hay productos marcados en oferta.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
