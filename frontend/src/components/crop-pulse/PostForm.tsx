"use client";

import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { api, ApiError, createPost, type Post, type PostType } from "@/lib/api";
import { ImagePicker, type PickedImage } from "./ImagePicker";
import { POST_TYPES, TypeBadge } from "./meta";

type Field = "title" | "crop" | "body" | "date" | "time" | "location";
type Errors = Partial<Record<Field, string>>;

const BODY_LABEL: Record<PostType, string> = {
  experience: "Your experience",
  question: "Your question",
  event: "About the event",
};

const pad = (n: number) => String(n).padStart(2, "0");
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Create a post, or edit one (text, crop and event details; type and photos stay as they are). */
export function PostForm({ post }: { post?: Post }) {
  const editing = Boolean(post);
  const router = useRouter();
  const { handleAuthError } = useAuth();
  const start = post?.event_at ? new Date(post.event_at) : null;

  const [type, setType] = useState<PostType>(post?.type ?? "experience");
  const [title, setTitle] = useState(post?.title ?? "");
  const [crop, setCrop] = useState(post?.crop ?? "");
  const [body, setBody] = useState(post?.body ?? "");
  const [date, setDate] = useState(start ? localDate(start) : "");
  const [time, setTime] = useState(start ? localTime(start) : "");
  const [location, setLocation] = useState(post?.event_location ?? "");
  const [images, setImages] = useState<PickedImage[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const leaving = useRef(false);
  const uid = useId();
  const fid = (f: Field) => `${uid}-${f}`;

  const [initial] = useState({ title, crop, body, date, time, location });
  const dirty =
    images.length > 0 ||
    (["title", "crop", "body", "date", "time", "location"] as const).some(
      (k) => ({ title, crop, body, date, time, location })[k] !== initial[k],
    );

  // Warn before leaving with unsaved text: closing the tab, or following a link inside the site
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (leaving.current) return;
      e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a || leaving.current || e.defaultPrevented || a.getAttribute("target") === "_blank") return;
      if (!window.confirm("Leave this page? What you've written will be lost.")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const validate = (): Errors => {
    const e: Errors = {};
    const t = title.trim();
    const b = body.trim();
    if (t.length < 5) e.title = "Write a title of at least 5 characters.";
    else if (t.length > 120) e.title = "Keep the title to 120 characters.";
    if (crop.trim().length > 60) e.crop = "Keep the crop name to 60 characters.";
    if (b.length < 20) e.body = "Write at least 20 characters.";
    else if (b.length > 5000) e.body = "Keep it to 5,000 characters.";
    if (type === "event") {
      if (!date) e.date = "Choose the event date.";
      if (!time) e.time = "Choose the start time.";
      if (!location.trim()) e.location = "Enter where the event takes place.";
      else if (location.trim().length > 160) e.location = "Keep the location to 160 characters.";
    }
    return e;
  };

  const eventAt = () => (type === "event" && date && time ? new Date(`${date}T${time}`).toISOString() : null);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    const e = validate();
    setErrors(e);
    setFormError(null);
    const first = (["title", "crop", "body", "date", "time", "location"] as const).find((k) => e[k]);
    if (first) {
      document.getElementById(fid(first))?.focus();
      return;
    }
    setBusy(true);
    try {
      let saved: Post;
      if (post) {
        saved = await api.editPost(post.id, { title, body, crop, event_at: eventAt(), event_location: location });
      } else {
        const form = new FormData();
        form.set("type", type);
        form.set("title", title);
        form.set("body", body);
        if (crop.trim()) form.set("crop", crop);
        if (type === "event") {
          form.set("event_at", eventAt()!);
          form.set("event_location", location);
        }
        for (const img of images) {
          form.append("images", img.file);
          form.append("alt_texts", img.alt);
        }
        if (images.length) setProgress(0);
        saved = await createPost(form, setProgress);
      }
      leaving.current = true;
      router.push(`/crop-pulse/${saved.id}`);
    } catch (err) {
      // Everything they entered stays in the form
      setBusy(false);
      setProgress(null);
      if (handleAuthError(err)) return;
      const code = err instanceof ApiError ? err.status : 0;
      if (code === 413) setImageError("This photo is over 5 MB. Choose a smaller one.");
      else if (code === 400) setImageError("One of the photos couldn't be read. Remove it or choose another.");
      else if (code === 429) setFormError("You're posting quickly. Wait a few minutes and try again.");
      setFormError((prev) => prev ?? (editing ? "Your changes weren't saved. Try again." : "Your post wasn't published. Try again."));
    }
  };

  const props = (f: Field) => ({
    id: fid(f),
    "aria-invalid": errors[f] ? true : undefined,
    "aria-describedby": errors[f] ? `${fid(f)}-error` : undefined,
    disabled: busy,
  });
  const err = (f: Field) => errors[f] && <p id={`${fid(f)}-error`} className="field-error">{errors[f]}</p>;
  const counter = (n: number, max: number) => <span className="small-text text-stone tabular-nums">{n.toLocaleString()} / {max.toLocaleString()}</span>;

  return (
    <form onSubmit={submit} noValidate className="space-y-7">
      {editing ? (
        <p className="flex flex-wrap items-center gap-2 text-stone">
          <TypeBadge type={type} /> The type and photos of a post can&apos;t be changed.
        </p>
      ) : (
        <fieldset>
          <legend className="field-label">Type</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(POST_TYPES) as PostType[]).map((t) => {
              const { label, Icon } = POST_TYPES[t];
              return (
                <label key={t}
                  className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-md border border-edge/70 bg-surface px-4 font-semibold transition-colors duration-150 hover:bg-mist has-checked:border-leaf has-checked:bg-leaf/[0.06] has-checked:ring-1 has-checked:ring-leaf has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-leaf">
                  <input type="radio" name={`${uid}-type`} value={t} checked={type === t} onChange={() => setType(t)} disabled={busy} className="sr-only" />
                  <Icon className="size-5 text-leaf" aria-hidden="true" />
                  {label}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={fid("title")} className="field-label">Title</label>
          {counter(title.trim().length, 120)}
        </div>
        <input {...props("title")} type="text" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className="field-input" />
        {err("title")}
      </div>

      <div>
        <label htmlFor={fid("crop")} className="field-label">Crop <span className="font-normal text-stone">(optional)</span></label>
        <input {...props("crop")} type="text" maxLength={60} value={crop} placeholder="e.g. Tomato, wheat, maize"
          onChange={(e) => setCrop(e.target.value)} className="field-input" />
        {err("crop")}
      </div>

      {type === "event" && (
        <fieldset className="rounded-lg border border-line bg-surface p-4 md:p-5">
          <legend className="px-1 font-semibold">Event details</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={fid("date")} className="field-label">Date</label>
              <input {...props("date")} type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field-input" />
              {err("date")}
            </div>
            <div>
              <label htmlFor={fid("time")} className="field-label">Start time</label>
              <input {...props("time")} type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field-input" />
              {err("time")}
            </div>
          </div>
          <div className="mt-4">
            <label htmlFor={fid("location")} className="field-label">Location</label>
            <input {...props("location")} type="text" maxLength={160} value={location} placeholder="e.g. Village hall, Main Road"
              onChange={(e) => setLocation(e.target.value)} className="field-input" />
            {err("location")}
          </div>
        </fieldset>
      )}

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={fid("body")} className="field-label">{BODY_LABEL[type]}</label>
          {counter(body.trim().length, 5000)}
        </div>
        <textarea {...props("body")} rows={9} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)}
          placeholder={type === "question" ? "Describe what you see, when it started and what you've tried." : "What happened, what you tried and what worked."}
          className="field-input resize-y leading-relaxed" />
        {err("body")}
      </div>

      {!editing && <ImagePicker images={images} onChange={setImages} error={imageError} onError={setImageError} disabled={busy} />}

      <div className="space-y-4 border-t border-line pt-6">
        <div aria-live="polite">
          {formError && <p role="alert" className="rounded-md border border-rust/40 bg-rust/5 px-4 py-3 font-semibold text-rust">{formError}</p>}
        </div>
        {progress !== null && (
          <div>
            <div className="small-text mb-1.5 flex justify-between text-stone">
              <span>Uploading photos…</span>
              <span className="tabular-nums">{Math.round(progress * 100)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="Upload progress"
              aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
              <div className="h-full rounded-full bg-leaf transition-[width] duration-200" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy && <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />}
            {editing ? (busy ? "Saving…" : "Save changes") : busy ? "Publishing…" : "Publish post"}
          </button>
          <Link href={post ? `/crop-pulse/${post.id}` : "/crop-pulse"} className="btn-secondary">Cancel</Link>
        </div>
      </div>
    </form>
  );
}
