import React, { useState, useMemo, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  BedDouble,
  Check,
  ChevronRight,
  CreditCard,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  SearchX,
  Share2,
} from 'lucide-react';
import { useProducts } from '../contexts/ProductContext';
import { useStore } from '../contexts/StoreContext';
import ProductCard from '../components/public/ProductCard';
import { cashSavingPct, formatARS, typeLabel, whatsappLink } from '../components/public/storefront';

const PLURALS: Record<string, string> = {
  COLCHONES: 'colchones',
  SOMMIERS: 'sommiers',
  RESPALDOS: 'respaldos',
  ALMOHADAS: 'almohadas',
  OTROS: 'accesorios',
};

const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { products, loading } = useProducts();
  const { storeData } = useStore();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const [shareMsg, setShareMsg] = useState('');

  const product = useMemo(() => products.find((p) => p.id === parseInt(id || '0')), [id, products]);

  // Al cambiar de producto (p. ej. desde "relacionados") reiniciar la vista
  useEffect(() => {
    setSelectedImageIndex(0);
    setQuantity(1);
  }, [id]);

  const images = useMemo(() => {
    if (!product) return [];
    return Array.from(new Set([product.image, ...(product.images || [])].filter(Boolean)));
  }, [product]);

  // Componentes de un sommier (colchón + base/s)
  const components = useMemo(() => {
    if (!product?.componentes?.length) return [];
    const counts = new Map<string, number>();
    product.componentes.forEach((c) => counts.set(c, (counts.get(c) || 0) + 1));
    return Array.from(counts.entries()).map(([codigo, qty]) => ({
      codigo,
      qty,
      item: products.find((p) => p.codigo === codigo),
    }));
  }, [product, products]);

  // Relacionados: mismo tipo, priorizando la misma línea (subtipo)
  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.tipo === product.tipo && p.id !== product.id)
      .sort((a, b) => Number(b.subtipo === product.subtipo) - Number(a.subtipo === product.subtipo))
      .slice(0, 4);
  }, [product, products]);

  if (!product) {
    if (loading) {
      return (
        <div className="mx-auto grid max-w-site animate-pulse gap-12 px-5 py-12 sm:px-8 lg:grid-cols-2">
          <div className="aspect-square rounded-[32px] bg-sage-100" />
          <div className="space-y-4 pt-4">
            <div className="h-4 w-1/4 rounded bg-sage-100" />
            <div className="h-10 w-3/4 rounded bg-sage-100" />
            <div className="h-40 rounded-[28px] bg-sage-100" />
          </div>
        </div>
      );
    }
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-5 py-20">
        <div className="w-full max-w-md rounded-[28px] bg-white px-8 py-14 text-center shadow-soft">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-100 text-sage-600">
            <SearchX className="h-7 w-7" strokeWidth={1.5} />
          </span>
          <h1 className="mt-5 text-2xl font-semibold text-ink">No encontramos este producto</h1>
          <p className="mt-2 text-base text-ink-soft">Puede que ya no esté en el catálogo o que el link esté incompleto.</p>
          <div className="mt-8 flex flex-col gap-3">
            <Link
              to="/products"
              className="rounded-full bg-sage-600 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-sage-700 active:scale-[0.98]"
            >
              Ver el catálogo
            </Link>
            <Link to="/" className="rounded-full px-6 py-3 text-base font-medium text-sage-700 hover:bg-sage-100">
              Volver al inicio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const saving = cashSavingPct(product);
  const savingAmount = (product.precioTarjeta - product.precioContado) * quantity;
  const currentImage = images[selectedImageIndex];

  const waMessage = [
    `Hola! Me interesa este producto:`,
    `• ${typeLabel(product.tipo)} ${product.nombre} (${product.medidas})`,
    `• Código: ${product.codigo}`,
    `• Cantidad: ${quantity}`,
    `• Precio contado: ${formatARS(product.precioContado * quantity)}`,
    `¿Tienen disponibilidad?`,
  ].join('\n');
  const waUrl = whatsappLink(storeData.phone, waMessage);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.nombre, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareMsg('Link copiado');
        window.setTimeout(() => setShareMsg(''), 2000);
      }
    } catch {
      /* el usuario canceló el diálogo de compartir */
    }
  };

  const specs: [string, string][] = [
    ['Medidas', product.medidas],
    ['Línea', product.subtipo],
    ['Marca', product.marca],
    ['Código', product.codigo],
  ];

  return (
    <div className="pb-28 lg:pb-0">
      {/* Migas */}
      <div className="mx-auto flex max-w-site items-center justify-between gap-4 px-5 pt-8 sm:px-8">
        <nav aria-label="Ruta" className="flex min-w-0 items-center gap-1.5 text-base text-ink-soft">
          <Link to="/" className="hover:text-sage-700">Inicio</Link>
          <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />
          <Link to={`/products?cat=${product.tipo}`} className="hover:text-sage-700">
            {typeLabel(product.tipo)}
          </Link>
          <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />
          <span className="truncate font-medium text-ink">{product.nombre}</span>
        </nav>
        <button
          onClick={() => navigate(-1)}
          className="hidden shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-base font-medium text-sage-700 hover:bg-sage-100 sm:flex"
        >
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
      </div>

      {/* Producto */}
      <section className="mx-auto grid max-w-site gap-10 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-12 lg:gap-14">
        {/* Galería */}
        <div className="lg:col-span-7">
          <div className="lg:sticky lg:top-28">
            <div className="relative aspect-square overflow-hidden rounded-[32px] bg-white shadow-soft ring-1 ring-sage-900/5 sm:aspect-[5/4]">
              {currentImage && !imgFailed[currentImage] ? (
                <img
                  key={currentImage}
                  src={currentImage}
                  alt={`${typeLabel(product.tipo)} ${product.nombre}`}
                  onError={() => setImgFailed((m) => ({ ...m, [currentImage]: true }))}
                  className="reveal h-full w-full object-contain p-4 sm:p-8"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-sage-100 text-sage-300">
                  <BedDouble className="h-24 w-24" strokeWidth={1} />
                </div>
              )}
              {saving > 0 && (
                <span className="absolute left-5 top-5 rounded-md bg-honey-400 px-3 py-1.5 text-base font-semibold text-ink">
                  −{saving}% pagando contado
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto">
                {images.map((src, i) => (
                  <button
                    key={src}
                    onClick={() => setSelectedImageIndex(i)}
                    aria-label={`Ver imagen ${i + 1}`}
                    aria-current={i === selectedImageIndex}
                    className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-white p-1.5 transition ${
                      i === selectedImageIndex ? 'ring-2 ring-sage-600' : 'ring-1 ring-sage-200 hover:ring-sage-400'
                    }`}
                  >
                    <img src={src} alt="" className="h-full w-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="lg:col-span-5">
          <p className="text-base font-medium text-sage-600">
            {typeLabel(product.tipo)} · {product.subtipo}
          </p>
          <h1 className="mt-2 text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-[2.75rem]">
            {product.nombre}
          </h1>
          <p className="mt-3 text-base text-ink-soft tabular">
            {product.medidas}
            {product.medidas && !/cm/i.test(product.medidas) ? ' cm' : ''} · Marca {product.marca}
          </p>

          {/* Precios */}
          <div className="mt-8 rounded-[28px] bg-white p-6 shadow-soft ring-1 ring-sage-900/5">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-honey-200 text-honey-600">
                <Banknote className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <div>
                <p className="text-base text-ink-soft">Contado · efectivo o transferencia</p>
                <p className="mt-1 text-4xl font-semibold tracking-tight text-ink tabular">
                  {formatARS(product.precioContado * quantity)}
                </p>
                {savingAmount > 0 && (
                  <p className="mt-1 text-base font-medium text-sage-700">
                    Ahorrás <span className="tabular">{formatARS(savingAmount)}</span> frente al precio con tarjeta
                  </p>
                )}
              </div>
            </div>
            {product.precioTarjeta > product.precioContado && (
              <div className="mt-5 flex items-start gap-4 border-t border-sage-100 pt-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-100 text-sage-600">
                  <CreditCard className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-base text-ink-soft">Con tarjeta de crédito</p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-ink tabular">
                    {formatARS(product.precioTarjeta * quantity)}
                  </p>
                  <p className="mt-1 text-base text-ink-soft">Consultanos las cuotas disponibles.</p>
                </div>
              </div>
            )}
          </div>

          {/* Cantidad + acciones */}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div className="flex h-14 items-center rounded-full bg-white px-1.5 ring-1 ring-sage-200">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity === 1}
                aria-label="Restar uno"
                className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition hover:bg-sage-100 disabled:opacity-30"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-base font-semibold tabular" aria-live="polite">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Sumar uno"
                className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition hover:bg-sage-100"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="order-last flex h-14 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-sage-600 px-6 text-base font-semibold text-white shadow-soft transition hover:bg-sage-700 active:scale-[0.98] sm:order-none sm:w-auto sm:flex-1"
            >
              <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
              Consultar por WhatsApp
            </a>
            <button
              onClick={handleShare}
              aria-label="Compartir producto"
              title={shareMsg || 'Compartir'}
              className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white text-ink ring-1 ring-sage-200 transition hover:bg-sage-100"
            >
              <Share2 className="h-5 w-5" strokeWidth={1.75} />
              {shareMsg && (
                <span className="absolute -top-9 whitespace-nowrap rounded-md bg-ink px-2.5 py-1 text-sm text-white">
                  {shareMsg}
                </span>
              )}
            </button>
          </div>

          {/* Sommier: qué incluye */}
          {components.length > 0 && (
            <div className="mt-8">
              <h2 className="text-base font-semibold text-ink">Este sommier incluye</h2>
              <ul className="mt-3 divide-y divide-sage-100 rounded-[24px] bg-white px-5 ring-1 ring-sage-900/5">
                {components.map(({ codigo, qty, item }) => (
                  <li key={codigo} className="flex items-center justify-between gap-4 py-4 text-base">
                    <span className="flex items-center gap-3">
                      <Check className="h-4 w-4 text-sage-600" />
                      <span className="text-ink">
                        {qty > 1 && <span className="font-semibold">{qty} × </span>}
                        {item ? `${typeLabel(item.tipo)} ${item.nombre}` : `Código ${codigo}`}
                      </span>
                    </span>
                    {item?.medidas && <span className="shrink-0 text-ink-soft tabular">{item.medidas}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Cómo comprar */}
          <ul className="mt-8 space-y-4 border-t border-sage-200 pt-8 text-base">
            <li className="flex gap-3 text-ink-soft">
              <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-sage-600" strokeWidth={1.5} />
              <span>
                <span className="font-medium text-ink">Te confirmamos disponibilidad</span> y forma de pago antes de que
                vengas.
              </span>
            </li>
            {storeData.location && (
              <li className="flex gap-3 text-ink-soft">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sage-600" strokeWidth={1.5} />
                <span>
                  <span className="font-medium text-ink">Probalo en el local:</span> {storeData.location}
                  {storeData.hours ? ` · ${storeData.hours}` : ''}
                </span>
              </li>
            )}
          </ul>
        </div>
      </section>

      {/* Descripción y especificaciones */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-site gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-base font-medium text-honey-600">Descripción</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink">Sobre este producto</h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft">
              {product.detalles || `${typeLabel(product.tipo)} ${product.nombre}, línea ${product.subtipo}.`}
            </p>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <p className="text-base font-medium text-honey-600">Ficha técnica</p>
            <dl className="mt-5 divide-y divide-sage-100 border-y border-sage-100">
              {specs
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-6 py-4 text-base">
                    <dt className="text-ink-soft">{k}</dt>
                    <dd className="text-right font-medium text-ink tabular">{v}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Relacionados */}
      {relatedProducts.length > 0 && (
        <section className="mx-auto max-w-site px-5 py-20 sm:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-base font-medium text-honey-600">También te puede interesar</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink">Más {PLURALS[product.tipo] || 'productos'}</h2>
            </div>
            <Link
              to={`/products?cat=${product.tipo}`}
              className="group inline-flex items-center gap-2 text-base font-semibold text-sage-700"
            >
              Ver todos <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} variant="catalog" />
            ))}
          </div>
        </section>
      )}

      {/* Barra fija en celular */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sage-200 bg-white/95 px-5 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-ink-soft">{product.nombre}</p>
            <p className="text-lg font-semibold tracking-tight text-ink tabular">
              {formatARS(product.precioContado * quantity)}
              <span className="ml-1 text-sm font-normal text-ink-soft">contado</span>
            </p>
          </div>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center gap-2 rounded-full bg-sage-600 px-5 text-base font-semibold text-white active:scale-[0.98]"
          >
            <MessageCircle className="h-4 w-4" /> Consultar
          </a>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
