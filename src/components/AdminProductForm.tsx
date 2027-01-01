import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  isSafeImageUrl,
  Product,
  PRODUCT_IMAGE_PRESETS,
  ProductCategory,
  ProductShade,
  SHADE_SWATCH_PRESETS,
} from '../data/products';

export interface ProductPayload {
  sku: string;
  name: string;
  category: ProductCategory;
  description: string;
  fullDescription: string;
  finish: string;
  price: number;
  originalPrice?: number;
  isOffer: boolean;
  isNew: boolean;
  stock: number;
  shadeLabelPrefix: 'Tono' | 'Color';
  shades: ProductShade[];
  benefits: string[];
  imageUrl: string;
}

interface AdminProductFormProps {
  initialProduct?: Product | null;
  saving: boolean;
  onSave: (payload: ProductPayload) => Promise<string | null>;
  onCancel: () => void;
}

export function AdminProductForm({
  initialProduct,
  saving,
  onSave,
  onCancel,
}: AdminProductFormProps) {
  const [name, setName] = useState(initialProduct?.name ?? '');
  const [sku, setSku] = useState(initialProduct?.sku ?? '');
  const [category, setCategory] = useState<ProductCategory>(initialProduct?.category ?? 'labios');
  const [description, setDescription] = useState(initialProduct?.description ?? '');
  const [fullDescription, setFullDescription] = useState(initialProduct?.fullDescription ?? '');
  const [finish, setFinish] = useState(initialProduct?.finish ?? '');
  const [price, setPrice] = useState(initialProduct ? String(initialProduct.price) : '');
  const [originalPrice, setOriginalPrice] = useState(
    initialProduct?.originalPrice ? String(initialProduct.originalPrice) : ''
  );
  const [stock, setStock] = useState(initialProduct ? String(initialProduct.stock) : '10');
  const [isOffer, setIsOffer] = useState(initialProduct?.isOffer ?? false);
  const [isNew, setIsNew] = useState(
    initialProduct?.badges.some((b) => b.variant === 'new') ?? false
  );
  const [shadeLabelPrefix, setShadeLabelPrefix] = useState<'Tono' | 'Color'>(
    initialProduct?.shadeLabelPrefix ?? 'Tono'
  );
  const [shades, setShades] = useState<ProductShade[]>(
    initialProduct?.shades.length
      ? initialProduct.shades
      : [{ name: 'Rosa Frambuesa', swatchClass: 'bg-light-primary' }]
  );
  const [newShadeName, setNewShadeName] = useState('');
  const [newShadeClass, setNewShadeClass] = useState(SHADE_SWATCH_PRESETS[0].swatchClass);
  const [benefitsText, setBenefitsText] = useState(
    initialProduct?.benefits.join('\n') ?? ''
  );
  const [imageUrl, setImageUrl] = useState(
    initialProduct?.imageUrl ?? PRODUCT_IMAGE_PRESETS[0].url
  );
  const [error, setError] = useState<string | null>(null);

  function handleAddShade() {
    const trimmed = newShadeName.trim();
    if (!trimmed) return;
    if (shades.length >= 8) return;
    setShades((prev) => [
      ...prev,
      {
        name: trimmed,
        swatchClass: newShadeClass,
        hasBorder: newShadeClass !== 'bg-light-primary',
      },
    ]);
    setNewShadeName('');
  }

  function handleRemoveShade(index: number) {
    setShades((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !sku.trim() || !description.trim()) {
      setError('Completa nombre, código SKU y descripción corta.');
      return;
    }

    const parsedPrice = Math.round(Number(price));
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Ingresa un precio válido mayor a 0.');
      return;
    }

    const parsedStock = Math.round(Number(stock));
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setError('Ingresa un stock válido (0 o más).');
      return;
    }

    if (shades.length === 0) {
      setError('Agrega al menos un tono o color.');
      return;
    }

    if (!isSafeImageUrl(imageUrl)) {
      setError('La imagen debe ser una URL http(s) o una ruta local válida.');
      return;
    }

    const parsedOrig =
      isOffer && originalPrice.trim() ? Math.round(Number(originalPrice)) : undefined;

    const payload: ProductPayload = {
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      category,
      description: description.trim(),
      fullDescription: fullDescription.trim() || description.trim(),
      finish: finish.trim() || 'Acabado Crown Star',
      price: parsedPrice,
      originalPrice:
        parsedOrig && Number.isFinite(parsedOrig) && parsedOrig > parsedPrice
          ? parsedOrig
          : undefined,
      isOffer,
      isNew,
      stock: parsedStock,
      shadeLabelPrefix,
      shades,
      benefits: benefitsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 6),
      imageUrl: imageUrl.trim(),
    };

    const serverError = await onSave(payload);
    if (serverError) {
      setError(serverError);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialProduct ? 'Editar producto' : 'Nuevo producto'}
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-on-surface/45 animate-backdrop-in"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg sm:p-gutter-xl animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-md mb-gutter-lg">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            {initialProduct ? `Editar ${initialProduct.name}` : 'Nuevo producto'}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar formulario"
            className="w-9 h-9 rounded-full bg-light-surface-container-low border border-light-outline-variant inline-flex items-center justify-center text-light-on-surface hover:bg-light-surface-container cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="sm:col-span-2 flex flex-col gap-gutter-xs">
              <label className="font-label text-label-sm text-light-on-surface">Nombre</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Delineador Seda Rose"
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-sm text-light-on-surface">Código SKU</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="DEL1"
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-md focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-sm text-light-on-surface">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
              >
                <option value="labios">Labios</option>
                <option value="rostro">Rostro</option>
                <option value="accesorios">Accesorios</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-sm text-light-on-surface">Precio (CLP)</label>
              <input
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="11900"
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md tabular-nums focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-sm text-light-on-surface">Stock</label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="15"
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md tabular-nums focus:outline-none focus:border-light-primary"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-lg py-gutter-xs">
            <label className="inline-flex items-center gap-gutter-sm font-label text-label-sm text-light-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={isOffer}
                onChange={(e) => setIsOffer(e.target.checked)}
                className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span>En oferta</span>
            </label>

            <label className="inline-flex items-center gap-gutter-sm font-label text-label-sm text-light-on-surface cursor-pointer">
              <input
                type="checkbox"
                checked={isNew}
                onChange={(e) => setIsNew(e.target.checked)}
                className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span>Etiqueta &quot;Nuevo&quot;</span>
            </label>

            {isOffer && (
              <div className="flex items-center gap-gutter-sm">
                <label className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                  Precio anterior:
                </label>
                <input
                  type="number"
                  min={1}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="14900"
                  className="w-28 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-1 text-body-md tabular-nums focus:outline-none focus:border-light-primary"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-sm text-light-on-surface">
              Descripción corta
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Mate aterciopelado de alta fijación e hidratación."
              className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-sm text-light-on-surface">
              Descripción detallada (opcional)
            </label>
            <textarea
              rows={2}
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
              placeholder="Detalles de la fórmula y aplicación..."
              className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-sm text-light-on-surface">Acabado</label>
              <input
                type="text"
                value={finish}
                onChange={(e) => setFinish(e.target.value)}
                placeholder="Ej. Mate aterciopelado"
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-sm text-light-on-surface">
                Etiqueta de variante
              </label>
              <select
                value={shadeLabelPrefix}
                onChange={(e) => setShadeLabelPrefix(e.target.value as 'Tono' | 'Color')}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
              >
                <option value="Tono">Tono</option>
                <option value="Color">Color</option>
              </select>
            </div>
          </div>

          {/* Shades Editor */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface pt-gutter-xs">
              {shadeLabelPrefix === 'Tono' ? 'Tonos disponibles' : 'Colores disponibles'}
            </span>

            <div className="flex flex-wrap gap-gutter-xs">
              {shades.map((shade, idx) => (
                <span
                  key={`${shade.name}-${idx}`}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm text-light-on-surface"
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full ${shade.swatchClass} ${
                      shade.hasBorder ? 'border border-light-outline-variant' : ''
                    }`}
                  />
                  <span>{shade.name}</span>
                  <button
                    type="button"
                    aria-label={`Quitar ${shade.name}`}
                    onClick={() => handleRemoveShade(idx)}
                    className="text-light-outline hover:text-light-error cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <input
                type="text"
                value={newShadeName}
                onChange={(e) => setNewShadeName(e.target.value)}
                placeholder="Nuevo tono o color..."
                className="flex-1 min-w-[160px] rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-1.5 text-body-md focus:outline-none focus:border-light-primary"
              />
              <div className="flex items-center gap-1.5">
                {SHADE_SWATCH_PRESETS.map((preset) => (
                  <button
                    key={preset.swatchClass}
                    type="button"
                    aria-label={preset.label}
                    onClick={() => setNewShadeClass(preset.swatchClass)}
                    className={`w-6 h-6 rounded-full cursor-pointer ${preset.swatchClass} ${
                      newShadeClass === preset.swatchClass
                        ? 'ring-2 ring-offset-2 ring-light-primary'
                        : preset.hasBorder
                          ? 'border border-light-outline-variant'
                          : ''
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleAddShade}
                className="inline-flex items-center gap-1 px-gutter-md py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-primary font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Agregar</span>
              </button>
            </div>
          </div>

          {/* Image Selector */}
          <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant">
            <label className="font-label text-label-sm text-light-on-surface pt-gutter-xs">
              Imagen del producto
            </label>
            <div className="flex flex-wrap gap-gutter-xs">
              {PRODUCT_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`px-gutter-sm py-1 rounded-full font-label text-label-sm border transition-colors duration-150 cursor-pointer ${
                    imageUrl === preset.url
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://... o /src/assets/images/..."
              className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-sm text-light-on-surface">
              Beneficios (uno por línea, opcional)
            </label>
            <textarea
              rows={2}
              value={benefitsText}
              onChange={(e) => setBenefitsText(e.target.value)}
              placeholder={'Alta pigmentación\nFijación prolongada'}
              className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md focus:outline-none focus:border-light-primary"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="font-body text-body-md text-light-error bg-light-error-container/50 px-gutter-sm py-gutter-xs rounded-md"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
            <button
              type="button"
              onClick={onCancel}
              className="px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Guardando...' : initialProduct ? 'Guardar cambios' : 'Crear producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
