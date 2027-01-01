import { useEffect, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Minus, Plus, ShoppingBag } from 'lucide-react';
import { CategoryFilter, formatPrice, Product } from '../data/products';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface ProductDetailViewProps {
  product: Product;
  initialShade: string;
  relatedProducts: Product[];
  onBackToCatalog: (category?: CategoryFilter) => void;
  onGoHome: () => void;
  onAddToCart: (product: Product, shade: string, qty: number) => void;
  onSelectProduct: (product: Product, selectedShade: string) => void;
}

const CATEGORY_LABELS: Record<Product['category'], string> = {
  labios: 'Labios',
  rostro: 'Rostro',
  accesorios: 'Accesorios',
};

export function ProductDetailView({
  product,
  initialShade,
  relatedProducts,
  onBackToCatalog,
  onGoHome,
  onAddToCart,
  onSelectProduct,
}: ProductDetailViewProps) {
  const [selectedShade, setSelectedShade] = useState(initialShade || product.shades[0].name);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setSelectedShade(initialShade || product.shades[0].name);
    setQty(1);
  }, [product, initialShade]);

  const savings = product.originalPrice ? product.originalPrice - product.price : 0;

  return (
    <section className="max-w-7xl mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      {/* Breadcrumbs */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <nav aria-label="Ruta de navegación" className="flex flex-wrap items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant">
          <button
            type="button"
            onClick={onGoHome}
            className="hover:text-light-primary transition-colors duration-150 cursor-pointer"
          >
            Inicio
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-light-outline" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onBackToCatalog('todos')}
            className="hover:text-light-primary transition-colors duration-150 cursor-pointer"
          >
            Catálogo
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-light-outline" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onBackToCatalog(product.category)}
            className="hover:text-light-primary transition-colors duration-150 cursor-pointer"
          >
            {CATEGORY_LABELS[product.category]}
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-light-outline" aria-hidden="true" />
          <span className="text-light-on-surface">{product.name}</span>
        </nav>

        <button
          type="button"
          onClick={() => onBackToCatalog('todos')}
          className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-primary hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver al catálogo</span>
        </button>
      </div>

      {/* Main Product Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Product Image Gallery */}
        <div className="lg:col-span-6">
          <div className="relative rounded-xl overflow-hidden bg-light-surface-container-lowest border border-light-outline-variant p-gutter-sm">
            <SafeImage
              src={product.imageUrl}
              alt={product.imageAlt}
              className="w-full h-[360px] sm:h-[460px] object-cover rounded-lg"
            />
            {product.badges.length > 0 && (
              <div className="absolute top-gutter-md left-gutter-md flex items-center gap-gutter-xs">
                {product.badges.map((badge) =>
                  badge.variant === 'new' ? (
                    <span
                      key={badge.label}
                      className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-sm"
                    >
                      {badge.label}
                    </span>
                  ) : (
                    <span
                      key={badge.label}
                      className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-primary border border-light-primary text-label-sm"
                    >
                      {badge.label}
                    </span>
                  )
                )}
              </div>
            )}
          </div>
        </div>

        {/* Purchase Module */}
        <div className="lg:col-span-6 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm flex-wrap">
              <span className="font-mono text-mono-md text-light-on-surface-variant">
                {product.sku}
              </span>
              <span aria-hidden="true" className="text-light-outline-variant">
                ·
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {CATEGORY_LABELS[product.category]}
              </span>
              <span aria-hidden="true" className="text-light-outline-variant">
                ·
              </span>
              <span
                className={`font-label text-label-sm ${
                  product.isLowStock ? 'text-light-error' : 'text-light-tertiary'
                }`}
              >
                {product.stockLabel}
              </span>
            </div>

            <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-light-on-surface text-balance">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-baseline gap-gutter-sm pt-gutter-xs">
              <span
                className={`font-title text-headline-md tabular-nums ${
                  product.isOffer ? 'text-light-primary' : 'text-light-on-surface'
                }`}
              >
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && (
                <span className="font-body text-body-lg text-light-on-surface-variant line-through tabular-nums">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
              {savings > 0 && (
                <span className="font-label text-label-sm text-light-tertiary tabular-nums">
                  Ahorras {formatPrice(savings)}
                </span>
              )}
            </div>

            <p className="font-body text-body-lg text-light-on-surface-variant pt-gutter-xs text-pretty">
              {product.fullDescription}
            </p>
          </div>

          <div className="flex flex-col gap-gutter-sm py-gutter-md border-y border-light-outline-variant">
            <div className="font-body text-body-md text-light-on-surface-variant">
              <span className="font-label text-label-sm text-light-on-surface">Acabado: </span>
              {product.finish}
            </div>
            <ul className="flex flex-col gap-gutter-xs">
              {product.benefits.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant"
                >
                  <Check className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Shade Selection */}
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-lg text-light-on-surface-variant">
              {product.shadeLabelPrefix}:{' '}
              <strong className="text-light-on-surface font-semibold">{selectedShade}</strong>
            </span>
            <div className="flex flex-wrap items-center gap-gutter-sm" role="radiogroup" aria-label={`Seleccionar ${product.shadeLabelPrefix.toLowerCase()}`}>
              {product.shades.map((shade) => {
                const isSelected = selectedShade === shade.name;
                return (
                  <button
                    key={shade.name}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedShade(shade.name)}
                    className={`inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full border transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'border-light-primary bg-light-surface-container-low text-light-on-surface'
                        : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:border-light-primary/60'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full ${shade.swatchClass} ${
                        shade.hasBorder ? 'border border-light-outline-variant' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-sm">{shade.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Add to Cart */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-xs">
            <div className="inline-flex items-center justify-between rounded-full border border-light-outline-variant bg-light-surface-container-low p-1 shrink-0">
              <button
                type="button"
                aria-label="Disminuir cantidad"
                onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                className="w-10 h-10 rounded-full inline-flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-lowest transition-colors duration-150 cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="font-label text-label-lg tabular-nums w-10 text-center">{qty}</span>
              <button
                type="button"
                aria-label="Aumentar cantidad"
                onClick={() => setQty((prev) => Math.min(product.stock, prev + 1))}
                className="w-10 h-10 rounded-full inline-flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-lowest transition-colors duration-150 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onAddToCart(product, selectedShade, qty)}
              className="flex-1 inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>Agregar al carrito · {formatPrice(product.price * qty)}</span>
            </button>
          </div>

          {/* Delivery Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-light-on-surface">
                Retiro Mall Valle
              </span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Sin costo extra
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-light-on-surface">Envío Online</span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                A todo destino
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-light-on-surface">WhatsApp</span>
              <span className="font-body text-body-md text-light-on-surface-variant">
                Atención directa
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      <div className="flex flex-col gap-gutter-lg pt-gutter-lg border-t border-light-outline-variant">
        <div className="flex items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              También te puede gustar
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Combina este producto con otros favoritos de Crown Star.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onBackToCatalog('todos')}
            className="hidden sm:inline-flex font-label text-label-lg text-light-primary hover:underline cursor-pointer whitespace-nowrap"
          >
            Ver todo
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {relatedProducts.map((related) => (
            <ProductCard
              key={related.id}
              product={related}
              onAddToCart={(prod, shade) => onAddToCart(prod, shade, 1)}
              onQuickView={onSelectProduct}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
