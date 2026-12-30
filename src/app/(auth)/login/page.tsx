import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { safeNextPath } from "@/lib/validation";
import { enabledOAuthProviders } from "@/lib/auth-providers";
import { OAuthButtons } from "@/components/auth/oauth-buttons";

const OAUTH_ERRORS: Record<string, string> = {
  invite_required: "No se ha podido crear la cuenta. Inténtalo de nuevo desde «Crear cuenta».",
  oauth: "No se ha podido completar el acceso. Inténtalo de nuevo.",
  oauth_disabled: "Ese método de acceso no está activado todavía.",
};

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? safeNextPath(params.next) : undefined;
  const oauthError = typeof params.error === "string" ? OAUTH_ERRORS[params.error] : undefined;
  // Tras crear la cuenta sin sesión automática: aviso fijo (nunca texto de la URL) y email ya escrito.
  const created = params.created === "1";
  const email = typeof params.email === "string" && params.email.length <= 254 ? params.email : undefined;
  return (
    <div className="grid gap-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">Bienvenido de vuelta</h1>
        <p className="mt-1 text-sm text-muted">Tu Year Arc te está esperando.</p>
      </div>
      {oauthError ? (
        <p role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {oauthError}
        </p>
      ) : null}
      {created ? (
        <p role="status" className="rounded-2xl border border-success/40 bg-success-soft px-4 py-3 text-sm">
          ¡Cuenta creada! Entra con tu email y tu contraseña.
        </p>
      ) : null}
      <div className="grid gap-4 rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <OAuthButtons providers={enabledOAuthProviders()} next={next} />
        <LoginForm next={next} defaultEmail={email} />
      </div>
      <p className="text-center text-sm text-muted">
        ¿No tienes cuenta?{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="inline-block py-2 font-semibold text-primary hover:underline">
          Regístrate
        </Link>
      </p>
    </div>
  );
}
