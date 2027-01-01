import { ArrowRight } from 'lucide-react';
import { CategoryFilter, formatPrice, Product, PROMO_IMAGE_URL } from '../data/products';
import { SafeImage } from './SafeImage';

interface CategoriesViewProps {
  products: Product[];
  onSelectCategory: (filter: CategoryFilter) => void;
}

interface CategoryTile {
  id: CategoryFilter;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  isPromo?: boolean;
}

export function CategoriesView({ products, onSelectCategory }: CategoriesViewProps) {
  const categoryTiles: CategoryTile[] = [
    {
      id: 'labios',
      title: 'Labios',
      description: 'Labiales mate aterciopelados y gloss con efecto espejo de larga duración.',
      imageUrl: '/src/assets/images/prod_labial_1798758956343.jpg',
      imageAlt: 'Categoría Labios Crown Star',
    },
    {
      id: 'rostro',
      title: 'Rostro',
      description: 'Rubores compactos sedosos con acabado luminoso para realzar tus mejillas.',
      imageUrl: '/src/assets/images/prod_rubor_1798758956999.jpg',
      imageAlt: 'Categoría Rostro Crown Star',
    },
    {
      id: 'accesorios',
      title: 'Accesorios',
      description: 'Esponjas ultrasuaves sin látex para un difuminado profesional y natural.',
      imageUrl: '/src/assets/images/prod_esponja_1798758956371.jpg',
      imageAlt: 'Categoría Accesorios Crown Star',
    },
    {
      id: 'ofertas',
      title: 'Ofertas de la semana',
      description: 'Selección especial con hasta 20% OFF por tiempo limitado.',
      imageUrl: PROMO_IMAGE_URL,
      imageAlt: 'Ofertas de la semana Crown Star',
      isPromo: true,
    },
  ];

  function getStats(id: CategoryFilter) {
    const matched = products.filter((p) => (id === 'ofertas' ? p.isOffer : p.category === id));
    const minPrice = matched.length > 0 ? Math.min(...matched.map((p) => p.price)) : 0;
    return { count: matched.length, minPrice };
  }

  return (
    <section className="max-w-7xl mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface text-balance">
            Categorías Crown Star
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
            Explora nuestras líneas de cosméticos y elige la categoría que quieres descubrir.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectCategory('todos')}
          className="self-start md:self-auto inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low font-label text-label-lg transition-colors duration-150 cursor-pointer whitespace-nowrap"
        >
          <span>Ver todo el catálogo</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        {categoryTiles.map((tile) => {
          const stats = getStats(tile.id);
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelectCategory(tile.id)}
              className="group text-left rounded-xl overflow-hidden bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary transition-colors duration-150 grid grid-cols-1 sm:grid-cols-12 items-stretch cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <div className="sm:col-span-5 bg-light-surface-container-low overflow-hidden min-h-[200px]">
                <SafeImage
                  src={tile.imageUrl}
                  alt={tile.imageAlt}
                  className="w-full h-52 sm:h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                />
              </div>

              <div className="sm:col-span-7 p-gutter-lg flex flex-col justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-sm text-light-on-surface-variant font-label text-label-sm">
                    <span className="tabular-nums">
                      {stats.count} {stats.count === 1 ? 'producto' : 'productos'}
                    </span>
                    {stats.minPrice > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Desde {formatPrice(stats.minPrice)}</span>
                      </>
                    )}
                  </div>

                  <h2 className="font-headline text-headline-md text-light-on-surface group-hover:text-light-primary transition-colors duration-150">
                    {tile.title}
                  </h2>

                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    {tile.description}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-gutter-xs font-label text-label-lg ${
                    tile.isPromo ? 'text-light-primary' : 'text-light-on-surface group-hover:text-light-primary'
                  } transition-colors duration-150`}
                >
                  <span>Explorar {tile.title.toLowerCase()}</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
