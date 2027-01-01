import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Image as ImageIcon,
  LogOut,
  Minus,
  Package,
  Pencil,
  Plus,
  ShoppingBag,
  Share2,
  Tag,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {
  DEFAULT_SOCIAL_LINKS,
  formatPrice,
  isSafeExternalUrl,
  isSafeImageUrl,
  normalizeWhatsAppUrl,
  OrderRecord,
  OrderStatus,
  Product,
  PRODUCT_IMAGE_PRESETS,
  PromoConfig,
  SocialLinks,
} from '../data/products';
import { AdminProductForm, ProductPayload } from './AdminProductForm';
import { PromoMedia } from './PromoMedia';
import { SafeImage } from './SafeImage';

type AdminTab = 'productos' | 'promociones' | 'pedidos' | 'redes';

interface AdminDashboardProps {
  adminEmail: string;
  token: string;
  products: Product[];
  promo: PromoConfig;
  socialLinks: SocialLinks;
  orders: OrderRecord[];
  onDataUpdated: (
    products: Product[],
    promo: PromoConfig,
    socialLinks: SocialLinks,
    orders: OrderRecord[]
  ) => void;
  onSessionExpired: () => void;
  onLogout: () => void;
  onBackToStore: () => void;
  onNotify: (message: string) => void;
}

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  pendiente: 'text-light-primary border-light-primary bg-light-surface-container-low',
  confirmado: 'text-light-on-secondary-container border-light-secondary-container bg-light-secondary-container/40',
  entregado: 'text-light-tertiary border-light-tertiary/40 bg-light-tertiary-container/10',
  cancelado: 'text-light-error border-light-error/40 bg-light-error-container/40',
};

export function AdminDashboard({
  adminEmail,
  token,
  products,
  promo,
  socialLinks,
  orders,
  onDataUpdated,
  onSessionExpired,
  onLogout,
  onBackToStore,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('productos');
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [promoDraft, setPromoDraft] = useState<PromoConfig>(promo);
  const [savingPromo, setSavingPromo] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const mediaFileInputRef = useRef<HTMLInputElement | null>(null);

  const [socialDraft, setSocialDraft] = useState<SocialLinks>(socialLinks);
  const [savingSocial, setSavingSocial] = useState(false);
  const [socialError, setSocialError] = useState<string | null>(null);

  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const offerCount = products.filter((p) => p.isOffer).length;
  const lowStockCount = products.filter((p) => p.stock <= 5).length;

  function authHeaders(extra?: Record<string, string>) {
    return {
      Authorization: `Bearer ${token}`,
      ...extra,
    };
  }

  async function refreshOverview() {
    const res = await fetch('/api/admin/overview', {
      headers: authHeaders(),
    });
    if (res.status === 401) {
      onSessionExpired();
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
      onDataUpdated(data.products, data.promo, nextSocial, data.orders);
      setPromoDraft(data.promo);
      setSocialDraft(nextSocial);
    }
  }

  async function handleSaveProduct(payload: ProductPayload): Promise<string | null> {
    setSavingProduct(true);
    try {
      const isEdit = Boolean(editingProduct);
      const url = isEdit ? `/api/admin/products/${editingProduct!.id}` : '/api/admin/products';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        onSessionExpired();
        return null;
      }

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        return data.error || 'No se pudo guardar el producto.';
      }

      await refreshOverview();
      setEditingProduct(undefined);
      onNotify(isEdit ? 'Producto actualizado correctamente.' : 'Producto agregado al catálogo.');
      return null;
    } catch {
      return 'Error de conexión con el servidor.';
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleQuickStockChange(product: Product, delta: number) {
    const nextStock = Math.max(0, product.stock + delta);
    if (nextStock === product.stock) return;

    const payload: ProductPayload = {
      sku: product.sku,
      name: product.name,
      category: product.category,
      description: product.description,
      fullDescription: product.fullDescription,
      finish: product.finish,
      price: product.price,
      originalPrice: product.originalPrice,
      isOffer: product.isOffer,
      isNew: product.badges.some((b) => b.variant === 'new'),
      stock: nextStock,
      shadeLabelPrefix: product.shadeLabelPrefix,
      shades: product.shades,
      benefits: product.benefits,
      imageUrl: product.imageUrl,
    };

    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });

    if (res.status === 401) {
      onSessionExpired();
      return;
    }

    if (res.ok) {
      await refreshOverview();
    }
  }

  async function handleToggleProductOffer(product: Product) {
    const nextIsOffer = !product.isOffer;
    const payload: ProductPayload = {
      sku: product.sku,
      name: product.name,
      category: product.category,
      description: product.description,
      fullDescription: product.fullDescription,
      finish: product.finish,
      price: product.price,
      originalPrice: nextIsOffer
        ? product.originalPrice ?? Math.round(product.price * 1.2)
        : undefined,
      isOffer: nextIsOffer,
      isNew: product.badges.some((b) => b.variant === 'new'),
      stock: product.stock,
      shadeLabelPrefix: product.shadeLabelPrefix,
      shades: product.shades,
      benefits: product.benefits,
      imageUrl: product.imageUrl,
    };

    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });

    if (res.status === 401) {
      onSessionExpired();
      return;
    }

    if (res.ok) {
      await refreshOverview();
      onNotify(
        nextIsOffer
          ? `${product.name} agregado a ofertas.`
          : `${product.name} quitado de ofertas.`
      );
    }
  }

  async function handleDeleteProduct(productId: string) {
    const res = await fetch(`/api/admin/products/${productId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.status === 401) {
      onSessionExpired();
      return;
    }
    if (res.ok) {
      setConfirmDeleteId(null);
      await refreshOverview();
      onNotify('Producto eliminado del catálogo.');
    }
  }

  async function handleUploadPromoMedia(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMediaError(null);
    const maxBytes = 25 * 1024 * 1024;
    if (file.size > maxBytes) {
      setMediaError('El archivo supera el máximo permitido de 25 MB.');
      return;
    }

    const allowed = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/webm',
      'video/quicktime',
    ];
    if (!allowed.includes(file.type.toLowerCase())) {
      setMediaError('Formato no soportado. Sube una foto (JPG, PNG, WebP, GIF) o video (MP4, WebM, MOV).');
      return;
    }

    setUploadingMedia(true);
    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': file.type.toLowerCase() }),
        body: file,
      });

      if (res.status === 401) {
        onSessionExpired();
        return;
      }

      const data = (await res.json()) as {
        url?: string;
        mediaType?: 'image' | 'video';
        error?: string;
      };

      if (!res.ok || !data.url || !data.mediaType) {
        setMediaError(data.error || 'No se pudo subir el archivo.');
        return;
      }

      setPromoDraft((prev) => ({
        ...prev,
        mediaType: data.mediaType!,
        mediaUrl: data.url!,
      }));
      onNotify(
        data.mediaType === 'video'
          ? 'Video cargado. Haz clic en "Guardar promoción" para publicarlo.'
          : 'Foto cargada. Haz clic en "Guardar promoción" para publicarla.'
      );
    } catch {
      setMediaError('Error de conexión al subir el archivo.');
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleSavePromo(e: React.FormEvent) {
    e.preventDefault();
    setMediaError(null);
    if (!isSafeImageUrl(promoDraft.mediaUrl)) {
      setMediaError('Ingresa una URL http(s) válida o sube una foto/video.');
      return;
    }

    setSavingPromo(true);
    try {
      const res = await fetch('/api/admin/promo', {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(promoDraft),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      if (res.ok) {
        await refreshOverview();
        onNotify('Promoción actualizada y visible en la tienda.');
      } else {
        const data = (await res.json()) as { error?: string };
        onNotify(data.error || 'No se pudo guardar la promoción.');
      }
    } finally {
      setSavingPromo(false);
    }
  }

  async function handleUpdateOrderStatus(orderId: string, status: OrderStatus) {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status }),
    });
    if (res.status === 401) {
      onSessionExpired();
      return;
    }
    if (res.ok) {
      await refreshOverview();
      onNotify('Estado del pedido actualizado.');
    }
  }

  return (
    <section className="max-w-7xl mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md pb-gutter-lg border-b border-light-outline-variant">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
            Panel de Administración
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Sesión iniciada como <strong className="text-light-on-surface">{adminEmail}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 text-light-primary" aria-hidden="true" />
            <span>Ver tienda</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-primary font-label text-label-sm hover:bg-light-surface-container transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Productos</span>
          <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
            {products.length}
          </span>
        </div>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Stock total</span>
          <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
            {totalStock}
          </span>
        </div>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">En oferta</span>
          <span className="font-headline text-headline-md text-light-primary tabular-nums">
            {offerCount}
          </span>
        </div>
        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Stock bajo</span>
          <span
            className={`font-headline text-headline-md tabular-nums ${
              lowStockCount > 0 ? 'text-light-error' : 'text-light-tertiary'
            }`}
          >
            {lowStockCount}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div
          className="inline-flex flex-wrap items-center gap-gutter-xs p-1 rounded-full bg-light-surface-container-low border border-light-outline-variant"
          role="tablist"
          aria-label="Secciones de administración"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'productos'}
            onClick={() => setActiveTab('productos')}
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-sm transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              activeTab === 'productos'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <Package className="w-4 h-4" aria-hidden="true" />
            <span>Productos</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'promociones'}
            onClick={() => setActiveTab('promociones')}
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-sm transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              activeTab === 'promociones'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <Tag className="w-4 h-4" aria-hidden="true" />
            <span>Promociones</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pedidos'}
            onClick={() => setActiveTab('pedidos')}
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-sm transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              activeTab === 'pedidos'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">Pedidos ({orders.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'redes'}
            onClick={() => setActiveTab('redes')}
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-sm transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              activeTab === 'redes'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>Redes</span>
          </button>
        </div>

        {activeTab === 'productos' && (
          <button
            type="button"
            onClick={() => setEditingProduct(null)}
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Nuevo producto</span>
          </button>
        )}
      </div>

      {/* Tab 1: Products & Inventory */}
      {activeTab === 'productos' && (
        <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant">
                  Producto
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant">
                  SKU
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant">
                  Categoría
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant">
                  Precio
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant">
                  Stock
                </th>
                <th className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant text-right">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/60">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-light-surface-container-low/50">
                  <td className="py-gutter-sm px-gutter-md">
                    <div className="flex items-center gap-gutter-sm">
                      <SafeImage
                        src={product.imageUrl}
                        alt={product.imageAlt}
                        className="w-11 h-11 rounded-md object-cover border border-light-outline-variant shrink-0"
                      />
                      <div className="flex flex-col">
                        <span className="font-title text-title-md text-light-on-surface">
                          {product.name}
                        </span>
                        <span className="font-body text-body-md text-light-on-surface-variant">
                          {product.isOffer ? 'En oferta' : 'Precio normal'}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-light-on-surface-variant">
                    {product.sku}
                  </td>

                  <td className="py-gutter-sm px-gutter-md font-body text-body-md text-light-on-surface capitalize">
                    {product.category}
                  </td>

                  <td className="py-gutter-sm px-gutter-md">
                    <div className="flex flex-col">
                      <span className="font-title text-title-md text-light-on-surface tabular-nums">
                        {formatPrice(product.price)}
                      </span>
                      {product.originalPrice && (
                        <span className="font-body text-label-sm text-light-on-surface-variant line-through tabular-nums">
                          {formatPrice(product.originalPrice)}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="py-gutter-sm px-gutter-md">
                    <div className="inline-flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        aria-label={`Reducir stock de ${product.name}`}
                        onClick={() => handleQuickStockChange(product, -1)}
                        className="w-7 h-7 rounded-full border border-light-outline-variant bg-light-surface-container-lowest inline-flex items-center justify-center hover:border-light-primary cursor-pointer"
                      >
                        <Minus className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <span
                        className={`font-label text-label-lg tabular-nums w-8 text-center ${
                          product.stock <= 5 ? 'text-light-error' : 'text-light-tertiary'
                        }`}
                      >
                        {product.stock}
                      </span>
                      <button
                        type="button"
                        aria-label={`Aumentar stock de ${product.name}`}
                        onClick={() => handleQuickStockChange(product, 1)}
                        className="w-7 h-7 rounded-full border border-light-outline-variant bg-light-surface-container-lowest inline-flex items-center justify-center hover:border-light-primary cursor-pointer"
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </td>

                  <td className="py-gutter-sm px-gutter-md text-right">
                    {confirmDeleteId === product.id ? (
                      <div className="inline-flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product.id)}
                          className="px-gutter-sm py-1 rounded-full bg-light-error text-light-on-error font-label text-label-sm cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-gutter-sm py-1 rounded-full border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => setEditingProduct(product)}
                          aria-label={`Editar ${product.name}`}
                          className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary font-label text-label-sm cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(product.id)}
                          aria-label={`Eliminar ${product.name}`}
                          className="w-8 h-8 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-error hover:border-light-error inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Promotions */}
      {activeTab === 'promociones' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <form
            onSubmit={handleSavePromo}
            className="lg:col-span-6 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Banner de campaña
            </h2>

            <label className="inline-flex items-center gap-gutter-sm font-label text-label-lg text-light-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={promoDraft.active}
                onChange={(e) => setPromoDraft({ ...promoDraft, active: e.target.checked })}
                className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span>Mostrar campaña activa en Inicio y Promociones</span>
            </label>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-sm text-light-on-surface">Etiqueta</label>
              <input
                type="text"
                value={promoDraft.badgeLabel}
                onChange={(e) => setPromoDraft({ ...promoDraft, badgeLabel: e.target.value })}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-sm text-light-on-surface">Titular</label>
              <input
                type="text"
                value={promoDraft.headline}
                onChange={(e) => setPromoDraft({ ...promoDraft, headline: e.target.value })}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-sm text-light-on-surface">Descripción</label>
              <textarea
                rows={3}
                value={promoDraft.description}
                onChange={(e) => setPromoDraft({ ...promoDraft, description: e.target.value })}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-sm text-light-on-surface">
                Texto del botón
              </label>
              <input
                type="text"
                value={promoDraft.ctaLabel}
                onChange={(e) => setPromoDraft({ ...promoDraft, ctaLabel: e.target.value })}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
              />
            </div>

            {/* Promo Photo or Video */}
            <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
              <span className="font-label text-label-sm text-light-on-surface">
                Foto o video de la promoción
              </span>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setPromoDraft({ ...promoDraft, mediaType: 'image' })}
                  className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md font-label text-label-sm border transition-colors duration-150 cursor-pointer ${
                    promoDraft.mediaType === 'image'
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" aria-hidden="true" />
                  <span>Foto</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPromoDraft({ ...promoDraft, mediaType: 'video' })}
                  className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md font-label text-label-sm border transition-colors duration-150 cursor-pointer ${
                    promoDraft.mediaType === 'video'
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  <Video className="w-4 h-4" aria-hidden="true" />
                  <span>Video</span>
                </button>
              </div>

              <div className="rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface-container-low h-48">
                <PromoMedia promo={promoDraft} className="w-full h-48 object-cover" />
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <input
                  ref={mediaFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                  onChange={handleUploadPromoMedia}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingMedia}
                  onClick={() => mediaFileInputRef.current?.click()}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-primary font-label text-label-sm hover:bg-light-surface-container disabled:opacity-60 cursor-pointer"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {uploadingMedia ? 'Subiendo archivo...' : 'Subir foto o video'}
                  </span>
                </button>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  JPG, PNG, WebP, GIF, MP4, WebM o MOV (máx. 25 MB)
                </span>
              </div>

              {promoDraft.mediaType === 'image' && (
                <div className="flex flex-wrap gap-gutter-xs">
                  {PRODUCT_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() =>
                        setPromoDraft({
                          ...promoDraft,
                          mediaType: 'image',
                          mediaUrl: preset.url,
                        })
                      }
                      className={`px-gutter-sm py-1 rounded-full font-label text-label-sm border transition-colors duration-150 cursor-pointer ${
                        promoDraft.mediaUrl === preset.url
                          ? 'bg-light-primary text-light-on-primary border-light-primary'
                          : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}

              <input
                type="text"
                aria-label="URL de foto o video"
                value={promoDraft.mediaUrl}
                onChange={(e) => setPromoDraft({ ...promoDraft, mediaUrl: e.target.value })}
                placeholder={
                  promoDraft.mediaType === 'video'
                    ? 'O pega un enlace directo .mp4 / .webm (https://...)'
                    : 'O pega un enlace de imagen (https://...)'
                }
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
              />

              {mediaError && (
                <p
                  role="alert"
                  className="font-body text-body-md text-light-error bg-light-error-container/50 px-gutter-sm py-gutter-xs rounded-md"
                >
                  {mediaError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={savingPromo || uploadingMedia}
              className="self-start inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{savingPromo ? 'Guardando...' : 'Guardar promoción'}</span>
            </button>
          </form>

          <div className="lg:col-span-6 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Productos en oferta
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Activa o desactiva qué productos aparecen en &quot;Solo ofertas&quot;.
              </p>
            </div>

            <div className="flex flex-col divide-y divide-light-outline-variant/60">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="py-gutter-sm flex items-center justify-between gap-gutter-md"
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.imageAlt}
                      className="w-10 h-10 rounded-md object-cover border border-light-outline-variant shrink-0"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-light-on-surface truncate">
                        {product.name}
                      </span>
                      <span className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
                        {formatPrice(product.price)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleProductOffer(product)}
                    className={`px-gutter-md py-1 rounded-full font-label text-label-sm border transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                      product.isOffer
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-light-primary'
                    }`}
                  >
                    {product.isOffer ? 'En oferta' : 'Activar oferta'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Orders */}
      {activeTab === 'pedidos' && (
        <div className="flex flex-col gap-gutter-md">
          {orders.length === 0 ? (
            <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <ShoppingBag className="w-8 h-8 text-light-primary/70" aria-hidden="true" />
              <h2 className="font-title text-title-md text-light-on-surface">
                Aún no hay pedidos registrados
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                Cuando un cliente confirme su pedido por WhatsApp desde el carrito, aparecerá aquí
                con sus productos, modalidad de entrega y total.
              </p>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-sm border-b border-light-outline-variant">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="font-mono text-title-md text-light-on-surface">
                      {order.code}
                    </span>
                    <span aria-hidden="true" className="text-light-outline-variant">
                      ·
                    </span>
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      {new Date(order.createdAt).toLocaleString('es-CL', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                    <span aria-hidden="true" className="text-light-outline-variant">
                      ·
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface">
                      {order.deliveryMode === 'presencial'
                        ? 'Retiro Mall Valle'
                        : 'Envío Online'}
                    </span>
                  </div>

                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-title text-title-lg text-light-primary tabular-nums">
                      {formatPrice(order.total)}
                    </span>
                    <select
                      aria-label={`Estado del pedido ${order.code}`}
                      value={order.status}
                      onChange={(e) =>
                        handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                      }
                      className={`rounded-full border px-gutter-sm py-1 font-label text-label-sm cursor-pointer focus:outline-none ${
                        ORDER_STATUS_STYLES[order.status]
                      }`}
                    >
                      {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((statusKey) => (
                        <option key={statusKey} value={statusKey}>
                          {ORDER_STATUS_LABELS[statusKey]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md">
                  <ul className="md:col-span-8 flex flex-col gap-1">
                    {order.items.map((item, idx) => (
                      <li
                        key={`${item.productId}-${item.shade}-${idx}`}
                        className="font-body text-body-md text-light-on-surface flex items-center justify-between gap-gutter-md"
                      >
                        <span>
                          <strong className="tabular-nums">{item.qty}x</strong> {item.name} ({item.shade})
                          <span className="ml-2 font-mono text-label-sm text-light-on-surface-variant">
                            {item.sku}
                          </span>
                        </span>
                        <span className="tabular-nums text-light-on-surface-variant">
                          {formatPrice(item.unitPrice * item.qty)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {order.customer && (
                    <div className="md:col-span-4 rounded-md bg-light-surface-container-low p-gutter-sm text-body-md text-light-on-surface-variant flex flex-col gap-0.5">
                      <span className="font-label text-label-sm text-light-on-surface">
                        Datos de envío
                      </span>
                      <span>{order.customer.fullName}</span>
                      {order.customer.phone && <span>{order.customer.phone}</span>}
                      <span>{order.customer.address}</span>
                      {order.customer.branch && (
                        <span className="font-label text-label-sm text-light-primary">
                          {order.customer.branch}
                        </span>
                      )}
                      <span>{order.customer.email}</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Social Links */}
      {activeTab === 'redes' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSocialError(null);

            const waTrim = socialDraft.whatsapp.trim();
            const igTrim = socialDraft.instagram.trim();
            const fbTrim = socialDraft.facebook.trim();

            if (waTrim && !normalizeWhatsAppUrl(waTrim)) {
              setSocialError('Ingresa un enlace https://wa.me/... o un número de WhatsApp válido.');
              return;
            }
            if (igTrim && !isSafeExternalUrl(igTrim)) {
              setSocialError('Ingresa un enlace de Instagram válido que comience con https://');
              return;
            }
            if (fbTrim && !isSafeExternalUrl(fbTrim)) {
              setSocialError('Ingresa un enlace de Facebook válido que comience con https://');
              return;
            }

            setSavingSocial(true);
            try {
              const res = await fetch('/api/admin/social', {
                method: 'PUT',
                headers: authHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify({
                  whatsapp: waTrim,
                  instagram: igTrim,
                  facebook: fbTrim,
                }),
              });
              if (res.status === 401) {
                onSessionExpired();
                return;
              }
              const data = (await res.json()) as { error?: string };
              if (!res.ok) {
                setSocialError(data.error || 'No se pudieron guardar los enlaces.');
                return;
              }
              await refreshOverview();
              onNotify('Enlaces de redes actualizados.');
            } catch {
              setSocialError('Error de conexión con el servidor.');
            } finally {
              setSavingSocial(false);
            }
          }}
          className="max-w-2xl rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Enlaces de WhatsApp, Instagram y Facebook
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Deja vacío cualquier campo que no quieras mostrar. Cada botón se activa en la tienda
              únicamente cuando tiene un enlace guardado.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="social-whatsapp"
                className="font-label text-label-sm text-light-on-surface"
              >
                WhatsApp (número o enlace)
              </label>
              <span
                className={`font-label text-label-sm ${
                  socialLinks.whatsapp ? 'text-light-tertiary' : 'text-light-outline'
                }`}
              >
                {socialLinks.whatsapp ? 'Activo en tienda' : 'Oculto'}
              </span>
            </div>
            <input
              id="social-whatsapp"
              type="text"
              value={socialDraft.whatsapp}
              onChange={(e) => setSocialDraft({ ...socialDraft, whatsapp: e.target.value })}
              placeholder="Ej. +56 9 1234 5678 o https://wa.me/56912345678"
              className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="social-instagram"
                className="font-label text-label-sm text-light-on-surface"
              >
                Instagram
              </label>
              <span
                className={`font-label text-label-sm ${
                  socialLinks.instagram ? 'text-light-tertiary' : 'text-light-outline'
                }`}
              >
                {socialLinks.instagram ? 'Activo en tienda' : 'Oculto'}
              </span>
            </div>
            <input
              id="social-instagram"
              type="url"
              value={socialDraft.instagram}
              onChange={(e) => setSocialDraft({ ...socialDraft, instagram: e.target.value })}
              placeholder="https://instagram.com/tu_cuenta"
              className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="social-facebook"
                className="font-label text-label-sm text-light-on-surface"
              >
                Facebook
              </label>
              <span
                className={`font-label text-label-sm ${
                  socialLinks.facebook ? 'text-light-tertiary' : 'text-light-outline'
                }`}
              >
                {socialLinks.facebook ? 'Activo en tienda' : 'Oculto'}
              </span>
            </div>
            <input
              id="social-facebook"
              type="url"
              value={socialDraft.facebook}
              onChange={(e) => setSocialDraft({ ...socialDraft, facebook: e.target.value })}
              placeholder="https://facebook.com/tu_pagina"
              className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
            />
          </div>

          {socialError && (
            <p
              role="alert"
              className="font-body text-body-md text-light-error bg-light-error-container/50 px-gutter-sm py-gutter-xs rounded-md"
            >
              {socialError}
            </p>
          )}

          <button
            type="submit"
            disabled={savingSocial}
            className="self-start inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{savingSocial ? 'Guardando...' : 'Guardar redes'}</span>
          </button>
        </form>
      )}

      {editingProduct !== undefined && (
        <AdminProductForm
          initialProduct={editingProduct}
          saving={savingProduct}
          onSave={handleSaveProduct}
          onCancel={() => setEditingProduct(undefined)}
        />
      )}
    </section>
  );
}
