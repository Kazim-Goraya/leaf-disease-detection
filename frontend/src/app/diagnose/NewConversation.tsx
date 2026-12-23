"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { api } from "@/lib/api";

/** Creates a conversation (or reopens a signed-in user's own), then moves to its page. */
export function NewConversation() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  const { status } = useAuth();

  const start = useCallback(async () => {
    setFailed(false);
    try {
      const { id } = await api.createConversation();
      router.replace(`/diagnose/${id}`);
    } catch {
      setFailed(true);
    }
  }, [router]);

  useEffect(() => {
    // Wait until the session is known: signed-in users continue their own saved check
    if (started.current || status === "loading") return; // (React runs effects twice in development)
    started.current = true;
    start();
  }, [start, status]);

  return (
    <div className="container-page flex min-h-[50vh] items-center justify-center py-16">
      {failed ? (
        <div className="panel measure p-6 md:p-8" role="alert">
          <h1 className="section-title">The check couldn&apos;t start.</h1>
          <p className="mt-4 text-stone">The server didn&apos;t respond. Check that it is running, then try again.</p>
          <button type="button" className="btn-primary mt-6" onClick={start}>Try again</button>
        </div>
      ) : (
        <p className="flex items-center text-stone" role="status">
          <LoaderCircle className="mr-3 size-6 animate-spin text-leaf" aria-hidden="true" />
          Starting a new check…
        </p>
      )}
    </div>
  );
}
