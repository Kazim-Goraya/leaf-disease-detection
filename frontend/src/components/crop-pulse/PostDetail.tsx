"use client";

import { ArrowLeft, Info, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Dialog } from "@/components/Dialog";
import { api, ApiError, type Post } from "@/lib/api";
import { CommentList } from "./CommentList";
import { ImageGallery } from "./ImageGallery";
import { DISCLAIMER } from "./meta";
import { EventDetails, PostByline } from "./PostItem";
import { ReactionBar } from "./ReactionBar";
import { ReportButton } from "./ReportDialog";

export function BackToFeed() {
  return (
    <Link href="/crop-pulse" className="inline-flex items-center gap-2 font-semibold text-leaf hover:underline">
      <ArrowLeft className="size-4" aria-hidden="true" /> CropPulse
    </Link>
  );
}

export function Unavailable() {
  return (
    <div className="py-10" role="alert">
      <h1 className="section-title">This post is no longer available.</h1>
      <Link href="/crop-pulse" className="btn-primary mt-6">Back to CropPulse</Link>
    </div>
  );
}

export function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, status: authStatus, handleAuthError } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reload when the session changes: an admin sees hidden posts, and everyone sees their own reaction
  useEffect(() => {
    if (authStatus === "loading") return;
    let current = true;
    api
      .post(id)
      .then((p) => current && (setPost(p), setState("ready")))
      .catch((e) => current && setState(e instanceof ApiError && (e.status === 404 || e.status === 422) ? "missing" : "error"));
    return () => {
      current = false;
    };
  }, [id, authStatus]);

  if (state === "loading") {
    return (
      <div className="min-h-[80vh]">
        <p className="flex items-center gap-2 py-16 text-stone" role="status">
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" /> Loading post…
        </p>
      </div>
    );
  }
  if (state === "missing" || !post) {
    return state === "error" ? (
      <p className="py-10 text-stone" role="alert">The post couldn&apos;t load. Check your connection and refresh the page.</p>
    ) : (
      <Unavailable />
    );
  }

  const mine = user?.id === post.author.id;
  const admin = user?.role === "admin";

  const act = async (fn: () => Promise<void>, failure: string) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      if (!handleAuthError(e)) setError(failure);
    } finally {
      setBusy(false);
    }
  };

  return (
    // Same minimum height as the loading state, so the footer doesn't jump when the post arrives
    <div className="min-h-[80vh]">
      <article aria-labelledby="post-title" className={post.hidden ? "opacity-80" : ""}>
        {post.hidden && (
          <p className="mb-5 rounded-md bg-canopy px-4 py-3 font-semibold text-white">
            Hidden. Only admins can see this post.
          </p>
        )}
        <PostByline post={post} />
        <h1 id="post-title" className="section-title mt-5">{post.title}</h1>
        <EventDetails post={post} />
        <div className="mt-5 text-lg leading-relaxed whitespace-pre-line">{post.body}</div>
        <ImageGallery images={post.images} />

        <div className="mt-7">
          <ReactionBar key={`${post.id}-${authStatus}`} post={post} />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-line py-2">
          {mine && <Link href={`/crop-pulse/${post.id}/edit`} className="action-link">Edit</Link>}
          {(mine || admin) && <button type="button" className="action-link" onClick={() => setConfirm(true)}>Delete</button>}
          {admin && (
            <button type="button" className="action-link" disabled={busy}
              onClick={() => void act(async () => setPost(await api.hidePost(post.id, !post.hidden)), "That didn't work. Try again.")}>
              {post.hidden ? "Unhide" : "Hide"}
            </button>
          )}
          {!mine && <ReportButton target={{ post_id: post.id }} label="Report this post" />}
        </div>
        <div aria-live="polite">{error && !confirm && <p className="field-error">{error}</p>}</div>

        <p className="small-text mt-4 flex items-start gap-2 text-stone">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {DISCLAIMER}
        </p>
      </article>

      <div className="mt-12">
        <CommentList key={`${post.id}-${authStatus}`} postId={post.id} initialCount={post.comment_count} />
      </div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Delete this post?">
        <p className="mt-3 text-stone">This can&apos;t be undone.</p>
        {error && <p className="field-error">{error}</p>}
        <div className="mt-6 flex gap-3">
          <button type="button" className="btn-primary bg-rust hover:bg-rust/90" disabled={busy}
            onClick={() => void act(async () => {
              await api.deletePost(post.id);
              setConfirm(false);
              router.push(mine ? "/crop-pulse/mine" : "/crop-pulse");
            }, "The post wasn't deleted. Try again.")}>
            {busy ? "Deleting…" : "Delete post"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => setConfirm(false)}>Cancel</button>
        </div>
      </Dialog>
    </div>
  );
}
