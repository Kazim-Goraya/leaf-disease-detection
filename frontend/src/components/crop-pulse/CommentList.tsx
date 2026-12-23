"use client";

import { LoaderCircle } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Avatar } from "@/components/auth/UserMenu";
import { Dialog } from "@/components/Dialog";
import { api, type Comment } from "@/lib/api";
import { fullDate, timeAgo } from "@/lib/time";
import { CommentForm } from "./CommentForm";
import { HiddenBadge } from "./meta";
import { ReportButton } from "./ReportDialog";

/** Flat comment list, oldest first, 20 at a time, with the comment box below. */
export function CommentList({ postId, initialCount }: { postId: number; initialCount: number }) {
  const [items, setItems] = useState<Comment[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "more" | "error">("loading");
  const [count, setCount] = useState(initialCount);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    api
      .comments(postId)
      .then((page) => {
        if (!current) return;
        setItems(page.items);
        setCursor(page.next_cursor);
        setState("ready");
      })
      .catch(() => current && setState("error"));
    return () => {
      current = false;
    };
  }, [postId, attempt]);

  const loadMore = async () => {
    setState("more");
    try {
      const page = await api.comments(postId, cursor);
      setItems((prev) => [...prev, ...page.items]);
      setCursor(page.next_cursor);
    } finally {
      setState("ready");
    }
  };

  const replace = (c: Comment) => setItems((prev) => prev.map((x) => (x.id === c.id ? c : x)));
  const remove = (id: number) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
    setCount((n) => Math.max(0, n - 1));
  };

  return (
    <section id="comments" aria-labelledby="comments-title" className="scroll-mt-24">
      <h2 id="comments-title" className="subheading">
        Comments <span className="text-stone">({count})</span>
      </h2>

      {state === "loading" ? (
        <p className="mt-4 flex items-center gap-2 text-stone" role="status">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Loading comments…
        </p>
      ) : state === "error" ? (
        <p className="mt-4 text-stone" role="alert">
          The comments couldn&apos;t load.{" "}
          <button type="button" className="text-link" onClick={() => (setState("loading"), setAttempt((n) => n + 1))}>Try again</button>
        </p>
      ) : items.length === 0 ? (
        <p className="mt-4 text-stone">No comments yet.</p>
      ) : (
        <ol className="mt-2 divide-y divide-line">
          {items.map((c) => (
            <CommentRow key={c.id} comment={c} onChange={replace} onDelete={remove} />
          ))}
        </ol>
      )}

      {cursor && state !== "loading" && (
        <button type="button" className="btn-secondary mt-4" onClick={() => void loadMore()} disabled={state === "more"}>
          {state === "more" ? "Loading…" : "Load more comments"}
        </button>
      )}

      <div className="mt-8">
        <CommentForm
          postId={postId}
          onAdded={(c) => {
            // Shown at the end once every earlier comment is loaded; otherwise it appears when they are
            if (!cursor) setItems((prev) => [...prev, c]);
            setCount((n) => n + 1);
          }}
        />
      </div>
    </section>
  );
}

function CommentRow({ comment, onChange, onDelete }: { comment: Comment; onChange: (c: Comment) => void; onDelete: (id: number) => void }) {
  const { user, handleAuthError } = useAuth();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(comment.body);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const editId = useId();
  const mine = user?.id === comment.author.id;
  const admin = user?.role === "admin";

  const run = async (action: () => Promise<void>, failure: string) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      if (!handleAuthError(e)) setError(failure);
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(async () => {
      const body = text.trim();
      if (!body) throw new Error("empty");
      onChange(await api.editComment(comment.id, body));
      setEditing(false);
    }, "The comment needs 1 to 1,000 characters. Try again.");

  return (
    <li className={`py-5 ${comment.hidden ? "opacity-70" : ""}`}>
      <div className="flex items-center gap-2.5">
        <Avatar name={comment.author.name} size="size-8" />
        <p className="min-w-0">
          <span className="font-semibold">{comment.author.name}</span>
          <span className="small-text text-stone">
            {" · "}
            <time dateTime={comment.created_at} title={fullDate(comment.created_at)}>{timeAgo(comment.created_at)}</time>
            {comment.updated_at && " · Edited"}
          </span>
        </p>
        {comment.hidden && <span className="ml-auto"><HiddenBadge /></span>}
      </div>

      {editing ? (
        <div className="mt-3 pl-[42px]">
          <label htmlFor={editId} className="sr-only">Edit your comment</label>
          <textarea id={editId} rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} className="field-input resize-y" />
          <div className="mt-2 flex gap-3">
            <button type="button" className="btn-primary min-h-10 px-4" disabled={busy} onClick={() => void save()}>
              {busy ? "Saving…" : "Save"}
            </button>
            <button type="button" className="btn-secondary min-h-10 px-4" onClick={() => (setEditing(false), setText(comment.body), setError(null))}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-2 whitespace-pre-line pl-[42px]">{comment.body}</p>
      )}

      {!editing && (
        <div className="mt-1 flex flex-wrap gap-x-4 pl-[42px]">
          {mine && <button type="button" className="action-link" onClick={() => setEditing(true)}>Edit</button>}
          {(mine || admin) && <button type="button" className="action-link" onClick={() => setConfirm(true)}>Delete</button>}
          {admin && (
            <button type="button" className="action-link" disabled={busy}
              onClick={() => void run(async () => onChange(await api.hideComment(comment.id, !comment.hidden)), "That didn't work. Try again.")}>
              {comment.hidden ? "Unhide" : "Hide"}
            </button>
          )}
          {!mine && <ReportButton target={{ comment_id: comment.id }} label={`Report comment by ${comment.author.name}`} />}
        </div>
      )}
      <div aria-live="polite">{error && <p className="field-error pl-[42px]">{error}</p>}</div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Delete this comment?">
        <p className="mt-3 text-stone">This can&apos;t be undone.</p>
        {error && <p className="field-error">{error}</p>}
        <div className="mt-6 flex gap-3">
          <button type="button" className="btn-primary bg-rust hover:bg-rust/90" disabled={busy}
            onClick={() => void run(async () => {
              await api.deleteComment(comment.id);
              setConfirm(false);
              onDelete(comment.id);
            }, "The comment wasn't deleted. Try again.")}>
            {busy ? "Deleting…" : "Delete"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => setConfirm(false)}>Cancel</button>
        </div>
      </Dialog>
    </li>
  );
}
