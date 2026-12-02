"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { signIn, signUp } from "../actions";
import { supabaseConfigured } from "@/lib/supabase/env";
import { isEmail, normalizeEmail, passwordRules } from "@/lib/password";

// El registro solo se ofrece mientras NEXT_PUBLIC_ADMIN_SIGNUP=1. Cuando todos los administradores ya tengan cuenta, se quita y el panel solo muestra "Entrar".
const SIGNUP_OPEN = process.env.NEXT_PUBLIC_ADMIN_SIGNUP === "1";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const rules = passwordRules(password, email);
  const strong = rules.every((r) => r.ok);
  const matches = password === again;
  const canSignUp = isEmail(email) && strong && matches;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "up" && !canSignUp) return;
    setError("");
    setInfo("");
    setBusy(true);
    if (mode === "in") {
      const r = await signIn(email, password);
      if (r.ok) router.push("/admin");
      else setError(r.error);
    } else {
      const r = await signUp(email, password);
      if (!r.ok) setError(r.error);
      else if (r.needsConfirm) setInfo("Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.");
      else router.push("/admin");
    }
    setBusy(false);
  };

  const input = "w-full h-12 rounded-xl border border-line px-4 text-base bg-paper focus:border-ink outline-none";
  return (
    <div className="container-x py-14 max-w-md">
      <h1 className="text-3xl font-extrabold tracking-tight">Panel de administración</h1>
      <p className="text-muted mt-2">{mode === "in" ? "Entra con tu cuenta de administrador." : "Crea tu cuenta. Luego se te asigna el permiso de administrador."}</p>
      {!supabaseConfigured && <p className="mt-4 rounded-xl bg-concrete p-4 text-danger font-semibold text-sm">Supabase no está configurado en este entorno.</p>}
      <form onSubmit={submit} className="mt-8 space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-bold mb-1.5">Correo</label>
          <input id="email" type="email" autoComplete="email" required className={input} value={email} onChange={(e) => setEmail(normalizeEmail(e.target.value))} autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email" />
          {mode === "up" && <p className="text-xs text-muted mt-1.5">Se guarda siempre en minúsculas y sin espacios.</p>}
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-bold mb-1.5">Contraseña</label>
          <div className="relative">
            <input id="password" type={show ? "text" : "password"} autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={mode === "up" ? 12 : undefined} className={`${input} pr-24`} value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold underline underline-offset-4">{show ? "Ocultar" : "Mostrar"}</button>
          </div>
        </div>
        {mode === "up" && (
          <>
            <div>
              <label htmlFor="again" className="block text-sm font-bold mb-1.5">Repite la contraseña</label>
              <input id="again" type={show ? "text" : "password"} autoComplete="new-password" required className={input} value={again} onChange={(e) => setAgain(e.target.value)} />
              {again && !matches && <p role="alert" className="text-danger font-semibold text-sm mt-1.5">Las contraseñas no coinciden.</p>}
            </div>
            <ul aria-label="Requisitos de la contraseña" className="rounded-xl bg-concrete p-4 text-sm space-y-1.5">
              {rules.map((r) => (
                <li key={r.key} className={r.ok ? "text-ok font-semibold" : "text-muted"}>
                  <span aria-hidden>{r.ok ? "✓" : "○"}</span> {r.label}
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted">Tip: una frase larga con números y un símbolo es más fácil de recordar y más difícil de adivinar. Usa una clave que no tengas en otro sitio.</p>
          </>
        )}
        {error && <p role="alert" className="text-danger font-semibold text-sm">{error}</p>}
        {info && <p role="status" className="text-ok font-semibold text-sm">{info}</p>}
        <button className="btn btn-primary w-full" disabled={busy || (mode === "up" && !canSignUp)}>{busy ? "Un momento…" : mode === "in" ? "Entrar" : "Crear cuenta"}</button>
      </form>
      {SIGNUP_OPEN && <button className="mt-5 text-sm font-bold underline underline-offset-4" onClick={() => { setMode(mode === "in" ? "up" : "in"); setError(""); setInfo(""); setAgain(""); setShow(false); }}>
        {mode === "in" ? "Aún no tengo cuenta" : "Ya tengo cuenta"}
      </button>}
    </div>
  );
}
