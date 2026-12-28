"use client";

import { useEffect } from "react";

/**
 * Animates every `[data-reveal]` element on the page as it scrolls into view.
 * Elements wait "below" or "above" the screen, so they rise when scrolling down and drop in when
 * scrolling up. Nothing is hidden until this runs, so the page is complete without JavaScript.
 * The movement itself is in globals.css.
 */
export function ScrollReveal() {
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>("[data-reveal]");
    let lastY = window.scrollY;
    let scrollingDown = true;
    const onScroll = () => {
      if (window.scrollY !== lastY) scrollingDown = window.scrollY > lastY;
      lastY = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting, boundingClientRect: box } of entries) {
          const el = target as HTMLElement;
          if (isIntersecting) {
            // After a jump (Home, End, a link) the element may be waiting on the wrong side: move it first
            const side = scrollingDown ? "below" : "above";
            if (el.dataset.reveal && el.dataset.reveal !== "shown" && el.dataset.reveal !== side) {
              el.dataset.reveal = side;
              void el.offsetWidth;
            }
            el.dataset.reveal = "shown";
          } else if (box.bottom <= 0) el.dataset.reveal = "above";
          // Still partly on screen when the page loads: leave it visible instead of blinking it out
          else if (box.top >= window.innerHeight || el.dataset.reveal === "shown") el.dataset.reveal = "below";
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    elements.forEach((el) => observer.observe(el));
    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
      elements.forEach((el) => (el.dataset.reveal = ""));
    };
  }, []);

  return null;
}
