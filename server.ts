import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  ALL_COURIER_BRANCHES,
  computeStockLabel,
  DEFAULT_PROMO,
  DEFAULT_SOCIAL_LINKS,
  isSafeExternalUrl,
  isSafeImageUrl,
  normalizeWhatsAppUrl,
  PRODUCTS,
  type DeliveryMode,
  type OrderRecord,
  type OrderRecordItem,
  type OrderStatus,
  type Product,
  type ProductBadge,
  type ProductCategory,
  type ProductShade,
  type PromoConfig,
  type PromoMediaType,
  type SocialLinks,
} from './src/data/products.ts';

interface StoredAdminCredential {
  email: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

interface StoreState {
  admin: StoredAdminCredential | null;
  products: Product[];
  promo: PromoConfig;
  socialLinks: SocialLinks;
  orders: OrderRecord[];
}

interface SessionEntry {
  email: string;
  createdAt: number;
  expiresAt: number;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 10;

const ALLOWED_MEDIA_MIME_TO_EXT = new Map<string, { ext: string; type: PromoMediaType }>([
  ['image/jpeg', { ext: '.jpg', type: 'image' }],
  ['image/jpg', { ext: '.jpg', type: 'image' }],
  ['image/png', { ext: '.png', type: 'image' }],
  ['image/webp', { ext: '.webp', type: 'image' }],
  ['image/gif', { ext: '.gif', type: 'image' }],
  ['video/mp4', { ext: '.mp4', type: 'video' }],
  ['video/webm', { ext: '.webm', type: 'video' }],
  ['video/quicktime', { ext: '.mov', type: 'video' }],
]);

const EXT_TO_CONTENT_TYPE = new Map<string, string>([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.gif', 'image/gif'],
  ['.mp4', 'video/mp4'],
  ['.webm', 'video/webm'],
  ['.mov', 'video/quicktime'],
]);

const SAFE_UPLOAD_FILENAME_REGEX = /^[a-f0-9]{24}\.(jpg|png|webp|gif|mp4|webm|mov)$/;

const ALLOWED_CATEGORIES: ProductCategory[] = ['labios', 'rostro', 'accesorios'];
const ALLOWED_ORDER_STATUSES: OrderStatus[] = ['pendiente', 'confirmado', 'entregado', 'cancelado'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sessions = new Map<string, SessionEntry>();
const authRateBuckets = new Map<string, RateBucket>();

function ensureStoreDirectory() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function defaultStoreState(): StoreState {
  return {
    admin: null,
    products: PRODUCTS.map((p) => ({ ...p, shades: [...p.shades], badges: [...p.badges], benefits: [...p.benefits] })),
    promo: { ...DEFAULT_PROMO },
    socialLinks: { ...DEFAULT_SOCIAL_LINKS },
    orders: [],
  };
}

function loadStore(): StoreState {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreState>;
      return {
        admin: parsed.admin ?? null,
        products: Array.isArray(parsed.products) ? parsed.products : defaultStoreState().products,
        promo: parsed.promo && typeof parsed.promo === 'object' ? { ...DEFAULT_PROMO, ...parsed.promo } : { ...DEFAULT_PROMO },
        socialLinks: parsed.socialLinks && typeof parsed.socialLinks === 'object'
          ? { ...DEFAULT_SOCIAL_LINKS, ...parsed.socialLinks }
          : { ...DEFAULT_SOCIAL_LINKS },
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      };
    }
  } catch (err) {
    console.error('Failed to read store file, using defaults:', err instanceof Error ? err.message : 'unknown');
  }
  const fresh = defaultStoreState();
  saveStore(fresh);
  return fresh;
}

function saveStore(state: StoreState) {
  ensureStoreDirectory();
  const tmpFile = `${STORE_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, STORE_FILE);
}

let store: StoreState = loadStore();

function normalizeEmail(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvAdminCredentials(): { email: string; password: string } | null {
  const email = normalizeEmail(process.env.ADMIN_EMAIL);
  const password = typeof process.env.ADMIN_PASSWORD === 'string' ? process.env.ADMIN_PASSWORD : '';
  if (email && password) {
    return { email, password };
  }
  return null;
}

function pruneExpiredSessions() {
  const now = Date.now();
  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt <= now) {
      sessions.delete(token);
    }
  }
}

function createSession(email: string): { token: string; email: string; expiresAt: number } {
  pruneExpiredSessions();
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  sessions.set(token, { email, createdAt: now, expiresAt });
  return { token, email, expiresAt };
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function getActiveSession(req: Request): SessionEntry | null {
  pruneExpiredSessions();
  const token = extractBearerToken(req);
  if (!token) return null;
  const entry = sessions.get(token);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return entry;
}

function checkRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const bucket = authRateBuckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    authRateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return next();
  }

  if (bucket.count >= RATE_MAX_ATTEMPTS) {
    const minutesLeft = Math.max(1, Math.ceil((bucket.resetAt - now) / 60000));
    res.status(429).json({
      error: `Demasiados intentos. Espera ${minutesLeft} min e intenta nuevamente.`,
    });
    return;
  }

  bucket.count += 1;
  return next();
}

function clearRateLimit(req: Request) {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  authRateBuckets.delete(key);
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = getActiveSession(req);
  if (!session) {
    res.status(401).json({ error: 'Sesión requerida. Inicia sesión como administrador.' });
    return;
  }
  next();
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeShades(raw: unknown): ProductShade[] {
  if (!Array.isArray(raw)) return [];
  const allowedClasses = new Set([
    'bg-light-primary',
    'bg-light-primary-container',
    'bg-light-secondary-container',
    'bg-light-surface-variant',
    'bg-light-surface-container-lowest',
    'bg-champagne-gold',
  ]);
  const shades: ProductShade[] = [];
  for (const item of raw.slice(0, 8)) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const name = sanitizeString(record.name, 40);
    const swatchClass = typeof record.swatchClass === 'string' && allowedClasses.has(record.swatchClass)
      ? record.swatchClass
      : 'bg-light-primary';
    if (name) {
      shades.push({
        name,
        swatchClass,
        hasBorder: swatchClass !== 'bg-light-primary',
      });
    }
  }
  return shades;
}

function sanitizeBadges(isNew: boolean, isOffer: boolean, price: number, originalPrice?: number): ProductBadge[] {
  const badges: ProductBadge[] = [];
  if (isNew) {
    badges.push({ label: 'Nuevo', variant: 'new' });
  }
  if (isOffer) {
    if (originalPrice && originalPrice > price) {
      const pct = Math.round(((originalPrice - price) / originalPrice) * 100);
      badges.push({ label: pct >= 5 ? `Oferta -${pct}%` : 'Oferta', variant: 'offer' });
    } else {
      badges.push({ label: 'Oferta', variant: 'offer' });
    }
  }
  return badges;
}

function slugifyId(name: string, sku: string): string {
  const base = `${name}-${sku}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || `prod-${crypto.randomBytes(4).toString('hex')}`;
}

function parseProductInput(
  body: Record<string, unknown>,
  existing?: Product
): { product?: Product; error?: string } {
  const name = sanitizeString(body.name, 80);
  const sku = sanitizeString(body.sku, 16).toUpperCase();
  const description = sanitizeString(body.description, 160);
  const fullDescription = sanitizeString(body.fullDescription, 600) || description;
  const finish = sanitizeString(body.finish, 80) || 'Acabado Crown Star';
  const categoryRaw = sanitizeString(body.category, 20) as ProductCategory;
  const shadeLabelPrefix = body.shadeLabelPrefix === 'Color' ? 'Color' : 'Tono';
  const imageUrl = sanitizeString(body.imageUrl, 400);

  if (!name) return { error: 'El nombre del producto es obligatorio.' };
  if (!sku) return { error: 'El código SKU es obligatorio.' };
  if (!description) return { error: 'La descripción corta es obligatoria.' };
  if (!ALLOWED_CATEGORIES.includes(categoryRaw)) return { error: 'Categoría inválida.' };
  if (!isSafeImageUrl(imageUrl)) {
    return { error: 'La URL de la imagen debe ser http(s) o una ruta local válida.' };
  }

  const price = Math.round(Number(body.price));
  if (!Number.isFinite(price) || price <= 0 || price > 10_000_000) {
    return { error: 'Ingresa un precio válido mayor a 0.' };
  }

  const stock = Math.round(Number(body.stock));
  if (!Number.isFinite(stock) || stock < 0 || stock > 100_000) {
    return { error: 'Ingresa un stock válido (0 o más).' };
  }

  const isOffer = Boolean(body.isOffer);
  let originalPrice: number | undefined;
  if (isOffer && body.originalPrice !== undefined && body.originalPrice !== '' && body.originalPrice !== null) {
    const parsedOrig = Math.round(Number(body.originalPrice));
    if (Number.isFinite(parsedOrig) && parsedOrig > price && parsedOrig <= 10_000_000) {
      originalPrice = parsedOrig;
    }
  }

  const isNew = Boolean(body.isNew);
  const shades = sanitizeShades(body.shades);
  if (shades.length === 0) {
    return { error: 'Agrega al menos un tono o color.' };
  }

  const benefitsRaw = Array.isArray(body.benefits)
    ? body.benefits.map((b) => sanitizeString(b, 120)).filter(Boolean).slice(0, 6)
    : existing?.benefits ?? [];

  const { stockLabel, isLowStock } = computeStockLabel(stock);
  const badges = sanitizeBadges(isNew, isOffer, price, originalPrice);

  let id = existing?.id ?? slugifyId(name, sku);
  if (!existing && store.products.some((p) => p.id === id)) {
    id = `${id}-${crypto.randomBytes(2).toString('hex')}`;
  }

  const product: Product = {
    id,
    sku,
    name,
    description,
    fullDescription,
    finish,
    benefits: benefitsRaw.length > 0 ? benefitsRaw : ['Calidad seleccionada Crown Star'],
    category: categoryRaw,
    price,
    ...(originalPrice ? { originalPrice } : {}),
    isOffer,
    stock,
    isLowStock,
    stockLabel,
    shadeLabelPrefix,
    shades,
    badges,
    imageUrl,
    imageAlt: name,
  };

  return { product };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // --- Auth Status & Management ---
  app.get('/api/auth/status', (req, res) => {
    const envAdmin = getEnvAdminCredentials();
    const session = getActiveSession(req);
    const hasClaimed = Boolean(store.admin);
    res.json({
      configured: Boolean(envAdmin) || hasClaimed,
      needsSetup: !envAdmin && !hasClaimed,
      source: envAdmin ? 'env' : hasClaimed ? 'claimed' : 'none',
      authenticated: Boolean(session),
      adminEmail: session ? session.email : null,
    });
  });

  // One-time first-run admin account claim (disabled permanently once claimed or when env secrets are set)
  app.post('/api/auth/setup', checkRateLimit, (req, res) => {
    if (getEnvAdminCredentials() || store.admin) {
      res.status(409).json({
        error: 'La cuenta de administrador ya está configurada. Inicia sesión con tu correo y contraseña.',
      });
      return;
    }

    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'La contraseña debe tener entre 8 y 128 caracteres.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    store.admin = {
      email,
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    saveStore(store);
    clearRateLimit(req);

    const session = createSession(email);
    res.status(201).json({
      token: session.token,
      email: session.email,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/auth/login', checkRateLimit, (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Ingresa tu correo y contraseña.' });
      return;
    }

    const envAdmin = getEnvAdminCredentials();
    let isValid = false;
    let verifiedEmail = '';

    if (envAdmin) {
      // Configured env credentials always override any claimed fallback hash
      const emailOk = safeCompareStrings(email, envAdmin.email);
      const envHash = hashPassword(envAdmin.password, 'crownstar-env-check');
      const inputHash = hashPassword(password, 'crownstar-env-check');
      const passwordOk = safeCompareStrings(inputHash.hash, envHash.hash);
      isValid = emailOk && passwordOk;
      verifiedEmail = envAdmin.email;
    } else if (store.admin) {
      const emailOk = safeCompareStrings(email, store.admin.email);
      const inputHash = hashPassword(password, store.admin.salt);
      const passwordOk = safeCompareStrings(inputHash.hash, store.admin.hash);
      isValid = emailOk && passwordOk;
      verifiedEmail = store.admin.email;
    } else {
      res.status(409).json({
        error: 'Aún no hay cuenta de administrador configurada.',
      });
      return;
    }

    if (!isValid) {
      res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
      return;
    }

    clearRateLimit(req);
    const session = createSession(verifiedEmail);
    res.json({
      token: session.token,
      email: session.email,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      sessions.delete(token);
    }
    res.json({ ok: true });
  });

  // --- Public Storefront Routes ---
  app.get('/api/catalog', (_req, res) => {
    res.json({
      products: store.products,
      promo: store.promo,
      socialLinks: store.socialLinks,
    });
  });

  app.post('/api/orders', (req, res) => {
    const rawItems = req.body?.items;
    const deliveryModeRaw = req.body?.deliveryMode;
    const customerRaw = req.body?.customer;

    if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 50) {
      res.status(400).json({ error: 'Tu carrito no contiene productos válidos.' });
      return;
    }

    const deliveryMode: DeliveryMode = deliveryModeRaw === 'online' ? 'online' : 'presencial';
    let customer: OrderRecord['customer'] = null;

    if (deliveryMode === 'online') {
      const fullName = sanitizeString(customerRaw?.fullName, 100);
      const phone = sanitizeString(customerRaw?.phone, 30);
      const phoneDigits = phone.replace(/\D/g, '');
      const address = sanitizeString(customerRaw?.address, 200);
      const branch = sanitizeString(customerRaw?.branch, 120);
      const email = normalizeEmail(customerRaw?.email);

      if (!fullName || !address || !EMAIL_REGEX.test(email)) {
        res.status(400).json({ error: 'Completa nombre, dirección y correo electrónico válido.' });
        return;
      }
      if (phoneDigits.length < 8) {
        res.status(400).json({ error: 'Ingresa un número de teléfono válido.' });
        return;
      }
      if (!ALL_COURIER_BRANCHES.includes(branch)) {
        res.status(400).json({ error: 'Selecciona una sucursal válida de Blu-express o Starken.' });
        return;
      }
      customer = { fullName, phone, address, branch, email };
    }

    const orderItems: OrderRecordItem[] = [];
    let total = 0;

    for (const rawItem of rawItems) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const productId = sanitizeString((rawItem as Record<string, unknown>).productId, 80);
      const shade = sanitizeString((rawItem as Record<string, unknown>).shade, 60);
      const qty = Math.round(Number((rawItem as Record<string, unknown>).qty));

      const product = store.products.find((p) => p.id === productId);
      if (!product || !Number.isFinite(qty) || qty < 1 || qty > 99) {
        res.status(400).json({ error: 'Uno de los productos del carrito ya no está disponible.' });
        return;
      }

      const validShade = product.shades.some((s) => s.name === shade)
        ? shade
        : product.shades[0].name;

      // Authoritative server-side price calculation
      const unitPrice = product.price;
      total += unitPrice * qty;
      orderItems.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        shade: validShade,
        unitPrice,
        qty,
      });
    }

    if (orderItems.length === 0) {
      res.status(400).json({ error: 'No se encontraron productos válidos.' });
      return;
    }

    const codeNumber = 1000 + store.orders.length + 1;
    const code = `#CS-${codeNumber}`;
    const order: OrderRecord = {
      id: `ord-${crypto.randomBytes(6).toString('hex')}`,
      code,
      createdAt: new Date().toISOString(),
      items: orderItems,
      total,
      deliveryMode,
      customer,
      status: 'pendiente',
    };

    // Decrement product stock safely (never below 0)
    for (const item of orderItems) {
      const target = store.products.find((p) => p.id === item.productId);
      if (target) {
        target.stock = Math.max(0, target.stock - item.qty);
        const { stockLabel, isLowStock } = computeStockLabel(target.stock);
        target.stockLabel = stockLabel;
        target.isLowStock = isLowStock;
      }
    }

    store.orders.unshift(order);
    if (store.orders.length > 500) {
      store.orders = store.orders.slice(0, 500);
    }
    saveStore(store);

    res.status(201).json({
      code: order.code,
      total: order.total,
      createdAt: order.createdAt,
      deliveryMode: order.deliveryMode,
    });
  });

  // --- Protected Admin Routes ---
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json({
      products: store.products,
      promo: store.promo,
      socialLinks: store.socialLinks,
      orders: store.orders,
    });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const { product, error } = parseProductInput(req.body ?? {});
    if (error || !product) {
      res.status(400).json({ error: error || 'Datos de producto inválidos.' });
      return;
    }
    store.products.unshift(product);
    saveStore(store);
    res.status(201).json({ product });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = sanitizeString(req.params.id, 80);
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Producto no encontrado.' });
      return;
    }
    const { product, error } = parseProductInput(req.body ?? {}, store.products[idx]);
    if (error || !product) {
      res.status(400).json({ error: error || 'Datos de producto inválidos.' });
      return;
    }
    store.products[idx] = product;
    saveStore(store);
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = sanitizeString(req.params.id, 80);
    const prevLen = store.products.length;
    store.products = store.products.filter((p) => p.id !== id);
    if (store.products.length === prevLen) {
      res.status(404).json({ error: 'Producto no encontrado.' });
      return;
    }
    saveStore(store);
    res.json({ ok: true });
  });

  app.post(
    '/api/admin/upload',
    requireAdmin,
    express.raw({
      type: (req) => {
        const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        return ALLOWED_MEDIA_MIME_TO_EXT.has(contentType);
      },
      limit: '25mb',
    }),
    (req, res) => {
      const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const mediaMeta = ALLOWED_MEDIA_MIME_TO_EXT.get(contentType);
      if (!mediaMeta) {
        res.status(400).json({
          error: 'Formato no soportado. Usa JPG, PNG, WebP, GIF, MP4, WebM o MOV.',
        });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'El archivo está vacío o no pudo procesarse.' });
        return;
      }

      ensureStoreDirectory();
      const filename = `${crypto.randomBytes(12).toString('hex')}${mediaMeta.ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Ruta de archivo inválida.' });
        return;
      }

      fs.writeFileSync(targetPath, req.body);
      res.status(201).json({
        url: `/uploads/${filename}`,
        mediaType: mediaMeta.type,
      });
    }
  );

  app.get('/uploads/:filename', (req, res) => {
    const rawName = typeof req.params.filename === 'string' ? req.params.filename : '';
    if (!SAFE_UPLOAD_FILENAME_REGEX.test(rawName)) {
      res.status(404).end();
      return;
    }

    const filePath = path.resolve(UPLOADS_DIR, rawName);
    if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }

    const ext = path.extname(rawName).toLowerCase();
    const contentType = EXT_TO_CONTENT_TYPE.get(ext) || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(filePath);
  });

  app.put('/api/admin/promo', requireAdmin, (req, res) => {
    const badgeLabel = sanitizeString(req.body?.badgeLabel, 60);
    const headline = sanitizeString(req.body?.headline, 140);
    const description = sanitizeString(req.body?.description, 320);
    const ctaLabel = sanitizeString(req.body?.ctaLabel, 60);
    const active = Boolean(req.body?.active);
    const mediaType: PromoMediaType = req.body?.mediaType === 'video' ? 'video' : 'image';
    const mediaUrl = sanitizeString(req.body?.mediaUrl, 500) || DEFAULT_PROMO.mediaUrl;

    if (!headline || !badgeLabel) {
      res.status(400).json({ error: 'Completa la etiqueta y el título de la promoción.' });
      return;
    }

    if (!isSafeImageUrl(mediaUrl)) {
      res.status(400).json({
        error: 'La URL de la foto o video debe ser http(s) o un archivo subido válido.',
      });
      return;
    }

    store.promo = {
      active,
      badgeLabel,
      headline,
      description: description || DEFAULT_PROMO.description,
      ctaLabel: ctaLabel || DEFAULT_PROMO.ctaLabel,
      mediaType,
      mediaUrl,
    };
    saveStore(store);
    res.json({ promo: store.promo });
  });

  app.put('/api/admin/social', requireAdmin, (req, res) => {
    const rawWa = sanitizeString(req.body?.whatsapp, 300);
    const rawIg = sanitizeString(req.body?.instagram, 300);
    const rawFb = sanitizeString(req.body?.facebook, 300);

    const whatsapp = rawWa ? normalizeWhatsAppUrl(rawWa) : '';
    if (rawWa && !whatsapp) {
      res.status(400).json({
        error: 'Ingresa un enlace válido (https://wa.me/...) o número de WhatsApp.',
      });
      return;
    }

    if (rawIg && !isSafeExternalUrl(rawIg)) {
      res.status(400).json({
        error: 'Ingresa un enlace válido de Instagram que comience con https://',
      });
      return;
    }

    if (rawFb && !isSafeExternalUrl(rawFb)) {
      res.status(400).json({
        error: 'Ingresa un enlace válido de Facebook que comience con https://',
      });
      return;
    }

    store.socialLinks = {
      whatsapp,
      instagram: rawIg,
      facebook: rawFb,
    };
    saveStore(store);
    res.json({ socialLinks: store.socialLinks });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const id = sanitizeString(req.params.id, 80);
    const status = sanitizeString(req.body?.status, 20) as OrderStatus;
    if (!ALLOWED_ORDER_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Estado de pedido inválido.' });
      return;
    }
    const order = store.orders.find((o) => o.id === id);
    if (!order) {
      res.status(404).json({ error: 'Pedido no encontrado.' });
      return;
    }
    order.status = status;
    saveStore(store);
    res.json({ order });
  });

  // Unknown API routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Ruta de API no encontrada.' });
  });

  // Frontend middleware (Vite in dev, static dist/ in production)
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Crown Star server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Crown Star server:', err);
  process.exit(1);
});
