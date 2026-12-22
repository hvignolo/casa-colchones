import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import LoginForm from '../LoginForm';
import Logo from '../components/public/Logo';
import { PHOTOS, whatsappLink } from '../components/public/storefront';

const AdminLogin: React.FC = () => {
  const { isAuthenticated, login } = useAuth();
  const { storeData } = useStore();
  const location = useLocation();

  // Si ya hay sesión, ir directo al panel (o a la página que se pidió)
  if (isAuthenticated) {
    const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/admin';
    return <Navigate to={from} replace />;
  }

  const handleLogin = (username: string, password: string, businessName: string) =>
    login(username, password, businessName);

  const helpUrl = whatsappLink(storeData.phone, 'Hola! No puedo ingresar al panel de administración.');

  return (
    <div className="storefront min-h-screen bg-sage-50 font-display text-ink antialiased lg:grid lg:grid-cols-2">
      {/* Panel de marca (solo escritorio) */}
      <aside className="relative hidden overflow-hidden bg-sage-700 lg:block">
        <img
          src={PHOTOS.hero}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-40 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-sage-900/90 via-sage-800/50 to-sage-700/60" />
        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <Logo light />
          <div className="max-w-md">
            <p className="text-base font-medium text-honey-300">Panel de administración</p>
            <h2 className="mt-3 text-4xl font-semibold leading-[1.1] tracking-tight text-white xl:text-5xl">
              Precios, stock y ventas en un solo lugar
            </h2>
            <p className="mt-4 text-base leading-relaxed text-white/80">
              Lo que cargues acá se ve al instante en la tienda.
            </p>
          </div>
        </div>
      </aside>

      {/* Formulario */}
      <main className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:min-h-0">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            to="/"
            className="ml-auto flex items-center gap-2 rounded-full px-4 py-2 text-base font-medium text-sage-700 transition hover:bg-sage-100"
          >
            <ArrowLeft className="h-4 w-4" /> Volver al sitio
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Ingresar</h1>
            <p className="mt-2 text-base text-ink-soft">Usá tu email y contraseña de administrador.</p>

            <div className="mt-8 rounded-[28px] bg-white p-6 shadow-soft ring-1 ring-sage-900/5 sm:p-8">
              <LoginForm onLogin={handleLogin} onShowToast={() => undefined} />
            </div>

            <p className="mt-6 text-center text-base text-ink-soft">
              ¿No podés ingresar?{' '}
              <a
                href={helpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-sage-700 underline underline-offset-4 hover:text-sage-900"
              >
                <MessageCircle className="h-4 w-4" /> Escribinos por WhatsApp
              </a>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminLogin;
