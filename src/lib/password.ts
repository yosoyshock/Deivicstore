/** Reglas para crear una contraseña de administrador. Se usan en la pantalla y se vuelven a comprobar en el servidor. */
export const MIN_PASSWORD = 12;

const COMMON = ["123456789012", "password1234", "contrasena123", "qwertyuiop12", "administrador", "deivicstore", "deivic1234567", "abcdefghijkl"];

export type PasswordRule = { key: string; label: string; ok: boolean };

export const normalizeEmail = (v: string) => v.replace(/\s+/g, "").toLowerCase();
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

export function passwordRules(pw: string, email = ""): PasswordRule[] {
  const local = normalizeEmail(email).split("@")[0];
  const lower = pw.toLowerCase();
  return [
    { key: "len", label: `Mínimo ${MIN_PASSWORD} caracteres`, ok: pw.length >= MIN_PASSWORD },
    { key: "low", label: "Una letra minúscula", ok: /[a-z]/.test(pw) },
    { key: "up", label: "Una letra mayúscula", ok: /[A-Z]/.test(pw) },
    { key: "num", label: "Un número", ok: /\d/.test(pw) },
    { key: "sym", label: "Un símbolo (por ejemplo ! # $ % & *)", ok: /[^A-Za-z0-9\s]/.test(pw) },
    { key: "mail", label: "No contiene tu correo", ok: pw.length > 0 && !(local.length >= 3 && lower.includes(local)) },
    { key: "common", label: "No es una clave común ni repite un solo carácter", ok: pw.length > 0 && !COMMON.some((c) => lower.includes(c)) && new Set(pw).size > 3 },
  ];
}

/** Devuelve el primer problema, o null si la contraseña es válida. */
export function passwordError(pw: string, email = ""): string | null {
  const bad = passwordRules(pw, email).find((r) => !r.ok);
  return bad ? `La contraseña no cumple: ${bad.label.toLowerCase()}.` : null;
}
