import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildWhatsAppMessage,
  buildWhatsAppOrderUrl,
  CartItem,
  COURIER_BRANCH_GROUPS,
  DeliveryMode,
  formatPrice,
  OnlineOrderInfo,
} from '../data/products';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  deliveryMode: DeliveryMode;
  onlineInfo: OnlineOrderInfo;
  whatsappLink?: string;
  onClose: () => void;
  onUpdateQty: (productId: string, shade: string, delta: number) => void;
  onRemoveItem: (productId: string, shade: string) => void;
  onDeliveryModeChange: (mode: DeliveryMode) => void;
  onOnlineInfoChange: (info: OnlineOrderInfo) => void;
  onClearCart: () => void;
  onOrderCreated?: () => void;
  onNotify: (message: string) => void;
  onBrowseCatalog: () => void;
}

interface SubmittedOrder {
  code: string;
  message: string;
  total: number;
  deliveryMode: DeliveryMode;
}

export function CartDrawer({
  isOpen,
  items,
  deliveryMode,
  onlineInfo,
  whatsappLink = '',
  onClose,
  onUpdateQty,
  onRemoveItem,
  onDeliveryModeChange,
  onOnlineInfoChange,
  onClearCart,
  onOrderCreated,
  onNotify,
  onBrowseCatalog,
}: CartDrawerProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<SubmittedOrder | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [copied, setCopied] = useState(false);

  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setFormError(null);
    }
  }, [isOpen, deliveryMode]);

  if (!isOpen) return null;

  async function handleSubmitOrder() {
    if (items.length === 0) {
      setFormError('Agrega al menos un producto para enviar tu pedido.');
      return;
    }

    if (deliveryMode === 'online') {
      if (!onlineInfo.fullName.trim()) {
        setFormError('Ingresa tu nombre completo para el envío online.');
        return;
      }
      const phoneDigits = onlineInfo.phone.replace(/\D/g, '');
      if (phoneDigits.length < 8) {
        setFormError('Ingresa un número de teléfono válido (al menos 8 dígitos).');
        return;
      }
      if (!onlineInfo.address.trim()) {
        setFormError('Ingresa la dirección de envío.');
        return;
      }
      if (!onlineInfo.branch.trim()) {
        setFormError('Selecciona una sucursal de Blu-express o Starken.');
        return;
      }
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(onlineInfo.email.trim());
      if (!emailValid) {
        setFormError('Ingresa un correo electrónico válido.');
        return;
      }
    }

    setFormError(null);
    setSubmittingOrder(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            shade: item.shade,
            qty: item.qty,
          })),
          deliveryMode,
          customer: deliveryMode === 'online' ? onlineInfo : null,
        }),
      });

      const data = (await response.json()) as {
        code?: string;
        total?: number;
        error?: string;
      };

      if (!response.ok || !data.code) {
        setFormError(data.error || 'No se pudo registrar el pedido. Intenta nuevamente.');
        return;
      }

      const finalTotal = typeof data.total === 'number' ? data.total : total;
      const message = buildWhatsAppMessage(items, deliveryMode, onlineInfo, data.code);
      setSubmittedOrder({ code: data.code, message, total: finalTotal, deliveryMode });
      setCopied(false);
      onOrderCreated?.();
    } catch {
      setFormError('Error de conexión al enviar el pedido. Intenta nuevamente.');
    } finally {
      setSubmittingOrder(false);
    }
  }

  async function handleCopyMessage() {
    if (!submittedOrder) return;
    try {
      await navigator.clipboard.writeText(submittedOrder.message);
      setCopied(true);
      onNotify('Resumen del pedido copiado al portapapeles.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Selecciona el texto para copiarlo manualmente.');
    }
  }

  function handleFinishOrder() {
    setSubmittedOrder(null);
    onClearCart();
    onClose();
    onNotify('¡Gracias! Tu carrito está listo para un nuevo pedido.');
  }

  const whatsappUrl = submittedOrder
    ? buildWhatsAppOrderUrl(whatsappLink, submittedOrder.message)
    : '#';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tu Carrito"
      className="fixed inset-0 z-50 flex justify-end bg-light-on-surface/40 animate-backdrop-in"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md bg-light-surface-container-lowest h-full flex flex-col justify-between border-l border-light-outline-variant animate-drawer-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-lg">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {submittedOrder ? 'Pedido listo' : 'Tu Carrito'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar carrito"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Confirmation Receipt State */}
          {submittedOrder ? (
            <div className="flex flex-col gap-gutter-md">
              <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-sm text-light-tertiary">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="font-title text-title-md">
                    Pedido {submittedOrder.code} generado
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {submittedOrder.deliveryMode === 'presencial'
                    ? 'Modalidad: Retiro presencial en Mall Valle.'
                    : 'Modalidad: Envío Online a la dirección indicada.'}{' '}
                  Envía este mensaje por WhatsApp o cópialo para confirmar tu compra.
                </p>
              </div>

              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md">
                <pre className="font-mono text-mono-md text-light-on-surface whitespace-pre-wrap break-words leading-relaxed">
                  {submittedOrder.message}
                </pre>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Abrir WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container transition-colors duration-150 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-light-tertiary" aria-hidden="true" />
                      <span>Mensaje copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-light-primary" aria-hidden="true" />
                      <span>Copiar resumen del pedido</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSubmittedOrder(null)}
                  className="text-center font-label text-label-sm text-light-primary hover:underline py-gutter-xs cursor-pointer"
                >
                  Volver a editar mi carrito
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Cart Items List */}
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center gap-gutter-md py-gutter-xl">
                  <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-primary">
                    <ShoppingBag className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-title text-title-md text-light-on-surface">
                      Tu carrito está vacío
                    </span>
                    <p className="font-body text-body-md text-light-on-surface-variant max-w-xs">
                      Explora nuestros labiales, rubores y accesorios para armar tu pedido.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onBrowseCatalog();
                    }}
                    className="px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-150 cursor-pointer"
                  >
                    Ver catálogo
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-md">
                  {items.map((item) => (
                    <div
                      key={`${item.productId}-${item.shade}`}
                      className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant"
                    >
                      <div className="flex items-center gap-gutter-sm min-w-0">
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-12 h-12 rounded-sm object-cover shrink-0 border border-light-outline-variant/60"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="font-title text-title-md text-light-on-surface truncate">
                            {item.name}
                          </span>
                          <span className="font-body text-body-md text-light-on-surface-variant truncate tabular-nums">
                            {item.shade} · {formatPrice(item.price)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-gutter-xs shrink-0">
                        <button
                          type="button"
                          aria-label={`Disminuir cantidad de ${item.name}`}
                          onClick={() => onUpdateQty(item.productId, item.shade, -1)}
                          className="w-7 h-7 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface inline-flex items-center justify-center hover:border-light-primary transition-colors duration-150 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <span className="font-label text-label-lg tabular-nums w-6 text-center">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Aumentar cantidad de ${item.name}`}
                          onClick={() => onUpdateQty(item.productId, item.shade, 1)}
                          className="w-7 h-7 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface inline-flex items-center justify-center hover:border-light-primary transition-colors duration-150 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Eliminar ${item.name}`}
                          onClick={() => onRemoveItem(item.productId, item.shade)}
                          className="ml-0.5 w-7 h-7 rounded-full text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/40 inline-flex items-center justify-center transition-colors duration-150 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Delivery Mode Selector */}
              {items.length > 0 && (
                <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
                  <span className="font-title text-title-md text-light-on-surface">
                    Modalidad de entrega
                  </span>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => onDeliveryModeChange('presencial')}
                      className={`px-gutter-md py-gutter-sm rounded-md font-label text-label-sm cursor-pointer transition-colors duration-150 ${
                        deliveryMode === 'presencial'
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container'
                      }`}
                    >
                      Presencial · Mall Valle
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeliveryModeChange('online')}
                      className={`px-gutter-md py-gutter-sm rounded-md font-label text-label-sm cursor-pointer transition-colors duration-150 ${
                        deliveryMode === 'online'
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container'
                      }`}
                    >
                      Envío Online
                    </button>
                  </div>

                  {deliveryMode === 'presencial' ? (
                    <p className="font-body text-body-md text-light-on-surface-variant bg-light-surface-container-low p-gutter-sm rounded-md">
                      Retiro directo en punto de entrega Mall Valle. No necesitas ingresar
                      dirección ni correo.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
                      <input
                        type="text"
                        aria-label="Nombre completo"
                        placeholder="Nombre completo"
                        value={onlineInfo.fullName}
                        onChange={(e) =>
                          onOnlineInfoChange({ ...onlineInfo, fullName: e.target.value })
                        }
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                      />
                      <input
                        type="tel"
                        aria-label="Número de teléfono"
                        placeholder="Número de teléfono (ej. +56 9 1234 5678)"
                        value={onlineInfo.phone}
                        onChange={(e) =>
                          onOnlineInfoChange({ ...onlineInfo, phone: e.target.value })
                        }
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                      />
                      <input
                        type="text"
                        aria-label="Dirección de envío"
                        placeholder="Dirección de envío"
                        value={onlineInfo.address}
                        onChange={(e) =>
                          onOnlineInfoChange({ ...onlineInfo, address: e.target.value })
                        }
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                      />
                      <select
                        aria-label="Sucursal (Blu-express o Starken)"
                        value={onlineInfo.branch}
                        onChange={(e) =>
                          onOnlineInfoChange({ ...onlineInfo, branch: e.target.value })
                        }
                        className={`w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary cursor-pointer ${
                          onlineInfo.branch ? 'text-light-on-surface' : 'text-light-outline'
                        }`}
                      >
                        <option value="">Selecciona sucursal (Blu-express / Starken)</option>
                        {COURIER_BRANCH_GROUPS.map((group) => (
                          <optgroup key={group.courier} label={group.courier}>
                            {group.branches.map((branch) => (
                              <option key={branch} value={branch} className="text-light-on-surface">
                                {branch}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      <input
                        type="email"
                        aria-label="Correo electrónico"
                        placeholder="Correo electrónico"
                        value={onlineInfo.email}
                        onChange={(e) =>
                          onOnlineInfoChange({ ...onlineInfo, email: e.target.value })
                        }
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                      />
                    </div>
                  )}

                  {formError && (
                    <p
                      role="alert"
                      className="font-body text-body-md text-light-error bg-light-error-container/50 px-gutter-sm py-gutter-xs rounded-md"
                    >
                      {formError}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="p-gutter-lg flex flex-col gap-gutter-md border-t border-light-outline-variant bg-light-surface-container-lowest">
          <div className="flex items-center justify-between">
            <span className="font-title text-title-md text-light-on-surface">Total</span>
            <span className="font-title text-title-lg text-light-primary tabular-nums">
              {formatPrice(submittedOrder ? submittedOrder.total : total)}
            </span>
          </div>

          {submittedOrder ? (
            <button
              type="button"
              onClick={handleFinishOrder}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-tertiary text-light-on-tertiary font-label text-label-lg hover:bg-light-tertiary-container transition-colors duration-150 cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Listo, vaciar carrito</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={items.length === 0 || submittingOrder}
              onClick={handleSubmitOrder}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-primary text-light-on-primary font-body hover:bg-light-primary-container disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-light-primary"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span className="text-label-lg">
                {submittingOrder ? 'Registrando pedido...' : 'Enviar pedido por WhatsApp'}
              </span>
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
