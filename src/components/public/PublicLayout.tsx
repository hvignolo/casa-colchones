import React, { useEffect, useState } from 'react';
import { Outlet, Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Search, UserRound, Phone, Mail, MapPin, Clock } from 'lucide-react';
import { useStore } from '../../contexts/StoreContext';
import { BRAND_NAME, whatsappLink } from './storefront';
import Logo from './Logo';

const PublicLayout: React.FC = () => {
  const { storeData } = useStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const waUrl = whatsappLink(storeData.phone, `Hola! Quería hacer una consulta.`);

  // Cerrar el menú y volver arriba al cambiar de página
  useEffect(() => {
    setIsMobileMenuOpen(false);
    if (!(location.state as { scrollTo?: string } | null)?.scrollTo) {
      window.scrollTo({ top: 0 });
    }
  }, [location.pathname, location.search, location.state]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative py-1 text-[17px] font-medium transition-colors after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:rounded-full after:bg-honey-400 after:transition-all ${
      isActive ? 'text-white after:w-full' : 'text-white/75 hover:text-white after:w-0 hover:after:w-full'
    }`;

  const navItems = (
    <>
      <NavLink to="/" end className={navLinkClass}>
        Inicio
      </NavLink>
      <NavLink to="/products" className={navLinkClass}>
        Productos
      </NavLink>
      <Link
        to="/"
        state={{ scrollTo: 'ofertas' }}
        className="relative py-1 text-[17px] font-medium text-white/75 transition-colors hover:text-white"
      >
        Ofertas
      </Link>
      <a href={waUrl} target="_blank" rel="noopener noreferrer" className="relative py-1 text-[17px] font-medium text-white/75 transition-colors hover:text-white">
        Contacto
      </a>
    </>
  );

  return (
    <div className="storefront min-h-screen bg-sage-50 font-display text-ink antialiased">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-ink"
      >
        Saltar al contenido
      </a>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-sage-600/95 backdrop-blur supports-[backdrop-filter]:bg-sage-600/80">
        <div className="mx-auto flex h-20 max-w-site items-center justify-between px-5 sm:px-8 lg:px-12 2xl:px-16">
          <Logo light />

          <nav className="hidden items-center gap-10 md:flex" aria-label="Principal">
            {navItems}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/products"
              className="hidden h-11 items-center gap-2 rounded-full bg-white/20 pl-4 pr-5 text-base text-white/80 ring-1 ring-white/20 transition hover:bg-white/25 hover:text-white sm:flex"
            >
              <Search className="h-4 w-4" strokeWidth={1.75} />
              Buscar
            </Link>
            <Link
              to="/admin"
              title="Ingreso administración"
              aria-label="Ingreso administración"
              className="hidden h-10 w-10 items-center justify-center rounded-full text-white/80 transition hover:bg-white/20 hover:text-white sm:flex"
            >
              <UserRound className="h-5 w-5" strokeWidth={1.75} />
            </Link>
            <button
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              aria-label={isMobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={isMobileMenuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-full text-white transition hover:bg-white/20 md:hidden"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <nav className="border-t border-white/10 px-5 pb-6 pt-4 md:hidden" aria-label="Principal móvil">
            <div className="flex flex-col items-start gap-4">
              {navItems}
              <Link to="/admin" className="mt-2 text-base text-white/60 hover:text-white">
                Ingreso administración
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main id="contenido">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-sage-200 bg-sage-50">
        <div className="mx-auto max-w-site px-5 pb-10 pt-16 sm:px-8">
          <div className="grid gap-12 md:grid-cols-12">
            <div className="md:col-span-4">
              <Logo />
              <p className="mt-5 max-w-xs text-base leading-relaxed text-ink-soft">
                Colchones, sommiers, respaldos y almohadas para que cada noche sea de descanso de verdad.
              </p>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-sage-600 px-5 py-2.5 text-base font-medium text-white transition hover:bg-sage-700 active:scale-[0.98]"
              >
                Escribinos por WhatsApp
              </a>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-base font-semibold text-ink">Tienda</h3>
              <ul className="mt-4 space-y-2.5 text-base text-ink-soft">
                <li><Link to="/" className="hover:text-sage-700">Inicio</Link></li>
                <li><Link to="/products" className="hover:text-sage-700">Catálogo</Link></li>
                <li><Link to="/" state={{ scrollTo: 'ofertas' }} className="hover:text-sage-700">Ofertas</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-base font-semibold text-ink">Categorías</h3>
              <ul className="mt-4 space-y-2.5 text-base text-ink-soft">
                <li><Link to="/products?cat=COLCHONES" className="hover:text-sage-700">Colchones</Link></li>
                <li><Link to="/products?cat=SOMMIERS" className="hover:text-sage-700">Sommiers</Link></li>
                <li><Link to="/products?cat=RESPALDOS" className="hover:text-sage-700">Respaldos</Link></li>
                <li><Link to="/products?cat=ALMOHADAS" className="hover:text-sage-700">Almohadas</Link></li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <h3 className="text-base font-semibold text-ink">Visitanos</h3>
              <ul className="mt-4 space-y-3 text-base text-ink-soft">
                <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" strokeWidth={1.75} />{storeData.location}</li>
                <li className="flex gap-3"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" strokeWidth={1.75} />{storeData.hours}</li>
                <li className="flex gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" strokeWidth={1.75} /><span className="tabular">{storeData.phone}</span></li>
                <li className="flex gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" strokeWidth={1.75} />{storeData.email}</li>
              </ul>
            </div>
          </div>

          <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-sage-200 pt-6 text-sm text-ink-soft sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} {BRAND_NAME}. Todos los derechos reservados.</p>
            <p>Precios en pesos argentinos, sujetos a modificación sin previo aviso.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
