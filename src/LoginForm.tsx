import React, { useState } from 'react';
import { Eye, EyeOff, Lock, TriangleAlert } from 'lucide-react';

interface LoginFormProps {
  onLogin: (username: string, password: string, businessName: string) => Promise<boolean>;
  onShowToast: (message: string) => void;
}

const inputClass = (hasError: boolean) =>
  `h-12 w-full rounded-xl border-0 bg-white px-4 text-base text-ink ring-1 transition placeholder:text-ink-soft/60 focus:outline-none focus:ring-2 disabled:opacity-60 ${
    hasError ? 'ring-red-400 focus:ring-red-500' : 'ring-sage-200 focus:ring-sage-600'
  }`;

/** Solo el formulario: el layout de la pantalla lo pone AdminLogin. */
const LoginForm: React.FC<LoginFormProps> = ({ onLogin }) => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!formData.email.trim()) {
      setLoginError('Ingresá tu email.');
      return;
    }
    if (!formData.password.trim()) {
      setLoginError('Ingresá tu contraseña.');
      return;
    }

    setIsLoading(true);
    try {
      const success = await onLogin(formData.email, formData.password, '');
      if (!success) {
        setLoginError('Email o contraseña incorrectos. Probá de nuevo.');
      }
    } catch (error) {
      console.error('Error during login:', error);
      setLoginError('No pudimos iniciar sesión. Revisá tu conexión y probá de nuevo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData({ ...formData, [field]: value });
    if (loginError) setLoginError('');
  };

  const hasError = !!loginError;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {hasError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl bg-red-50 px-4 py-3 text-base text-red-800 ring-1 ring-red-200"
        >
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
          <span className="font-medium">{loginError}</span>
        </div>
      )}

      <div>
        <label htmlFor="login-email" className="mb-2 block text-base font-medium text-ink">
          Email
        </label>
        <input
          type="email"
          id="login-email"
          name="email"
          value={formData.email}
          onChange={(e) => handleInputChange('email', e.target.value)}
          className={inputClass(hasError)}
          placeholder="tu@email.com"
          disabled={isLoading}
          autoComplete="email"
          aria-invalid={hasError}
        />
      </div>

      <div>
        <label htmlFor="login-password" className="mb-2 block text-base font-medium text-ink">
          Contraseña
        </label>
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            id="login-password"
            name="password"
            value={formData.password}
            onChange={(e) => handleInputChange('password', e.target.value)}
            className={`${inputClass(hasError)} pr-12`}
            placeholder="Tu contraseña"
            disabled={isLoading}
            autoComplete="current-password"
            aria-invalid={hasError}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={showPassword}
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-soft transition hover:bg-sage-100 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
          >
            {showPassword ? <EyeOff className="h-5 w-5" strokeWidth={1.75} /> : <Eye className="h-5 w-5" strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-sage-600 text-base font-semibold text-white shadow-soft transition hover:bg-sage-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-honey-400/60 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-sage-300 disabled:active:scale-100"
      >
        {isLoading ? (
          <>
            <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden>
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Ingresando…
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" strokeWidth={2} />
            Ingresar
          </>
        )}
      </button>
    </form>
  );
};

export default LoginForm;
