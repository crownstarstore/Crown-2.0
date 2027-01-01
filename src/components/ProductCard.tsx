import { useState } from 'react';
import { Check } from 'lucide-react';
import { formatPrice, Product } from '../data/products';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product, shade: string) => void;
  onQuickView: (product: Product, selectedShade: string) => void;
}

export function ProductCard({ product, onAddToCart, onQuickView }: ProductCardProps) {
  const [selectedShade, setSelectedShade] = useState(product.shades[0].name);
  const [justAdded, setJustAdded] = useState(false);

  function handleAdd() {
    onAddToCart(product, selectedShade);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1100);
  }

  return (
    <article className="h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col justify-between hover:border-light-primary transition-colors duration-150 group">
      <div>
        {/* Product Image & Badges */}
        <button
          type="button"
          onClick={() => onQuickView(product, selectedShade)}
          aria-label={`Ver detalle de ${product.name}`}
          className="relative block w-full bg-light-surface-container-low overflow-hidden cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary"
        >
          <SafeImage
            src={product.imageUrl}
            alt={product.imageAlt}
            className="w-full h-64 object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />

          {product.badges.length > 0 && (
            <div className="absolute top-gutter-sm left-gutter-sm flex items-center gap-gutter-xs">
              {product.badges.map((badge) =>
                badge.variant === 'new' ? (
                  <span
                    key={badge.label}
                    role="status"
                    className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container"
                  >
                    <span className="text-label-sm">{badge.label}</span>
                  </span>
                ) : (
                  <span
                    key={badge.label}
                    role="status"
                    className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-primary border border-light-primary"
                  >
                    <span className="text-label-sm">{badge.label}</span>
                  </span>
                )
              )}
            </div>
          )}
        </button>

        {/* Details */}
        <div className="p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-mono text-mono-md text-light-on-surface-variant">
              {product.sku}
            </span>
            <span
              className={`font-label text-label-sm ${
                product.isLowStock ? 'text-light-error' : 'text-light-tertiary'
              }`}
            >
              {product.stockLabel}
            </span>
          </div>

          <header>
            <h3 className="font-title text-title-md text-light-on-surface">
              <button
                type="button"
                onClick={() => onQuickView(product, selectedShade)}
                className="text-left hover:text-light-primary transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:underline"
              >
                {product.name}
              </button>
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {product.description}
            </p>
          </header>

          {/* Selectable Shades */}
          <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {product.shadeLabelPrefix}:{' '}
              <strong className="text-light-on-surface font-semibold">{selectedShade}</strong>
            </span>
            <div className="flex items-center gap-gutter-sm" role="radiogroup" aria-label={`Seleccionar ${product.shadeLabelPrefix.toLowerCase()} de ${product.name}`}>
              {product.shades.map((shade) => {
                const isSelected = selectedShade === shade.name;
                return (
                  <button
                    key={shade.name}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={`${product.shadeLabelPrefix} ${shade.name}`}
                    onClick={() => setSelectedShade(shade.name)}
                    className={`w-6 h-6 rounded-full cursor-pointer transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary ${
                      shade.swatchClass
                    } ${
                      isSelected
                        ? 'ring-2 ring-offset-2 ring-light-primary'
                        : shade.hasBorder
                          ? 'border border-light-outline-variant'
                          : ''
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex items-baseline gap-gutter-sm pt-gutter-xs">
            <span
              className={`font-title text-title-lg tabular-nums ${
                product.isOffer ? 'text-light-primary' : 'text-light-on-surface'
              }`}
            >
              {formatPrice(product.price)}
            </span>
            {product.originalPrice && (
              <span className="font-body text-body-md text-light-on-surface-variant line-through tabular-nums">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>
        </div>
      </div>

      <footer className="px-gutter-md pb-gutter-md">
        <button
          type="button"
          onClick={handleAdd}
          className={`w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full font-body transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary ${
            justAdded
              ? 'bg-light-tertiary text-light-on-tertiary'
              : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              <span className="text-label-lg">Agregado</span>
            </>
          ) : (
            <span className="text-label-lg">Agregar al carrito</span>
          )}
        </button>
      </footer>
    </article>
  );
}
