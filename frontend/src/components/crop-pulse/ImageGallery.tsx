"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { imageUrl, type PostImage } from "@/lib/api";

/** One photo at full column width; two to four in a two-column grid. Selecting one opens a larger view. */
export function ImageGallery({ images }: { images: PostImage[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  if (images.length === 0) return null;
  const n = images.length;

  return (
    <>
      <div className={`mt-4 grid gap-1.5 overflow-hidden rounded-xl ${n > 1 ? "grid-cols-2" : ""}`}>
        {images.map((img, i) => {
          const wide = n === 1 || (n === 3 && i === 0);
          const ratio = n === 1 && img.width && img.height ? Math.max(img.width / img.height, 4 / 5) : wide ? 2 : 1;
          return (
            <button
              key={img.url}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Open photo ${i + 1} of ${n}: ${img.alt}`}
              className={`group relative block overflow-hidden bg-mist ${n === 3 && i === 0 ? "col-span-2" : ""}`}
              style={{ aspectRatio: ratio }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- served by the API with known size */}
              <img
                src={imageUrl(img.url)}
                alt={img.alt}
                width={img.width ?? undefined}
                height={img.height ?? undefined}
                loading="lazy"
                decoding="async"
                className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </button>
          );
        })}
      </div>
      {index !== null && (
        <Lightbox
          images={images}
          start={index}
          onClose={(last) => {
            setIndex(null);
            buttons.current[last]?.focus(); // back to the photo they were looking at
          }}
        />
      )}
    </>
  );
}

function Lightbox({ images, start, onClose: close }: { images: PostImage[]; start: number; onClose: (last: number) => void }) {
  const [i, setI] = useState(start);
  const ref = useRef<HTMLDialogElement>(null);
  const n = images.length;
  const go = (step: number) => setI((v) => (v + step + n) % n);
  const onClose = () => close(i);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const img = images[i];
  return (
    <dialog
      ref={ref}
      aria-label={`Photo ${i + 1} of ${n}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose(); // Escape
      }}
      onClose={onClose}
      onKeyDown={(e) => {
        if (n > 1 && e.key === "ArrowRight") go(1);
        if (n > 1 && e.key === "ArrowLeft") go(-1);
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-canopy/95 p-0 text-white backdrop:bg-black/60"
    >
      <div className="flex h-full flex-col" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="flex items-center justify-between px-4 py-3">
          <p className="text-sage" aria-live="polite">{n > 1 ? `${i + 1} / ${n}` : ""}</p>
          <button type="button" onClick={onClose} aria-label="Close photo" className="on-dark grid size-11 place-items-center rounded-full hover:bg-white/10">
            <X aria-hidden="true" />
          </button>
        </div>
        <figure className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-4 pb-6 sm:px-16" onClick={(e) => e.target === e.currentTarget && onClose()}>
          {/* eslint-disable-next-line @next/next/no-img-element -- full-size view of an uploaded photo */}
          <img src={imageUrl(img.url)} alt={img.alt} className="min-h-0 max-w-full flex-1 rounded-md object-contain" />
          <figcaption className="max-w-[65ch] text-center text-sage">{img.alt}</figcaption>
        </figure>
        {n > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo"
              className="on-dark absolute top-1/2 left-2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-black/30 hover:bg-black/50 sm:left-4">
              <ChevronLeft aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo"
              className="on-dark absolute top-1/2 right-2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-black/30 hover:bg-black/50 sm:right-4">
              <ChevronRight aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
