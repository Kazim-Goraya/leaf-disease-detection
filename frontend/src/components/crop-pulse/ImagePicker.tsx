"use client";

import { ImagePlus, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";

export type PickedImage = { key: string; file: File; url: string; alt: string };

export const MAX_PHOTOS = 4;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

type Props = {
  images: PickedImage[];
  onChange: (images: PickedImage[]) => void;
  error: string | null;
  onError: (message: string | null) => void;
  disabled?: boolean;
};

/** Up to 4 photos with previews, a remove button and an optional description used as alt text. */
export function ImagePicker({ images, onChange, error, onError, disabled }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const latest = useRef(images);
  useEffect(() => {
    latest.current = images;
  }, [images]);

  // Release preview URLs when the form goes away
  useEffect(() => () => latest.current.forEach((i) => URL.revokeObjectURL(i.url)), []);

  const add = (files: FileList | null) => {
    if (!files?.length) return;
    onError(null);
    const next = [...images];
    for (const file of Array.from(files)) {
      if (!TYPES.includes(file.type)) {
        onError("Choose JPG, PNG or WebP photos.");
        continue;
      }
      if (file.size > MAX_BYTES) {
        onError("This photo is over 5 MB. Choose a smaller one.");
        continue;
      }
      if (next.length >= MAX_PHOTOS) {
        onError("You can add up to 4 photos.");
        break;
      }
      next.push({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file), alt: "" });
    }
    onChange(next);
    if (input.current) input.current.value = ""; // allow choosing the same file again
  };

  const remove = (key: string) => {
    const gone = images.find((i) => i.key === key);
    if (gone) URL.revokeObjectURL(gone.url);
    onChange(images.filter((i) => i.key !== key));
    onError(null);
  };

  return (
    <fieldset aria-describedby={`${id}-hint`}>
      <legend className="field-label">Photos <span className="font-normal text-stone">(optional)</span></legend>
      <p id={`${id}-hint`} className="field-hint mt-0">Up to 4 photos, JPG, PNG or WebP, 5 MB each.</p>

      {images.length > 0 && (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {images.map((img, i) => (
            <li key={img.key} className="overflow-hidden rounded-lg border border-line bg-surface">
              <div className="relative aspect-[4/3] bg-mist">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a chosen file */}
                <img src={img.url} alt={`Preview of photo ${i + 1}`} className="size-full object-cover" />
                <button
                  type="button"
                  onClick={() => remove(img.key)}
                  disabled={disabled}
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-canopy/80 text-white hover:bg-canopy"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              <div className="p-3">
                <label htmlFor={`${id}-alt-${i}`} className="small-text mb-1 block font-semibold">Describe photo {i + 1} (optional)</label>
                <input
                  id={`${id}-alt-${i}`}
                  type="text"
                  maxLength={200}
                  value={img.alt}
                  disabled={disabled}
                  placeholder="e.g. Yellow spots on tomato leaves"
                  onChange={(e) => onChange(images.map((x) => (x.key === img.key ? { ...x, alt: e.target.value } : x)))}
                  className="field-input min-h-10 py-2 text-[15px]"
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      {images.length < MAX_PHOTOS && (
        <>
          <input
            ref={input}
            id={`${id}-file`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={disabled}
            onChange={(e) => add(e.target.files)}
            className="peer sr-only"
          />
          <label
            htmlFor={`${id}-file`}
            className="mt-3 flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-edge/60 px-4 py-5 font-semibold text-leaf transition-colors duration-150 hover:border-leaf hover:bg-surface peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-leaf"
          >
            <ImagePlus className="size-5" aria-hidden="true" />
            {images.length ? `Add more photos (${MAX_PHOTOS - images.length} left)` : "Add photos"}
          </label>
        </>
      )}
      <div aria-live="polite">{error && <p className="field-error">{error}</p>}</div>
    </fieldset>
  );
}
