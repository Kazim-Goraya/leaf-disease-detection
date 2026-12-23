"use client";

import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { api, ApiError } from "@/lib/api";
import { safeNext } from "@/lib/next-path";

type Mode = "sign-in" | "sign-up";
type Errors = Partial<Record<"name" | "email" | "password", string>>;

const COPY = {
  "sign-up": {
    title: "Create your account",
    lead: "Share what's happening in your fields and learn from other farmers.",
    submit: "Create account",
    busy: "Creating account…",
  },
  "sign-in": { title: "Sign in", lead: null, submit: "Sign in", busy: "Signing in…" },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
  const { status, setUser } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const nextQuery = params.get("next") ? `?next=${encodeURIComponent(next)}` : "";
  const copy = COPY[mode];

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<React.ReactNode>(
    params.get("expired") ? "Your session ended. Sign in to continue." : null,
  );
  const [busy, setBusy] = useState(false);
  const done = useRef(false);
  const ids = { name: useId(), email: useId(), password: useId(), hint: useId() };
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // Already signed in: this page has nothing to offer
  useEffect(() => {
    if (status === "signed-in" && !done.current) router.replace("/crop-pulse");
  }, [status, router]);

  const validate = (): Errors => {
    const e: Errors = {};
    if (mode === "sign-up" && !name.trim()) e.name = "Enter your full name.";
    if (!email.trim()) e.email = "Enter your email.";
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) e.email = "Enter an email like name@example.com.";
    if (!password) e.password = "Enter your password.";
    else if (mode === "sign-up" && password.length < 8) e.password = "Use at least 8 characters.";
    return e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    const e = validate();
    setErrors(e);
    setFormError(null);
    const first = (["name", "email", "password"] as const).find((k) => e[k]);
    if (first) {
      ({ name: nameRef, email: emailRef, password: passwordRef })[first].current?.focus();
      return;
    }
    setBusy(true);
    try {
      const user = mode === "sign-up" ? await api.signUp(name.trim(), email.trim(), password) : await api.signIn(email.trim(), password);
      done.current = true;
      setUser(user);
      router.replace(next);
    } catch (err) {
      const code = err instanceof ApiError ? err.status : 0;
      if (code === 409) {
        setFormError(
          <>
            An account with this email already exists.{" "}
            <Link href={`/sign-in${nextQuery}`} className="text-link">Sign in instead.</Link>
          </>,
        );
      } else if (code === 401) setFormError("Email or password is incorrect.");
      else if (code === 429) setFormError("Too many attempts. Try again in a few minutes.");
      else if (code === 422 && err instanceof ApiError && err.detail?.includes("8 characters")) {
        setErrors({ password: "Use at least 8 characters." });
        passwordRef.current?.focus();
      } else if (code === 422) setFormError("Check the details and try again.");
      else setFormError("The server didn't respond. Try again.");
      setBusy(false);
    }
  };

  const field = (key: "name" | "email" | "password") => ({
    id: ids[key],
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": [errors[key] ? `${ids[key]}-error` : "", key === "password" && mode === "sign-up" ? ids.hint : ""]
      .filter(Boolean)
      .join(" ") || undefined,
  });
  const fieldError = (key: "name" | "email" | "password") =>
    errors[key] ? (
      <p id={`${ids[key]}-error`} className="field-error">{errors[key]}</p>
    ) : null;

  return (
    <div className="container-page py-14 md:py-20">
      <div className="mx-auto max-w-[440px]">
        <h1 className="section-title">{copy.title}</h1>
        {copy.lead && <p className="mt-3 text-stone">{copy.lead}</p>}

        <form noValidate onSubmit={submit} className="mt-8 space-y-5">
          <div aria-live="polite">
            {formError && (
              <p role="alert" className="rounded-md border border-rust/40 bg-rust/5 px-4 py-3 font-semibold text-rust">
                {formError}
              </p>
            )}
          </div>

          {mode === "sign-up" && (
            <div>
              <label htmlFor={ids.name} className="field-label">Full name</label>
              <input {...field("name")} ref={nameRef} type="text" autoComplete="name" maxLength={80} value={name}
                onChange={(e) => setName(e.target.value)} className="field-input" />
              {fieldError("name")}
            </div>
          )}

          <div>
            <label htmlFor={ids.email} className="field-label">Email</label>
            <input {...field("email")} ref={emailRef} type="email" autoComplete="email" inputMode="email" maxLength={254} value={email}
              onChange={(e) => setEmail(e.target.value)} className="field-input" />
            {fieldError("email")}
          </div>

          <div>
            <label htmlFor={ids.password} className="field-label">
              Password{mode === "sign-up" && <span className="font-normal text-stone"> (at least 8 characters)</span>}
            </label>
            <div className="relative">
              <input {...field("password")} ref={passwordRef} type={show ? "text" : "password"}
                autoComplete={mode === "sign-up" ? "new-password" : "current-password"} maxLength={256} value={password}
                onChange={(e) => setPassword(e.target.value)} className="field-input pr-14" />
              <button type="button" onClick={() => setShow(!show)} aria-pressed={show}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-md text-stone hover:text-canopy">
                {show ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
              </button>
            </div>
            {mode === "sign-up" && <p id={ids.hint} className="sr-only">Use at least 8 characters.</p>}
            {fieldError("password")}
          </div>

          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy && <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />}
            {busy ? copy.busy : copy.submit}
          </button>
        </form>

        <p className="mt-6 text-center text-stone">
          {mode === "sign-up" ? (
            <>Already have an account? <Link href={`/sign-in${nextQuery}`} className="text-link">Sign in</Link></>
          ) : (
            <>New here? <Link href={`/sign-up${nextQuery}`} className="text-link">Create an account</Link></>
          )}
        </p>
      </div>
    </div>
  );
}
