/**
 * Where to go after signing in. Only a path on this site is accepted: it must start with a
 * single "/", and "//" or "/\" (which browsers treat as another site) are refused.
 */
export function safeNext(value: string | null | undefined, fallback = "/crop-pulse"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback; // no control characters (e.g. "/\t/evil.example")
  return value;
}

export function signInHref(next: string, expired = false) {
  return `/sign-in?next=${encodeURIComponent(safeNext(next, "/"))}${expired ? "&expired=1" : ""}`;
}
