"use client";

import { useEffect, useState } from "react";
import type { Page, Post } from "@/lib/api";
import { PostItem } from "./PostItem";

type Props = {
  /** Changes whenever the list should start over (a new filter or search). */
  queryKey: string;
  load: (cursor: string | null) => Promise<Page<Post>>;
  empty: React.ReactNode;
};

/** Ten posts at a time, newest first, separated by lines, with a Load more button. */
export function PostList({ queryKey, load, empty }: Props) {
  const [result, setResult] = useState<{ key: string; items: Post[]; cursor: string | null } | null>(null);
  const [state, setState] = useState<"idle" | "more" | "error">("idle");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    load(null)
      .then((page) => {
        if (!current) return;
        setResult({ key: queryKey, items: page.items, cursor: page.next_cursor });
        setState("idle");
      })
      .catch(() => current && setState("error"));
    return () => {
      current = false;
    };
    // `load` is rebuilt on every render; `queryKey` says when it really changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey, attempt]);

  const loadMore = async () => {
    if (!result) return;
    setState("more");
    try {
      const page = await load(result.cursor);
      setResult({ ...result, items: [...result.items, ...page.items], cursor: page.next_cursor });
      setState("idle");
    } catch {
      setState("error");
    }
  };

  const fresh = result?.key === queryKey;
  let content: React.ReactNode;
  if (state === "error" && !fresh) {
    content = (
      <p className="py-10 text-stone" role="alert">
        Posts couldn&apos;t load.{" "}
        <button type="button" className="text-link" onClick={() => (setState("idle"), setAttempt((n) => n + 1))}>Try again</button>
      </p>
    );
  } else if (!fresh) {
    content = <PostSkeleton />;
  } else if (result.items.length === 0) {
    content = <div className="py-10">{empty}</div>;
  } else {
    content = (
      <>
        <div className="divide-y divide-line border-t border-line">
          {result.items.map((p) => (
            <PostItem key={p.id} post={p} />
          ))}
        </div>
        <div className="border-t border-line pt-8" aria-live="polite">
          {result.cursor ? (
            <button type="button" className="btn-secondary w-full sm:w-auto" onClick={() => void loadMore()} disabled={state === "more"}>
              {state === "more" ? "Loading…" : "Load more"}
            </button>
          ) : (
            result.items.length > 10 && <p className="small-text text-stone">You&apos;ve reached the end.</p>
          )}
          {state === "error" && <p className="field-error">More posts couldn&apos;t load. Try again.</p>}
        </div>
      </>
    );
  }

  // A fixed minimum height keeps the footer still while posts load in
  return <div className="min-h-[70vh]">{content}</div>;
}

export function PostSkeleton() {
  return (
    <div className="divide-y divide-line border-t border-line" role="status" aria-label="Loading posts">
      {[0, 1, 2].map((i) => (
        <div key={i} className="animate-pulse py-7">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-full bg-line" />
            <div className="h-4 w-36 rounded bg-line" />
          </div>
          <div className="mt-5 h-6 w-3/4 rounded bg-line" />
          <div className="mt-4 h-4 w-full rounded bg-line/70" />
          <div className="mt-2 h-4 w-5/6 rounded bg-line/70" />
        </div>
      ))}
    </div>
  );
}
