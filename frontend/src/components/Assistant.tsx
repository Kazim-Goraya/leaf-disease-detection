"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChatPanel } from "@/components/ChatPanel";
import { useAssistant } from "@/lib/assistant";

const GREETING_KEY = "phytoscan.greeted";

/** The robot is one illustration split into layers, so its parts can move on their own. */
function Robot() {
  return (
    <span className="bot" aria-hidden="true">
      <span className="bot-glow" />
      {/* eslint-disable @next/next/no-img-element -- stacked transparent layers of one small illustration */}
      <img src="/images/assistant/body.webp" alt="" className="bot-layer" draggable={false} />
      <img src="/images/assistant/leaves.webp" alt="" className="bot-layer bot-leaves" draggable={false} />
      <img src="/images/assistant/bulb.webp" alt="" className="bot-layer bot-bulb" draggable={false} />
      <img src="/images/assistant/hands.webp" alt="" className="bot-layer" draggable={false} />
      {/* eslint-enable @next/next/no-img-element */}
    </span>
  );
}

/** Floating plant assistant: animated robot in the bottom-right corner of the Diagnose page that opens the chat window. */
export function Assistant() {
  const { open, setOpen, loading, conversationId } = useAssistant();
  const [greet, setGreet] = useState(false);
  const windowId = useId();
  const titleId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const wasOpen = useRef(false);

  // A short hello the first time someone opens a check, then never again in that tab
  useEffect(() => {
    if (!conversationId || window.sessionStorage.getItem(GREETING_KEY)) return;
    window.sessionStorage.setItem(GREETING_KEY, "1");
    const show = setTimeout(() => setGreet(true), 1200);
    const hide = setTimeout(() => setGreet(false), 7000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [conversationId]);

  // Move focus into the window when it opens (or once its chat has loaded), and back to the robot when it closes
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      if (loading) return;
      const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 60);
      return () => clearTimeout(t);
    }
    if (wasOpen.current) buttonRef.current?.focus({ preventScroll: true });
  }, [open, loading]);

  // Escape closes the window wherever focus is
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  // Only on a Diagnose check: the chat is about that check's result
  if (!conversationId) return null;

  return (
    <>
      <ChatPanel id={windowId} titleId={titleId} onClose={() => setOpen(false)} inputRef={inputRef} />

      <div className="assistant-launcher fixed z-[55]">
        <p className="bot-greeting glass" data-show={greet && !open} aria-hidden="true">
          Hi! Need help with a plant?
        </p>
        <button
          ref={buttonRef}
          type="button"
          onClick={() => {
            setGreet(false);
            setOpen(!open);
          }}
          aria-expanded={open}
          aria-controls={windowId}
          aria-label={open ? "Close plant assistant" : "Open plant assistant"}
          className="bot-button"
        >
          <Robot />
        </button>
      </div>
    </>
  );
}
