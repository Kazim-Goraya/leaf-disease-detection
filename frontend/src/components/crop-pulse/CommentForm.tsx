"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { api, ApiError, type Comment } from "@/lib/api";
import { signInHref } from "@/lib/next-path";

const MAX = 1000;

/** The comment box for signed-in visitors; a sign-in prompt for everyone else. */
export function CommentForm({ postId, onAdded }: { postId: number; onAdded: (c: Comment) => void }) {
  const { status, handleAuthError } = useAuth();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  if (status === "loading") return <div className="h-32" aria-hidden="true" />;
  if (status === "signed-out") {
    return (
      <p className="rounded-lg border border-line bg-mist px-4 py-4">
        <Link href={signInHref(`/crop-pulse/${postId}#comments`)} className="text-link">Sign in</Link> to join the conversation.
      </p>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) {
      setError("Write a comment first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onAdded(await api.addComment(postId, body));
      setText("");
    } catch (err) {
      if (handleAuthError(err)) return;
      setError(err instanceof ApiError && err.status === 429 ? "You're commenting quickly. Wait a minute and try again." : "Your comment wasn't posted. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="field-label">Add a comment</label>
      <textarea
        id={id}
        rows={3}
        value={text}
        maxLength={MAX}
        onChange={(e) => setText(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-count`}
        className="field-input resize-y"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <p id={`${id}-count`} className="small-text text-stone">{text.length} / {MAX}</p>
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Posting…" : "Post comment"}</button>
      </div>
      <div aria-live="polite">{error && <p className="field-error">{error}</p>}</div>
    </form>
  );
}
