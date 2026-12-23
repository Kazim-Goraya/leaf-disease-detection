"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import leaf1 from "../../public/images/hero-leaf.jpg";
import leaf2 from "../../public/images/hero-leaf-2.jpg";
import leaf3 from "../../public/images/hero-leaf-3.jpg";
import leaf4 from "../../public/images/hero-leaf-4.jpg";

const SLIDES = [leaf1, leaf2, leaf3, leaf4];
const INTERVAL_MS = 4000;

/** True when the visitor asked their system for less motion. */
function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

export function Hero() {
  const [index, setIndex] = useState(0);
  const reduceMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const frame = useRef(0);
  const playing = !reduceMotion;

  // Advance every 4 seconds; choosing a photo restarts the timer
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [playing, index]);

  // Pointer effects: a vein pattern that glows around the mouse, and a slight depth shift of the photo.
  // Written straight to CSS variables so moving the mouse never re-renders React.
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || reduceMotion) return;
    const el = sectionRef.current;
    if (!el) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const x = clientX - r.left;
      const y = clientY - r.top;
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);
      el.style.setProperty("--px", (x / r.width - 0.5).toFixed(3));
      el.style.setProperty("--py", (y / r.height - 0.5).toFixed(3));
      el.dataset.pointer = "on";
    });
  };
  const onPointerLeave = () => {
    cancelAnimationFrame(frame.current);
    const el = sectionRef.current;
    if (!el) return;
    el.dataset.pointer = "off";
    el.style.setProperty("--px", "0");
    el.style.setProperty("--py", "0");
  };

  return (
    <section
      ref={sectionRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      data-pointer="off"
      className="hero on-dark relative isolate flex min-h-[600px] items-center overflow-hidden bg-canopy text-white"
    >
      <div className="hero-photos absolute -inset-4 -z-30" aria-hidden="true">
        {SLIDES.map((src, i) => (
          <Image
            key={src.src}
            src={src}
            alt=""
            fill
            priority={i === 0}
            sizes="100vw"
            placeholder="blur"
            className={`object-cover transition-[opacity,scale] ease-out ${
              i === index ? "scale-105 opacity-100 duration-[1200ms,6000ms]" : "scale-100 opacity-0 duration-[1200ms,1200ms]"
            }`}
          />
        ))}
      </div>
      <div className="absolute inset-0 -z-20 bg-linear-to-r from-canopy/95 via-canopy/80 to-canopy/40" />
      <div className="hero-glow absolute inset-0 -z-10" aria-hidden="true" />
      <div className="hero-veins absolute inset-0 -z-10" aria-hidden="true" />

      <div className="container-page py-20">
        <h1 className="page-title max-w-[13ch]">Find out what&apos;s wrong with your plant</h1>
        <p className="mt-6 max-w-[48ch] text-lg md:text-xl">
          Upload a photo of one leaf. PhytoScan suggests the most likely disease and shows how confident it is.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link href="/diagnose" className="btn-primary">Check a leaf</Link>
          <Link href="/about" className="py-3 font-semibold underline underline-offset-4 hover:text-sage">
            How the model works
          </Link>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0">
        <div className="container-page flex items-center justify-center gap-1 pb-5" role="group" aria-label="Background photos">
          {SLIDES.map((src, i) => (
            <button
              key={src.src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1} of ${SLIDES.length}`}
              aria-current={i === index ? "true" : undefined}
              className="group grid size-8 place-items-center rounded-full"
            >
              <span
                className={`block h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                  i === index ? "w-6 bg-white" : "w-1.5 bg-white/55 group-hover:bg-white/80"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
