import { Product } from '../../types';

export const BRAND_NAME = 'La Casa de los Colchones';

/** Fotos de ambiente usadas en la landing. */
export const PHOTOS = {
  hero: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=1600&q=80&auto=format&fit=crop',
  bedroom: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1200&q=80&auto=format&fit=crop',
  bedLight: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=1200&q=80&auto=format&fit=crop',
  headboard: 'https://images.unsplash.com/photo-1631049552057-403cdb8f0658?w=1600&q=80&auto=format&fit=crop',
};

export const formatARS = (value: number) =>
  `$${Math.round(value).toLocaleString('es-AR')}`;

/** % que se ahorra pagando contado respecto del precio con tarjeta. */
export const cashSavingPct = (p: Product) =>
  p.precioTarjeta > p.precioContado
    ? Math.round((1 - p.precioContado / p.precioTarjeta) * 100)
    : 0;

/**
 * Arma un link de WhatsApp a partir del teléfono de la tienda.
 * "(0379) 123-4567" -> 5493791234567
 */
export const whatsappLink = (phone: string | undefined, text?: string) => {
  let digits = (phone || '').replace(/\D/g, '');
  if (digits.startsWith('54')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.startsWith('9')) digits = digits.slice(1);
  const base = digits.length >= 8 ? `https://wa.me/549${digits}` : 'https://wa.me/';
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
};

const TYPE_LABELS: Record<string, string> = {
  COLCHONES: 'Colchón',
  SOMMIERS: 'Sommier',
  RESPALDOS: 'Respaldo',
  ALMOHADAS: 'Almohada',
  OTROS: 'Accesorio',
};

export const typeLabel = (tipo: string) => TYPE_LABELS[tipo] || tipo;

const isSleepProduct = (p: Product) => p.tipo === 'COLCHONES' || p.tipo === 'SOMMIERS';

/** Un producto por subtipo, eligiendo con `pick` dentro de cada grupo. */
const onePerSubtype = (list: Product[], pick: (a: Product, b: Product) => Product) => {
  const groups = new Map<string, Product>();
  list.forEach((p) => {
    const key = `${p.tipo}|${p.subtipo}`;
    const current = groups.get(key);
    groups.set(key, current ? pick(current, p) : p);
  });
  return Array.from(groups.values());
};

/**
 * Destacados: los marcados con `destacado`. Si no hay ninguno marcado,
 * el modelo más completo (precio más alto) de cada línea de colchones/sommiers.
 */
export const pickFeatured = (products: Product[], count = 4) => {
  const flagged = products.filter((p) => p.destacado);
  if (flagged.length) return flagged.slice(0, count);
  return onePerSubtype(products.filter(isSleepProduct), (a, b) =>
    b.precioContado > a.precioContado ? b : a
  )
    .sort((a, b) => b.precioContado - a.precioContado)
    .slice(0, count);
};

/**
 * Ofertas: las marcadas con `oferta`. Si no hay ninguna marcada,
 * el precio de entrada (más económico) de cada línea, excluyendo los destacados.
 */
export const pickOffers = (products: Product[], exclude: Product[] = [], count = 8) => {
  const flagged = products.filter((p) => p.oferta);
  if (flagged.length) return flagged.slice(0, count);
  const excluded = new Set(exclude.map((p) => p.id));
  return onePerSubtype(
    products.filter((p) => isSleepProduct(p) && !excluded.has(p.id)),
    (a, b) => (b.precioContado < a.precioContado ? b : a)
  )
    .sort((a, b) => a.precioContado - b.precioContado)
    .slice(0, count);
};

/** Anchos (cm) que se ofrecen como filtro de medida en el catálogo. */
export const WIDTH_OPTIONS = [80, 90, 100, 130, 140, 160, 180, 200];

/** Ancho en cm según el primer número de la medida: "080 x 190 x 20" -> 80. */
export const productWidth = (medidas: string) => {
  const match = medidas.match(/\d+/);
  return match ? Number(match[0]) : null;
};
