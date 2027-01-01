import { useCallback, useEffect, useState } from 'react';
import {
  CartItem,
  CategoryFilter,
  DEFAULT_PROMO,
  DEFAULT_SOCIAL_LINKS,
  DeliveryMode,
  INITIAL_CART,
  OnlineOrderInfo,
  Product,
  PRODUCTS,
  PromoConfig,
  SocialLinks,
} from './data/products';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PromoSection } from './components/PromoSection';
import { CatalogSection } from './components/CatalogSection';
import { CategoriesView } from './components/CategoriesView';
import { PromotionsView } from './components/PromotionsView';
import { ProductDetailView } from './components/ProductDetailView';
import { AdminView } from './components/AdminView';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { Toast } from './components/Toast';

type AppView =
  | { name: 'inicio' }
  | { name: 'catalogo' }
  | { name: 'categorias' }
  | { name: 'promociones' }
  | { name: 'admin' }
  | { name: 'producto'; productId: string; shade?: string };

const CART_STORAGE_KEY = 'crownstar_cart_v1';
const DELIVERY_STORAGE_KEY = 'crownstar_delivery_v1';

function parseHashToView(hash: string, catalog: Product[]): AppView {
  const clean = hash.replace(/^#/, '').trim();
  if (clean.startsWith('producto/')) {
    const productId = clean.slice('producto/'.length).trim();
    const exists = catalog.some((p) => p.id === productId);
    if (exists) return { name: 'producto', productId };
  }
  if (clean === 'catalogo') return { name: 'catalogo' };
  if (clean === 'categorias') return { name: 'categorias' };
  if (clean === 'promociones') return { name: 'promociones' };
  if (clean === 'admin') return { name: 'admin' };
  return { name: 'inicio' };
}

function viewToHash(view: AppView): string {
  if (view.name === 'producto') return `#producto/${view.productId}`;
  return `#${view.name}`;
}

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return INITIAL_CART;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is CartItem =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as CartItem).productId === 'string' &&
          typeof (item as CartItem).name === 'string' &&
          typeof (item as CartItem).shade === 'string' &&
          typeof (item as CartItem).price === 'number' &&
          typeof (item as CartItem).qty === 'number' &&
          (item as CartItem).qty > 0
      );
    }
  } catch {
    // Fallback to initial seed
  }
  return INITIAL_CART;
}

function loadInitialDeliveryMode(): DeliveryMode {
  try {
    const raw = window.localStorage.getItem(DELIVERY_STORAGE_KEY);
    if (raw === 'online' || raw === 'presencial') return raw;
  } catch {
    // Default presencial
  }
  return 'presencial';
}

export default function App() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [promo, setPromo] = useState<PromoConfig>(DEFAULT_PROMO);
  const [socialLinks, setSocialLinks] = useState<SocialLinks>(DEFAULT_SOCIAL_LINKS);
  const [view, setView] = useState<AppView>(() => parseHashToView(window.location.hash, PRODUCTS));
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>(loadInitialDeliveryMode);
  const [onlineInfo, setOnlineInfo] = useState<OnlineOrderInfo>({
    fullName: '',
    phone: '',
    address: '',
    branch: '',
    email: '',
  });
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('todos');
  const [cartOpen, setCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog');
      if (!res.ok) return;
      const data = (await res.json()) as {
        products?: Product[];
        promo?: PromoConfig;
        socialLinks?: SocialLinks;
      };
      if (Array.isArray(data.products)) {
        setProducts(data.products);
      }
      if (data.promo && typeof data.promo === 'object') {
        setPromo(data.promo);
      }
      if (data.socialLinks && typeof data.socialLinks === 'object') {
        setSocialLinks({ ...DEFAULT_SOCIAL_LINKS, ...data.socialLinks });
      }
    } catch {
      // Keep bundled defaults if API is momentarily unavailable
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  useEffect(() => {
    function handleHashChange() {
      setView(parseHashToView(window.location.hash, products));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [products]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DELIVERY_STORAGE_KEY, deliveryMode);
    } catch {
      // Ignore storage quota errors
    }
  }, [deliveryMode]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const navigateToView = useCallback((nextView: AppView) => {
    setView(nextView);
    const nextHash = viewToHash(nextView);
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateSection = useCallback(
    (sectionId: string) => {
      if (sectionId === 'catalogo') {
        navigateToView({ name: 'catalogo' });
      } else if (sectionId === 'categorias') {
        navigateToView({ name: 'categorias' });
      } else if (sectionId === 'promociones') {
        navigateToView({ name: 'promociones' });
      } else if (sectionId === 'admin') {
        navigateToView({ name: 'admin' });
      } else {
        navigateToView({ name: 'inicio' });
      }
    },
    [navigateToView]
  );

  const handleSelectCategory = useCallback(
    (filter: CategoryFilter = 'todos') => {
      setActiveFilter(filter);
      navigateToView({ name: 'catalogo' });
    },
    [navigateToView]
  );

  const handleSelectProduct = useCallback(
    (product: Product, selectedShade: string) => {
      navigateToView({ name: 'producto', productId: product.id, shade: selectedShade });
    },
    [navigateToView]
  );

  const handleCatalogSync = useCallback(
    (nextProducts: Product[], nextPromo: PromoConfig, nextSocialLinks: SocialLinks) => {
      setProducts(nextProducts);
      setPromo(nextPromo);
      setSocialLinks(nextSocialLinks);
    },
    []
  );

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const handleAddToCart = useCallback((product: Product, shade: string, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id && i.shade === shade);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id && i.shade === shade ? { ...i, qty: i.qty + qty } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          shade,
          price: product.price,
          qty,
          imageUrl: product.imageUrl,
        },
      ];
    });
    setCartOpen(true);
    setToastMessage(`${product.name} (${shade}) agregado al carrito.`);
  }, []);

  const handleUpdateQty = useCallback((productId: string, shade: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.shade === shade
            ? { ...item, qty: item.qty + delta }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((productId: string, shade: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.shade === shade))
    );
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const activeNavKey =
    view.name === 'producto' ? 'catalogo' : view.name === 'admin' ? '' : view.name;
  const activeProduct =
    view.name === 'producto' ? products.find((p) => p.id === view.productId) ?? null : null;

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body flex flex-col">
      <Header
        cartCount={cartCount}
        activeSection={activeNavKey}
        onNavigate={handleNavigateSection}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {view.name === 'inicio' && (
          <>
            <HeroSection
              onExploreCatalog={() => {
                setActiveFilter('todos');
                navigateToView({ name: 'catalogo' });
              }}
              onViewPromos={() => navigateToView({ name: 'promociones' })}
            />

            <PromoSection promo={promo} onFilterOffers={() => handleSelectCategory('ofertas')} />

            <CatalogSection
              products={products}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              onAddToCart={(product, shade) => handleAddToCart(product, shade, 1)}
              onSelectProduct={handleSelectProduct}
            />
          </>
        )}

        {view.name === 'catalogo' && (
          <CatalogSection
            products={products}
            activeFilter={activeFilter}
            isFullView
            onFilterChange={setActiveFilter}
            onAddToCart={(product, shade) => handleAddToCart(product, shade, 1)}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {view.name === 'categorias' && (
          <CategoriesView products={products} onSelectCategory={handleSelectCategory} />
        )}

        {view.name === 'promociones' && (
          <PromotionsView
            products={products}
            promo={promo}
            onAddToCart={(product, shade) => handleAddToCart(product, shade, 1)}
            onSelectProduct={handleSelectProduct}
            onBrowseAll={() => {
              setActiveFilter('todos');
              navigateToView({ name: 'catalogo' });
            }}
          />
        )}

        {view.name === 'producto' && activeProduct && (
          <ProductDetailView
            product={activeProduct}
            initialShade={view.shade ?? activeProduct.shades[0].name}
            relatedProducts={products.filter((p) => p.id !== activeProduct.id).slice(0, 3)}
            onBackToCatalog={handleSelectCategory}
            onGoHome={() => navigateToView({ name: 'inicio' })}
            onAddToCart={handleAddToCart}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {view.name === 'admin' && (
          <AdminView
            onCatalogSync={handleCatalogSync}
            onBackToStore={() => navigateToView({ name: 'inicio' })}
            onNotify={showToast}
          />
        )}
      </main>

      <Footer socialLinks={socialLinks} onNavigate={handleNavigateSection} />

      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        deliveryMode={deliveryMode}
        onlineInfo={onlineInfo}
        whatsappLink={socialLinks.whatsapp}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onDeliveryModeChange={setDeliveryMode}
        onOnlineInfoChange={setOnlineInfo}
        onClearCart={handleClearCart}
        onOrderCreated={fetchCatalog}
        onNotify={showToast}
        onBrowseCatalog={() => {
          setActiveFilter('todos');
          navigateToView({ name: 'catalogo' });
        }}
      />

      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </div>
  );
}
