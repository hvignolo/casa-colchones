import React, { Fragment, useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, SearchX } from 'lucide-react';
import { useProducts } from '../contexts/ProductContext';
import { FILTER_CHIPS } from '../components/IconComponents';
import { CHIP_GROUP_STARTS } from '../constants';
import { ChipFilter, isChipActive, matchesChips, toggleChip } from '../filters';
import ProductCard from '../components/public/ProductCard';
import { formatARS, productWidth, WIDTH_OPTIONS } from '../components/public/storefront';

type SortKey = 'name' | 'price-low' | 'price-high' | 'newest';
const SORT_KEYS: SortKey[] = ['name', 'price-low', 'price-high', 'newest'];
const PAGE_SIZE = 24;

const ProductsPage: React.FC = () => {
  const { products, loading } = useProducts();
  const [searchParams, setSearchParams] = useSearchParams();

  // Los enlaces viejos usaban ?cat=ESPUMA o ?cat=RESORTES
  const catParam = searchParams.get('cat') || '';
  const isOldMaterialLink = catParam === 'ESPUMA' || catParam === 'RESORTES';
  const category = isOldMaterialLink ? '' : catParam;
  const material = isOldMaterialLink ? catParam : searchParams.get('material') || '';
  const chipFilter: ChipFilter = useMemo(() => ({ category, material }), [category, material]);
  const sortParam = searchParams.get('sort') as SortKey | null;
  const sortBy: SortKey = sortParam && SORT_KEYS.includes(sortParam) ? sortParam : 'newest';
  const widthParam = searchParams.get('medida') || '';
  const selectedWidths = useMemo(
    () => widthParam.split(',').map(Number).filter((w) => WIDTH_OPTIONS.includes(w)),
    [widthParam]
  );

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

  // Todos los filtros menos la medida: sirve para contar cuántos hay de cada una
  const baseProducts = useMemo(() => {
    let filtered = products.filter((p) => matchesChips(p, chipFilter));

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

    return filtered.filter((p) => p.precioContado >= priceRange[0] && p.precioContado <= priceRange[1]);
  }, [chipFilter, searchQuery, priceRange, products]);

  const widthCounts = useMemo(() => {
    const counts = new Map<number, number>();
    baseProducts.forEach((p) => {
      const width = productWidth(p.medidas);
      if (width !== null) counts.set(width, (counts.get(width) || 0) + 1);
    });
    return counts;
  }, [baseProducts]);

  const filteredProducts = useMemo(() => {
    const filtered = selectedWidths.length
      ? baseProducts.filter((p) => selectedWidths.includes(productWidth(p.medidas) as number))
      : baseProducts;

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
  }, [baseProducts, selectedWidths, sortBy]);

  // Volver a la primera "página" al cambiar filtros
  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [chipFilter, searchQuery, priceRange, selectedWidths, sortBy]);

  const priceFiltered = priceRange[0] > 0 || priceRange[1] < maxPrice;
  const sideFiltered = priceFiltered || selectedWidths.length > 0;
  const hasFilters = !!category || !!material || !!searchQuery.trim() || sideFiltered;

  const selectChip = (chipId: string) => {
    const next = toggleChip(chipFilter, chipId);
    const params = new URLSearchParams(searchParams);
    if (next.category) params.set('cat', next.category);
    else params.delete('cat');
    if (next.material) params.set('material', next.material);
    else params.delete('material');
    setSearchParams(params, { replace: true });
  };

  const toggleWidth = (width: number) => {
    const next = selectedWidths.includes(width)
      ? selectedWidths.filter((w) => w !== width)
      : [...selectedWidths, width].sort((a, b) => a - b);
    updateParam('medida', next.join(','), '');
  };

  const resetFilters = () => {
    setSearchQuery('');
    setPriceRange([0, maxPrice]);
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const chipLabel = (id: string) => FILTER_CHIPS.find((c) => c.id === id)?.label;
  const title =
    category && material
      ? `${chipLabel(category)} de ${chipLabel(material)?.toLowerCase()}`
      : chipLabel(category || material) || 'Todo para tu descanso';

  // Mismo contenido en la columna izquierda (escritorio) y en el panel (móvil)
  const filterPanel = (
    <div className="space-y-8">
      <fieldset>
        <legend className="text-lg font-semibold text-ink">Medida (ancho)</legend>
        <ul className="mt-3 space-y-1">
          {WIDTH_OPTIONS.map((width) => {
            const count = widthCounts.get(width) || 0;
            const checked = selectedWidths.includes(width);
            const disabled = count === 0 && !checked;
            return (
              <li key={width}>
                <label
                  className={`flex items-center gap-3 rounded-lg px-2 py-1.5 text-base ${
                    disabled ? 'cursor-default text-ink-soft/40' : 'cursor-pointer text-ink-soft hover:bg-sage-100 hover:text-ink'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggleWidth(width)}
                    className="h-4 w-4 accent-sage-600"
                  />
                  <span className={`flex-1 tabular ${checked ? 'font-semibold text-ink' : ''}`}>{width} cm</span>
                  <span className="text-sm tabular">({count})</span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-lg font-semibold text-ink">Precio</legend>
        <label className="block pt-3">
          <span className="flex justify-between text-base text-ink-soft">
            Mínimo <span className="font-medium text-ink tabular">{formatARS(priceRange[0])}</span>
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
            Máximo <span className="font-medium text-ink tabular">{formatARS(priceRange[1])}</span>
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
        {priceFiltered && (
          <button
            onClick={() => setPriceRange([0, maxPrice])}
            className="text-base font-medium text-sage-700 underline underline-offset-4 hover:text-sage-900"
          >
            Restablecer precio
          </button>
        )}
      </fieldset>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* Encabezado */}
      <section className="relative overflow-hidden bg-sage-600">
        <div className="pointer-events-none absolute -right-32 -top-24 h-96 w-96 rounded-full bg-honey-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-site px-5 pb-14 pt-12 sm:px-8 sm:pt-16">
          <p className="text-base font-medium text-honey-300">Catálogo</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl">
            {title}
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
              const isActive = isChipActive(chipFilter, chip.id);
              return (
                <Fragment key={chip.id}>
                {CHIP_GROUP_STARTS.includes(chip.id) && <span aria-hidden className="my-2 w-px shrink-0 bg-sage-300" />}
                <button
                  onClick={() => selectChip(chip.id)}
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
                </Fragment>
              );
            })}
          </div>
          <button
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className={`flex h-12 shrink-0 items-center gap-2 rounded-full px-5 text-base font-semibold ring-1 transition lg:hidden ${
              showFilters || sideFiltered ? 'bg-honey-400 text-ink ring-honey-400' : 'bg-white text-ink ring-sage-200 hover:ring-sage-300'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">Filtros</span>
          </button>
        </div>

        {showFilters && (
          <div className="max-h-[60vh] overflow-y-auto border-t border-sage-200 bg-white px-5 py-6 sm:px-8 lg:hidden">
            {filterPanel}
          </div>
        )}
      </div>

      {/* Resultados */}
      <section className="mx-auto flex max-w-site items-start gap-8 px-5 py-10 sm:px-8">
        <aside
          aria-label="Filtros"
          className="sticky top-44 hidden max-h-[calc(100vh-12rem)] w-60 shrink-0 overflow-y-auto pb-3 pr-2 lg:block"
        >
          {filterPanel}
        </aside>

        <div className="min-w-0 flex-1">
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
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3 min-[1360px]:grid-cols-4">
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
            <p className="mt-2 text-base text-ink-soft">Probá con otra palabra, otra categoría o quitá algún filtro.</p>
            <button
              onClick={resetFilters}
              className="mt-6 rounded-full bg-sage-600 px-6 py-3 text-base font-semibold text-white transition hover:bg-sage-700 active:scale-[0.98]"
            >
              Ver todos los productos
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3 min-[1360px]:grid-cols-4">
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
        </div>
      </section>
    </div>
  );
};

export default ProductsPage;
