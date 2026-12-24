// Server-side checks for form input. Anything from a browser is untrusted, even our own forms.

/** Thrown with the name of the field that failed; the page shows a message for it. */
export class InvalidInput extends Error {
  constructor(public field: string) {
    super(`invalid ${field}`);
  }
}

const raw = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
};

export function text(form: FormData, name: string, { required = false, max = 200 } = {}): string {
  const v = raw(form, name);
  if ((required && !v) || v.length > max) throw new InvalidInput(name);
  return v;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isId = (v: unknown): v is string => typeof v === "string" && UUID.test(v);
export function id(form: FormData, name: string): string {
  const v = raw(form, name);
  if (!isId(v)) throw new InvalidInput(name);
  return v;
}

/** YYYY-MM-DD that is a real calendar day. Empty is allowed unless required. */
export function day(form: FormData, name: string, { required = false } = {}): string | null {
  const v = raw(form, name);
  if (!v && !required) return null;
  const d = new Date(`${v}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) {
    throw new InvalidInput(name);
  }
  return v;
}

export function number(form: FormData, name: string, min: number, max: number): number | null {
  const v = raw(form, name);
  if (!v) return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new InvalidInput(name);
  return n;
}

/** Only http(s) links, so a saved "javascript:" link can never run when clicked. */
export function httpUrl(form: FormData, name: string): string {
  const v = raw(form, name);
  try {
    const u = new URL(v);
    if ((u.protocol === "http:" || u.protocol === "https:") && v.length <= 2000) return u.href;
  } catch {}
  throw new InvalidInput(name);
}

/** An https link, or "" when it's left empty. */
export function httpsUrl(form: FormData, name: string): string {
  if (!raw(form, name)) return "";
  const url = httpUrl(form, name);
  if (!url.startsWith("https:")) throw new InvalidInput(name);
  return url;
}

export const checked = (form: FormData, name: string) => form.get(name) === "on";
