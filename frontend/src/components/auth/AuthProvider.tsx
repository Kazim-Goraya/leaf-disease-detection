"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { api, ApiError, type User } from "@/lib/api";
import { signInHref } from "@/lib/next-path";

type Status = "loading" | "signed-in" | "signed-out";

type Auth = {
  status: Status;
  user: User | null;
  setUser: (user: User | null) => void;
  signOut: () => Promise<void>;
  /** For a restricted action: true when signed in, otherwise sends the visitor to sign in and back. */
  requireUser: () => boolean;
  /** Call with any API error: a 401 means the session ended, so the visitor signs in again. */
  handleAuthError: (error: unknown) => boolean;
};

const AuthContext = createContext<Auth | null>(null);

const noSubscribe = () => () => {};

export function useAuth() {
  const ctx = useContext(AuthContext);
  // False while this component hydrates, true afterwards. Parts of the page inside a Suspense
  // boundary hydrate later, possibly after the session is already known: they must first render
  // exactly what the server sent ("loading"), then update.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return hydrated ? ctx : { ...ctx, status: "loading" as const, user: null };
}

/** The page the visitor is on (read at click time, so the provider never waits for the URL). */
const here = () => `${window.location.pathname}${window.location.search}`;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const router = useRouter();

  useEffect(() => {
    // No session hint cookie means nobody is signed in: skip the request (it would only answer 401)
    if (!document.cookie.split("; ").some((c) => c.startsWith("phytoscan_signed_in="))) {
      queueMicrotask(() => setStatus("signed-out"));
      return;
    }
    let current = true;
    api
      .me()
      .then((u) => current && (setUserState(u), setStatus("signed-in")))
      .catch(() => current && (setUserState(null), setStatus("signed-out")));
    return () => {
      current = false;
    };
  }, []);

  const setUser = useCallback((u: User | null) => {
    setUserState(u);
    setStatus(u ? "signed-in" : "signed-out");
  }, []);


  const signOut = useCallback(async () => {
    await api.signOut().catch(() => {}); // the cookie is gone either way once the session is invalid
    setUser(null);
    router.push("/");
    router.refresh();
  }, [router, setUser]);

  const requireUser = useCallback(() => {
    if (status === "signed-in") return true;
    router.push(signInHref(here()));
    return false;
  }, [status, router]);

  const handleAuthError = useCallback(
    (error: unknown) => {
      if (!(error instanceof ApiError) || error.status !== 401) return false;
      const wasSignedIn = status === "signed-in";
      setUser(null);
      router.push(signInHref(here(), wasSignedIn));
      return true;
    },
    [status, router, setUser],
  );

  const value = useMemo(
    () => ({ status, user, setUser, signOut, requireUser, handleAuthError }),
    [status, user, setUser, signOut, requireUser, handleAuthError],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** For pages only signed-in visitors can use: sends anyone else to sign in, then back here. */
export function useSignedInPage() {
  const { status, user } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (status === "signed-out") router.replace(signInHref(here()));
  }, [status, router]);
  return { status, user };
}
