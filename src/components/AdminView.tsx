import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_SOCIAL_LINKS, OrderRecord, Product, PromoConfig, SocialLinks } from '../data/products';
import { AdminAuthView } from './AdminAuthView';
import { AdminDashboard } from './AdminDashboard';

interface AdminViewProps {
  onCatalogSync: (products: Product[], promo: PromoConfig, socialLinks: SocialLinks) => void;
  onBackToStore: () => void;
  onNotify: (message: string) => void;
}

interface AuthStatusResponse {
  configured: boolean;
  needsSetup: boolean;
  authenticated: boolean;
  adminEmail: string | null;
}

export function AdminView({ onCatalogSync, onBackToStore, onNotify }: AdminViewProps) {
  // Bearer session token stays strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [loading, setLoading] = useState(true);

  const [products, setProducts] = useState<Product[]>([]);
  const [promo, setPromo] = useState<PromoConfig | null>(null);
  const [socialLinks, setSocialLinks] = useState<SocialLinks>(DEFAULT_SOCIAL_LINKS);
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        const data = (await res.json()) as AuthStatusResponse;
        setNeedsSetup(Boolean(data.needsSetup));
      }
    } catch {
      // Leave form available with fallback error message on submit
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOverview = useCallback(
    async (activeToken: string) => {
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        if (res.status === 401) {
          setToken(null);
          setAdminEmail(null);
          onNotify('Tu sesión expiró. Vuelve a iniciar sesión.');
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as {
            products: Product[];
            promo: PromoConfig;
            socialLinks?: SocialLinks;
            orders: OrderRecord[];
          };
          const nextSocial = data.socialLinks ?? DEFAULT_SOCIAL_LINKS;
          setProducts(data.products);
          setPromo(data.promo);
          setSocialLinks(nextSocial);
          setOrders(data.orders);
          onCatalogSync(data.products, data.promo, nextSocial);
        }
      } catch {
        onNotify('No se pudieron cargar los datos de administración.');
      }
    },
    [onCatalogSync, onNotify]
  );

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    if (token) {
      loadOverview(token);
    }
  }, [token, loadOverview]);

  async function handleLogout() {
    const currentToken = token;
    setToken(null);
    setAdminEmail(null);
    if (currentToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${currentToken}` },
        });
      } catch {
        // Ignore network error on logout
      }
    }
    onNotify('Sesión cerrada.');
  }

  function handleDataUpdated(
    nextProducts: Product[],
    nextPromo: PromoConfig,
    nextSocialLinks: SocialLinks,
    nextOrders: OrderRecord[]
  ) {
    setProducts(nextProducts);
    setPromo(nextPromo);
    setSocialLinks(nextSocialLinks);
    setOrders(nextOrders);
    onCatalogSync(nextProducts, nextPromo, nextSocialLinks);
  }

  if (loading || (token && !promo)) {
    return (
      <section className="max-w-7xl mx-auto px-page-margin py-section text-center">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Cargando panel de administración...
        </p>
      </section>
    );
  }

  if (!token || !adminEmail || !promo) {
    return (
      <AdminAuthView
        needsSetup={needsSetup}
        onAuthenticated={(newToken, email) => {
          setNeedsSetup(false);
          setToken(newToken);
          setAdminEmail(email);
          onNotify('Bienvenido al panel de administración.');
        }}
        onBackToStore={onBackToStore}
      />
    );
  }

  return (
    <AdminDashboard
      adminEmail={adminEmail}
      token={token}
      products={products}
      promo={promo}
      socialLinks={socialLinks}
      orders={orders}
      onDataUpdated={handleDataUpdated}
      onSessionExpired={() => {
        setToken(null);
        setAdminEmail(null);
        onNotify('Tu sesión expiró. Vuelve a iniciar sesión.');
      }}
      onLogout={handleLogout}
      onBackToStore={onBackToStore}
      onNotify={onNotify}
    />
  );
}
