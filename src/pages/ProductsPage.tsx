import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, SearchX } from 'lucide-react';
import { useProducts } from '../contexts/ProductContext';
import { FILTER_CHIPS } from '../components/IconComponents';
import ProductCard from '../components/public/ProductCard';
import { formatARS } from '../components/public/storefront';

type SortKey = 'name' | 'price-low' | 'price-high' | 'newest';
const SORT_KEYS: SortKey[] = ['name', 'price-low', 'price-high', 'newest'];
const PAGE_SIZE = 24;

const ProductsPage: React.FC = () => {
  const { products, loading } = useProducts();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeFilter = searchParams.get('cat') || 'TODOS';
  const sortParam = searchParams.get('sort') as SortKey | null;
  const sortBy: SortKey = sortParam && SORT_KEYS.includes(sortParam) ? sortParam : 'newest';

  const [searchQuery, setSearchQuery] = useState('');
  const maxPrice = products.length > 0 ? Math.max(...products.map((p) => p.precioContado)) : 2000000;
  const [priceRange, setPriceRange] = useState<[number, number]>([0, maxPrice]);
  const [showFilters, setShowFilters] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);

  // Cuando llegan los productos, ajustar el tope del rango de precio
  useEffect(() => {
    setPriceRange(([min]) => [min, maxPrice]);
  }, [maxPrice]);

  const updateParam = (key: string, value: string, defaultValue: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === defaultValue) next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    let filtered = products;

    if (activeFilter !== 'TODOS') {
      if (activeFilter === 'RESORTES' || activeFilter === 'ESPUMA') {
        const needle = activeFilter === 'RESORTES' ? 'resortes' : 'espuma';
        filtered = filtered.filter(
          (p) => (p.tipo === 'COLCHONES' || p.tipo === 'SOMMIERS') && p.subtipo.toLowerCase().includes(needle)
        );
      } else {
        filtered = filtered.filter((p) => p.tipo === activeFilter);
      }
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (p) =>
          p.nombre.toLowerCase().includes(q) ||
          p.codigo.toLowerCase().includes(q) ||
          p.marca.toLowerCase().includes(q) ||
          p.subtipo.toLowerCase().includes(q) ||
          p.medidas.toLowerCase().includes(q) ||
          p.detalles.toLowerCase().includes(q)
      );
    }

    filtered = filtered.filter((p) => p.precioContado >= priceRange[0] && p.precioContado <= priceRange[1]);

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'price-low':
          return a.precioContado - b.precioContado;
        case 'price-high':
          return b.precioContado - a.precioContado;
        case 'newest':
          return b.id - a.id;
        case 'name':
        default:
          return a.nombre.localeCompare(b.nombre);
      }
    });
  }, [activeFilter, searchQuery, priceRange, sortBy, products]);

  // Volver a la primera "página" al cambiar filtros
  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [activeFilter, searchQuery, priceRange, sortBy]);

  const priceFiltered = priceRange[0] > 0 || priceRange[1] < maxPrice;
  const hasFilters = activeFilter !== 'TODOS' || !!searchQuery.trim() || priceFiltered;

  const resetFilters = () => {
    setSearchQuery('');
    setPriceRange([0, maxPrice]);
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const activeLabel = FILTER_CHIPS.find((c) => c.id === activeFilter)?.label;

  return (
    <div className="min-h-screen">
      {/* Encabezado */}
      <section className="relative overflow-hidden bg-sage-600">
        <div className="pointer-events-none absolute -right-32 -top-24 h-96 w-96 rounded-full bg-honey-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-site px-5 pb-14 pt-12 sm:px-8 sm:pt-16">
          <p className="text-base font-medium text-honey-300">Catálogo</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl">
            {activeFilter === 'TODOS' ? 'Todo para tu descanso' : activeLabel}
          </h1>
          <p className="mt-4 max-w-xl text-base text-white/80">
            Precios actualizados de contado y con tarjeta. Buscá por nombre, medida o código.
          </p>

          <div className="relative mt-8 max-w-2xl">
            <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft" strokeWidth={1.75} />
            <input
              type="search"
              placeholder="Ej: resortes, 140 x 190, TM Noche…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Buscar productos"
              className="h-14 w-full rounded-full border-0 bg-white pl-14 pr-12 text-base text-ink shadow-soft placeholder:text-ink-soft/70 focus:outline-none focus:ring-4 focus:ring-honey-400/60"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                aria-label="Borrar búsqueda"
                className="absolute right-4 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft hover:bg-sage-100"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Barra de filtros */}
      <div className="sticky top-20 z-40 border-b border-sage-200 bg-sage-50/90 backdrop-blur">
        <div className="mx-auto flex max-w-site items-center gap-3 px-5 py-4 sm:px-8">
          <div className="no-scrollbar -mx-1 flex flex-1 gap-2 overflow-x-auto px-1 py-1">
            {FILTER_CHIPS.map((chip) => {
              const Icon = chip.icon;
              const isActive = activeFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  onClick={() => updateParam('cat', chip.id, 'TODOS')}
                  aria-pressed={isActive}
                  className={`flex shrink-0 items-center gap-2.5 rounded-full px-5 py-3 text-base font-semibold transition active:scale-[0.97] ${
                    isActive
                      ? 'bg-sage-600 text-white shadow-soft'
                      : 'bg-white text-ink-soft ring-1 ring-sage-200 hover:text-ink hover:ring-sage-300'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {chip.label}
                </button>
              );
            })}
          </div>
          <button
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className={`flex h-12 shrink-0 items-center gap-2 rounded-full px-5 text-base font-semibold ring-1 transition ${
              showFilters || priceFiltered ? 'bg-honey-400 text-ink ring-honey-400' : 'bg-white text-ink ring-sage-200 hover:ring-sage-300'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">Filtros</span>
          </button>
        </div>

        {showFilters && (
          <div className="border-t border-sage-200 bg-white">
            <div className="mx-auto grid max-w-site gap-6 px-5 py-6 sm:px-8 md:grid-cols-[1fr_1fr_auto] md:items-end">
              <label className="block">
                <span className="flex justify-between text-base text-ink-soft">
                  Precio mínimo <span className="font-medium text-ink tabular">{formatARS(priceRange[0])}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={maxPrice}
                  step={10000}
                  value={priceRange[0]}
                  onChange={(e) => setPriceRange([Math.min(parseInt(e.target.value), priceRange[1]), priceRange[1]])}
                  className="range-sage mt-4 w-full"
                />
              </label>
              <label className="block">
                <span className="flex justify-between text-base text-ink-soft">
                  Precio máximo <span className="font-medium text-ink tabular">{formatARS(priceRange[1])}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={maxPrice}
                  step={10000}
                  value={priceRange[1]}
                  onChange={(e) => setPriceRange([priceRange[0], Math.max(parseInt(e.target.value), priceRange[0])])}
                  className="range-sage mt-4 w-full"
                />
              </label>
              <button
                onClick={() => setPriceRange([0, maxPrice])}
                className="h-10 rounded-full px-4 text-base font-medium text-sage-700 hover:bg-sage-100"
              >
                Restablecer precio
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Resultados */}
      <section className="mx-auto max-w-site px-5 py-10 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-base text-ink-soft">
            <span className="font-semibold text-ink tabular">{filteredProducts.length}</span> de{' '}
            <span className="tabular">{products.length}</span> productos
            {hasFilters && (
              <button onClick={resetFilters} className="ml-3 font-medium text-sage-700 underline underline-offset-4 hover:text-sage-900">
                Limpiar filtros
              </button>
            )}
          </p>
          <label className="flex items-center gap-3 text-base text-ink-soft">
            Ordenar por
            <select
              value={sortBy}
              onChange={(e) => updateParam('sort', e.target.value, 'newest')}
              className="h-10 rounded-full border-0 bg-white px-4 pr-9 text-base font-medium text-ink ring-1 ring-sage-200 focus:outline-none focus:ring-2 focus:ring-sage-600"
            >
              <option value="newest">Más recientes</option>
              <option value="price-low">Menor precio</option>
              <option value="price-high">Mayor precio</option>
              <option value="name">Nombre (A–Z)</option>
            </select>
          </label>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-[28px] bg-white p-3 shadow-soft">
                <div className="aspect-[4/3] rounded-[20px] bg-sage-100" />
                <div className="space-y-3 px-2 py-5">
                  <div className="h-3 w-1/3 rounded bg-sage-100" />
                  <div className="h-5 w-3/4 rounded bg-sage-100" />
                  <div className="h-7 w-1/2 rounded bg-sage-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="mx-auto max-w-md rounded-[28px] bg-white px-8 py-16 text-center shadow-soft">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-100 text-sage-600">
              <SearchX className="h-7 w-7" strokeWidth={1.5} />
            </span>
            <h2 className="mt-5 text-xl font-semibold text-ink">No encontramos productos</h2>
            <p className="mt-2 text-base text-ink-soft">Probá con otra palabra, otra categoría o ampliá el rango de precio.</p>
            <button
              onClick={resetFilters}
              className="mt-6 rounded-full bg-sage-600 px-6 py-3 text-base font-semibold text-white transition hover:bg-sage-700 active:scale-[0.98]"
            >
              Ver todos los productos
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {filteredProducts.slice(0, visible).map((product) => (
                <ProductCard key={product.id} product={product} variant="catalog" />
              ))}
            </div>
            {visible < filteredProducts.length && (
              <div className="mt-14 text-center">
                <button
                  onClick={() => setVisible((v) => v + PAGE_SIZE)}
                  className="rounded-full bg-white px-8 py-3.5 text-base font-semibold text-ink shadow-soft ring-1 ring-sage-200 transition hover:bg-sage-100 active:scale-[0.98]"
                >
                  Ver más productos ({filteredProducts.length - visible} restantes)
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default ProductsPage;
