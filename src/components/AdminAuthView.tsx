import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface AdminAuthViewProps {
  needsSetup: boolean;
  onAuthenticated: (token: string, email: string) => void;
  onBackToStore: () => void;
}

export function AdminAuthView({
  needsSetup,
  onAuthenticated,
  onBackToStore,
}: AdminAuthViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError('Ingresa tu correo electrónico.');
      return;
    }

    if (needsSetup) {
      if (password.length < 8) {
        setError('La contraseña debe tener al menos 8 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        return;
      }
    } else if (!password) {
      setError('Ingresa tu contraseña.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/auth/setup' : '/api/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await response.json()) as { token?: string; email?: string; error?: string };

      if (!response.ok || !data.token || !data.email) {
        setError(data.error || 'No se pudo iniciar sesión. Intenta nuevamente.');
        return;
      }

      onAuthenticated(data.token, data.email);
    } catch {
      setError('Error de conexión con el servidor. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="max-w-lg mx-auto px-page-margin py-section">
      <div className="mb-gutter-md">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant hover:text-light-primary transition-colors duration-150 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver a la tienda</span>
        </button>
      </div>

      <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col items-center text-center gap-gutter-sm">
          <BrandMark />
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              {needsSetup ? 'Configurar acceso de administrador' : 'Acceso de administrador'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-sm">
              {needsSetup
                ? 'Crea por única vez el correo y la contraseña exclusivos para administrar Crown Star.'
                : 'Ingresa tu correo y contraseña para gestionar productos, stock, promociones y pedidos.'}
            </p>
          </div>
        </div>

        {needsSetup && (
          <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex items-start gap-gutter-sm">
            <ShieldCheck className="w-5 h-5 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-body text-body-md text-light-on-surface-variant">
              Esta configuración se bloquea automáticamente una vez guardada. Tu contraseña se almacena cifrada en el servidor.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="admin-email" className="font-label text-label-sm text-light-on-surface">
              Correo electrónico
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@crownstar.store"
              className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="admin-password"
              className="font-label text-label-sm text-light-on-surface"
            >
              Contraseña
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={needsSetup ? 'Mínimo 8 caracteres' : 'Ingresa tu contraseña'}
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest pl-gutter-md pr-11 py-gutter-sm text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-light-outline hover:text-light-on-surface cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {needsSetup && (
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="admin-confirm-password"
                className="font-label text-label-sm text-light-on-surface"
              >
                Confirmar contraseña
              </label>
              <input
                id="admin-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repite la contraseña"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="font-body text-body-md text-light-error bg-light-error-container/50 px-gutter-sm py-gutter-xs rounded-md"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-gutter-xs w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors duration-150 cursor-pointer"
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>
              {submitting
                ? 'Verificando...'
                : needsSetup
                  ? 'Crear cuenta y entrar'
                  : 'Iniciar sesión'}
            </span>
          </button>
        </form>
      </div>
    </section>
  );
}
