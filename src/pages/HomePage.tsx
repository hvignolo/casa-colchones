import React, { useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Banknote,
  CreditCard,
  BadgeCheck,
  MessagesSquare,
  Layers,
  Sofa,
} from 'lucide-react';
import { useProducts } from '../contexts/ProductContext';
import { useStore } from '../contexts/StoreContext';
import ProductCard from '../components/public/ProductCard';
import {
  PHOTOS,
  cashSavingPct,
  formatARS,
  pickFeatured,
  pickOffers,
  whatsappLink,
} from '../components/public/storefront';

const SectionHeading: React.FC<{
  eyebrow?: string;
  title: React.ReactNode;
  light?: boolean;
  className?: string;
}> = ({ eyebrow, title, light, className = '' }) => (
  <div className={className}>
    {eyebrow && (
      <p className={`mb-3 text-base font-medium ${light ? 'text-honey-300' : 'text-honey-600'}`}>{eyebrow}</p>
    )}
    <h2
      className={`text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl lg:text-[2.75rem] ${
        light ? 'text-white' : 'text-ink'
      }`}
    >
      {title}
    </h2>
  </div>
);

const HomePage: React.FC = () => {
  const { products } = useProducts();
  const { storeData } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const offersRef = useRef<HTMLDivElement>(null);

  const featured = useMemo(() => pickFeatured(products, 4), [products]);
  const offers = useMemo(() => pickOffers(products, featured, 8), [products, featured]);

  const minMattressPrice = useMemo(() => {
    const prices = products.filter((p) => p.tipo === 'COLCHONES').map((p) => p.precioContado);
    return prices.length ? Math.min(...prices) : 0;
  }, [products]);

  const savingPct = useMemo(() => {
    const values = products.map(cashSavingPct).filter((v) => v > 0);
    return values.length ? Math.max(...values) : 0;
  }, [products]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    products.forEach((p) => (c[p.tipo] = (c[p.tipo] || 0) + 1));
    return c;
  }, [products]);

  // Foto real de un producto de cada categoría (para los mosaicos)
  const categoryImage = useMemo(() => {
    const m: Record<string, string> = {};
    const used = new Set<string>();
    products.forEach((p) => {
      if (!m[p.tipo] && p.image && !p.image.includes('unsplash') && !used.has(p.image)) {
        m[p.tipo] = p.image;
        used.add(p.image);
      }
    });
    return m;
  }, [products]);
  const mattressImage = categoryImage.COLCHONES || PHOTOS.bedLight;

  const waUrl = whatsappLink(storeData.phone, 'Hola! Quiero que me ayuden a elegir un colchón.');

  // Scroll a una sección cuando se llega desde el menú ("Ofertas")
  useEffect(() => {
    const target = (location.state as { scrollTo?: string } | null)?.scrollTo;
    if (!target) return;
    const t = window.setTimeout(() => {
      document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      navigate('.', { replace: true, state: null });
    }, 60);
    return () => window.clearTimeout(t);
  }, [location.state, navigate]);

  const scrollOffers = (dir: 1 | -1) => {
    const el = offersRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.85, 640), behavior: 'smooth' });
  };

  const benefits = [
    {
      icon: Banknote,
      title: 'Mejor precio de contado',
      text: savingPct
        ? `Pagando en efectivo o transferencia ahorrás hasta un ${savingPct}% sobre el precio con tarjeta.`
        : 'Pagando en efectivo o transferencia accedés al mejor precio.',
    },
    { icon: CreditCard, title: 'Cuotas con tarjeta', text: 'Llevate tu colchón hoy y pagalo en cuotas con tu tarjeta de crédito.' },
    { icon: BadgeCheck, title: 'Línea completa Reposar', text: 'Espuma, resortes tradicionales y resortes individuales en todas las medidas.' },
    { icon: MessagesSquare, title: 'Te ayudamos a elegir', text: 'Vení a probarlos al local o consultanos por WhatsApp. Te recomendamos según cómo dormís.' },
    { icon: Layers, title: 'Sommiers completos', text: 'Colchón y base del mismo modelo, con un único precio y listos para armar.' },
    { icon: Sofa, title: 'Respaldos para tu cama', text: 'Modelos en pana y eco cuero, en estilos vertical, estándar o punta redonda.' },
  ];

  const steps = [
    { title: 'Elegí tu modelo', text: 'Mirá medidas y precios actualizados en el catálogo, sin vueltas.' },
    { title: 'Escribinos o vení al local', text: 'Te confirmamos disponibilidad y la forma de pago que más te conviene.' },
    { title: 'Coordinamos la entrega', text: 'Lo retirás en el local o arreglamos cómo te llega a casa.' },
  ];

  const categories = [
    { id: 'COLCHONES', label: 'Colchones', text: 'Espuma y resortes, de 80 a 200 cm.', img: categoryImage.COLCHONES || PHOTOS.hero },
    { id: 'SOMMIERS', label: 'Sommiers', text: 'Colchón + base en un solo precio.', img: categoryImage.SOMMIERS || PHOTOS.bedroom },
    { id: 'RESPALDOS', label: 'Respaldos', text: 'Pana y eco cuero.', img: categoryImage.RESPALDOS || PHOTOS.headboard },
    { id: 'ALMOHADAS', label: 'Almohadas', text: 'Para cada postura.', img: categoryImage.ALMOHADAS || PHOTOS.bedLight },
  ];

  return (
    <div>
      {/* ───────── Hero ───────── */}
      <section className="relative overflow-hidden bg-sage-600">
        <div className="pointer-events-none absolute -left-40 top-10 h-[28rem] w-[28rem] rounded-full bg-sage-400/25 blur-3xl" />
        <div className="relative mx-auto max-w-site px-5 pt-12 sm:px-8 lg:pt-20">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            <div className="reveal relative z-20 lg:col-span-5 lg:pt-6">
              {minMattressPrice > 0 && (
                <p className="text-base font-medium text-honey-300">
                  Colchones desde <span className="tabular">{formatARS(minMattressPrice)}</span> de contado
                </p>
              )}
              <h1 className="mt-4 text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
                Dormí mejor desde esta misma noche
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-white/90 sm:text-lg">
                Colchones, sommiers, respaldos y almohadas con precio de contado y cuotas con tarjeta. Te asesoramos en el
                local o por WhatsApp.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-base font-semibold text-ink shadow-soft transition hover:bg-honey-300 active:scale-[0.98]"
                >
                  Ver catálogo <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-base font-medium text-white underline decoration-white/40 underline-offset-[6px] transition hover:decoration-honey-300"
                >
                  Consultar por WhatsApp
                </a>
              </div>
            </div>

            <div className="relative lg:col-span-7">
              <div className="relative overflow-hidden rounded-[32px] lg:-mr-24 lg:rounded-r-none">
                <img
                  src={PHOTOS.hero}
                  alt="Dormitorio luminoso con cama tendida y almohadas blancas"
                  className="h-[300px] w-full object-cover sm:h-[420px] lg:h-[520px]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-sage-900/25 to-transparent" />
              </div>
            </div>
          </div>

          <p
            aria-hidden
            className="pointer-events-none relative z-10 -mt-[0.5em] select-none font-semibold leading-[0.78] tracking-[-0.06em] text-honey-400 [font-size:clamp(5.5rem,21vw,18rem)]"
          >
            descansá<span className="text-white">.</span>
          </p>
        </div>
      </section>

      {/* ───────── Promesa ───────── */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto grid max-w-site items-center gap-12 px-5 sm:px-8 lg:px-12 2xl:px-16 lg:grid-cols-12 lg:gap-16">
          <div className="relative lg:col-span-5">
            <img
              src={PHOTOS.bedLight}
              alt="Cama con colchón y ropa de cama clara"
              loading="lazy"
              className="aspect-[4/5] w-full rounded-[32px] object-cover shadow-soft-lg"
            />
            <div className="absolute -bottom-6 -right-4 rounded-2xl bg-white px-5 py-4 shadow-soft sm:-right-8">
              <p className="text-3xl font-semibold tracking-tight text-sage-700 tabular">{products.length}</p>
              <p className="text-sm text-ink-soft">productos en catálogo</p>
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <SectionHeading eyebrow="Nuestra promesa" title="Un colchón para cada forma de dormir" />
            <div className="mt-6 max-w-xl space-y-4 text-base leading-relaxed text-ink-soft">
              <p>
                Si te gusta una superficie firme, los colchones de espuma de alta y altísima densidad sostienen bien la
                espalda. Si preferís algo más mullido y fresco, los de resortes, tradicionales o individuales, distribuyen
                mejor el peso.
              </p>
              <p>
                No hace falta adivinar: contanos cómo dormís, cuánto pesás y qué medida necesitás, y te recomendamos el
                modelo justo, con el precio a la vista.
              </p>
            </div>
            <Link
              to="/products?cat=COLCHONES"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-honey-400 px-6 py-3.5 text-base font-semibold text-ink transition hover:bg-honey-500 active:scale-[0.98]"
            >
              Ver colchones <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ───────── Por qué elegirnos ───────── */}
      <section className="pb-24">
        <div className="mx-auto max-w-site px-5 sm:px-8 lg:px-12 2xl:px-16">
          <div className="border-t border-sage-200 pt-20">
            <div className="grid gap-14 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <SectionHeading title={<>¿Por qué comprar<br className="hidden lg:block" /> con nosotros?</>} />
                <img
                  src={mattressImage}
                  alt="Colchón sobre base en un dormitorio"
                  loading="lazy"
                  className={`mt-10 hidden aspect-[4/3] w-full rounded-[28px] lg:block ${mattressImage.includes('unsplash') ? 'object-cover' : 'bg-white object-contain p-3 shadow-soft'}`}
                />
              </div>
              <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
                {benefits.map((b) => (
                  <div key={b.title}>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-honey-600 shadow-soft ring-1 ring-sage-900/5">
                      <b.icon className="h-6 w-6" strokeWidth={1.5} />
                    </span>
                    <h3 className="mt-5 text-base font-semibold text-ink">{b.title}</h3>
                    <p className="mt-2 text-base leading-relaxed text-ink-soft">{b.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Destacados ───────── */}
      {featured.length > 0 && (
        <section className="bg-white py-24">
          <div className="mx-auto max-w-site px-5 sm:px-8 lg:px-12 2xl:px-16">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <SectionHeading eyebrow="Destacados" title="Los más elegidos" />
              <Link to="/products" className="group inline-flex items-center gap-2 text-base font-semibold text-sage-700">
                Ver todo el catálogo
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} variant="featured" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ───────── Cómo comprar ───────── */}
      <section className="relative overflow-hidden bg-sage-600">
        <div className="mx-auto grid max-w-site items-center gap-12 px-5 py-24 sm:px-8 lg:grid-cols-2">
          <div>
            <SectionHeading light eyebrow="Así de simple" title="Cómo comprar tu colchón" />
            <ol className="mt-10 space-y-8">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-honey-400 text-base font-semibold text-ink">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-white">{s.title}</h3>
                    <p className="mt-1 max-w-sm text-base leading-relaxed text-white/80">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="relative">
            <img
              src={PHOTOS.bedroom}
              alt="Habitación con sommier y almohadas"
              loading="lazy"
              className="aspect-[5/4] w-full rounded-[32px] object-cover shadow-soft-lg lg:rotate-[2deg]"
            />
          </div>
        </div>
      </section>

      {/* ───────── Ofertas ───────── */}
      {offers.length > 0 && (
        <section id="ofertas" className="scroll-mt-24 py-24">
          <div className="mx-auto max-w-site px-5 sm:px-8 lg:px-12 2xl:px-16">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div>
                <SectionHeading eyebrow="Ofertas" title="Precios que convienen" />
                {savingPct > 0 && (
                  <p className="mt-3 max-w-md text-base text-ink-soft">
                    Los modelos de entrada de cada línea. Pagando contado ahorrás {savingPct}% sobre el precio con tarjeta.
                  </p>
                )}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => scrollOffers(-1)}
                  aria-label="Ofertas anteriores"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-sage-700 shadow-soft ring-1 ring-sage-900/5 transition hover:bg-sage-100 active:scale-95"
                >
                  <ArrowLeft className="h-5 w-5" strokeWidth={1.75} />
                </button>
                <button
                  onClick={() => scrollOffers(1)}
                  aria-label="Más ofertas"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-sage-600 text-white shadow-soft transition hover:bg-sage-700 active:scale-95"
                >
                  <ArrowRight className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>
          <div
            ref={offersRef}
            className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth site-bleed pb-6"
          >
            {offers.map((p) => (
              <div key={p.id} className="w-[78%] shrink-0 snap-start sm:w-[45%] lg:w-[30%] xl:w-[23%] 2xl:w-[19%]">
                <ProductCard product={p} variant="offer" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ───────── Categorías ───────── */}
      <section className="pb-24">
        <div className="mx-auto max-w-site px-5 sm:px-8 lg:px-12 2xl:px-16">
          <SectionHeading eyebrow="Categorías" title="Encontrá lo que buscás" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => (
              <Link
                key={c.id}
                to={`/products?cat=${c.id}`}
                className="group flex flex-col rounded-[28px] bg-white p-3 shadow-soft ring-1 ring-sage-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-soft-lg"
              >
                <div className="aspect-[4/3] overflow-hidden rounded-[20px] bg-white">
                  <img
                    src={c.img}
                    alt=""
                    loading="lazy"
                    className={`h-full w-full transition duration-700 group-hover:scale-105 ${
                      c.img.includes('unsplash') ? 'object-cover' : 'object-contain p-2'
                    }`}
                  />
                </div>
                <div className="flex items-end justify-between gap-4 px-2 pb-2 pt-4">
                  <div>
                    <h3 className="text-lg font-semibold text-ink">{c.label}</h3>
                    <p className="mt-0.5 text-base text-ink-soft">
                      {c.text}
                      {counts[c.id] ? <span className="block text-sm text-sage-600">{counts[c.id]} modelos</span> : null}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-100 text-sage-700 transition group-hover:bg-honey-400 group-hover:text-ink">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── CTA final ───────── */}
      <section className="overflow-hidden bg-sage-100">
        <div className="mx-auto max-w-4xl px-5 pt-24 text-center sm:px-8">
          <SectionHeading title="Calidad que se siente, precio que se entiende" />
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-ink-soft">
            Pasamos un tercio de la vida durmiendo. Elegí bien con quién: probá, compará y llevate el colchón que te
            queda cómodo.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-full bg-sage-600 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-sage-700 active:scale-[0.98]"
            >
              Ver catálogo
            </Link>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-honey-400 px-6 py-3.5 text-base font-semibold text-ink transition hover:bg-honey-500 active:scale-[0.98]"
            >
              Pedir asesoramiento
            </a>
          </div>
        </div>
        <div className="mx-auto mt-16 max-w-5xl px-5 sm:px-8 lg:px-12 2xl:px-16">
          <img
            src={PHOTOS.headboard}
            alt="Cama tendida con almohadas y acolchado"
            loading="lazy"
            className="aspect-[16/7] w-full rounded-t-[36px] object-cover"
          />
        </div>
      </section>
    </div>
  );
};

export default HomePage;
