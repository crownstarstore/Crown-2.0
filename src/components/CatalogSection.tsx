import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { CATEGORY_FILTERS, CategoryFilter, Product } from '../data/products';
import { ProductCard } from './ProductCard';

type SortOption = 'destacados' | 'precio-asc' | 'precio-desc';

interface CatalogSectionProps {
  products: Product[];
  activeFilter: CategoryFilter;
  isFullView?: boolean;
  onFilterChange: (filter: CategoryFilter) => void;
  onAddToCart: (product: Product, shade: string) => void;
  onSelectProduct: (product: Product, selectedShade: string) => void;
}

export function CatalogSection({
  products,
  activeFilter,
  isFullView = false,
  onFilterChange,
  onAddToCart,
  onSelectProduct,
}: CatalogSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('destacados');

  const filteredProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const matchesCategory =
        activeFilter === 'todos'
          ? true
          : activeFilter === 'ofertas'
            ? product.isOffer
            : product.category === activeFilter;

      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;

      return (
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.description.toLowerCase().includes(normalizedQuery) ||
        product.sku.toLowerCase().includes(normalizedQuery)
      );
    });

    if (sortBy === 'precio-asc') {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'precio-desc') {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    return filtered;
  }, [products, activeFilter, searchQuery, sortBy]);

  const HeadingTag = isFullView ? 'h1' : 'h2';

  return (
    <section
      id="catalogo"
      className={`max-w-7xl mx-auto px-page-margin pb-section scroll-mt-24 ${
        isFullView ? 'pt-section' : ''
      }`}
    >
      <div
        id="categorias"
        className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-lg scroll-mt-24"
      >
        <div className="flex flex-col gap-gutter-xs">
          <HeadingTag className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
            Catálogo Crown Star
          </HeadingTag>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Selecciona un tono para cada producto, ábrelo para ver detalles o agrégalo directo a tu
            carrito.
          </p>
        </div>

        {/* Category Filter Buttons */}
        <div
          className="flex flex-wrap items-center gap-gutter-sm"
          role="tablist"
          aria-label="Filtrar por categoría"
        >
          {CATEGORY_FILTERS.map((filter) => {
            const isActive = activeFilter === filter.id;
            const isOffersTab = filter.id === 'ofertas';
            return (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onFilterChange(filter.id)}
                className={`px-gutter-md py-gutter-sm rounded-full font-label text-label-sm cursor-pointer transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-light-primary ${
                  isActive
                    ? 'bg-light-primary text-light-on-primary border border-light-primary'
                    : isOffersTab
                      ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Sort Toolbar on Full Catalog View */}
      {isFullView && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md mb-gutter-xl pb-gutter-md border-b border-light-outline-variant">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-light-outline absolute left-gutter-md top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre o código (ej. LAB1)..."
              aria-label="Buscar productos"
              className="w-full rounded-full border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-10 py-gutter-sm text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-light-outline hover:text-light-on-surface cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-gutter-md">
            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
              {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'resultado' : 'resultados'}
            </span>

            <select
              aria-label="Ordenar productos"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface focus:outline-none focus:border-light-primary cursor-pointer"
            >
              <option value="destacados">Destacados</option>
              <option value="precio-asc">Precio: menor a mayor</option>
              <option value="precio-desc">Precio: mayor a menor</option>
            </select>
          </div>
        </div>
      )}

      {/* Product Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={onAddToCart}
              onQuickView={onSelectProduct}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <p className="font-title text-title-md text-light-on-surface">
            No encontramos productos con ese criterio.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              onFilterChange('todos');
            }}
            className="px-gutter-md py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors duration-150 cursor-pointer"
          >
            Ver todo el catálogo
          </button>
        </div>
      )}
    </section>
  );
}
