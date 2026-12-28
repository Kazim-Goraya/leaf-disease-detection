"use client";

import { ArrowUp, LoaderCircle, RotateCcw, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useAssistant } from "@/lib/assistant";
import { SimpleMarkdown, tidyPartial } from "@/lib/markdown";

type Props = {
  id: string;
  titleId: string;
  onClose: () => void;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
};

const SUGGESTIONS = ["How do I treat early blight?", "Why are my leaves turning yellow?", "How do I stop a disease spreading?"];

/** The assistant's chat window: header, scrolling conversation, and the question box. */
export function ChatPanel({ id, titleId, onClose, inputRef }: Props) {
  const { open, messages, loading, sending, error, send, clear } = useAssistant();
  const [text, setText] = useState("");
  const inputId = useId();
  const listRef = useRef<HTMLDivElement>(null);

  const following = useRef(true); // false while the reader has scrolled up

  // Opening the chat or sending a question goes to the newest message
  useEffect(() => {
    if (open || sending) following.current = true;
  }, [open, sending]);

  // Keep the newest text in view as it is written, unless the reader has scrolled up
  useEffect(() => {
    const el = listRef.current;
    if (el && following.current) el.scrollTop = el.scrollHeight;
  }, [messages, sending, open]);

  const submit = async (content: string) => {
    const question = content.trim();
    if (!question || sending || loading) return;
    setText("");
    const ok = await send(question);
    if (!ok) setText(question); // keep what they typed so they can send it again
    inputRef.current?.focus({ preventScroll: true });
  };

  const empty = messages.length === 0 && !sending;
  const writing = sending && messages.at(-1)?.role === "assistant"; // the reply has started to appear

  return (
    <div
      id={id}
      role="dialog"
      aria-labelledby={titleId}
      aria-modal="false"
      inert={!open}
      data-open={open}
      className="assistant-window glass fixed z-[55] flex flex-col overflow-hidden rounded-[22px]"
    >
      <header className="flex items-center gap-3 border-b border-black/[0.06] px-4 py-3">
        <span className="relative size-9 shrink-0 overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-black/5" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny decorative crop of the robot's face */}
          <img src="/images/assistant/body.webp" alt="" className="absolute top-[-27px] left-[-14px] w-[64px] max-w-none" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-heading text-[17px] leading-tight">Plant assistant</h2>
          <p className="truncate text-[13px] leading-snug text-stone">Treatment and care advice</p>
        </div>
        <button
          type="button"
          onClick={() => void clear()}
          disabled={empty || sending || loading}
          className="glass-btn flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Clear chat
        </button>
        <button type="button" onClick={onClose} aria-label="Close assistant" className="glass-btn grid size-9 place-items-center rounded-full">
          <X className="size-4" aria-hidden="true" />
        </button>
      </header>

      <div
        ref={listRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4"
        role="log"
        aria-live="polite"
        aria-busy={writing} // screen readers wait for the whole reply instead of reading every few words
        aria-label="Conversation"
      >
        {loading ? (
          <p className="flex h-full items-center justify-center gap-2 text-stone">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Loading conversation…
          </p>
        ) : empty ? (
          <div className="flex h-full flex-col justify-end">
            <p className="font-semibold">Hi! I can help you treat and care for your plants.</p>
            <p className="mt-1 text-[15px] text-stone">Ask about symptoms, treatment or prevention.</p>
            <div className="mt-4 flex flex-col items-start gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => void submit(s)} className="glass-chip rounded-full px-3.5 py-2 text-left text-[14px] leading-snug">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="ml-auto w-fit max-w-[85%] rounded-[18px] rounded-br-md bg-leaf px-3.5 py-2 text-[15px] text-white">
                <p className="sr-only">You said:</p>
                <p className="whitespace-pre-wrap">{m.content}</p>
              </div>
            ) : (
              <div key={i} className="w-fit max-w-[92%] rounded-[18px] rounded-bl-md bg-white px-3.5 py-2 text-[15px] shadow-sm ring-1 ring-black/5">
                <p className="sr-only">Assistant:</p>
                {writing && i === messages.length - 1 ? (
                  <SimpleMarkdown text={tidyPartial(m.content)} fade />
                ) : (
                  <SimpleMarkdown text={m.content} />
                )}
              </div>
            ),
          )
        )}
        {sending && !writing && (
          <p className="flex items-center gap-2 text-[14px] text-stone">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Writing a reply…
          </p>
        )}
      </div>

      <form
        className="border-t border-black/[0.06] p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(text);
        }}
      >
        <div aria-live="polite">{error && <p className="mb-2 px-1 text-[14px] font-semibold text-rust">{error}</p>}</div>
        <label htmlFor={inputId} className="sr-only">Ask about this plant</label>
        <div className="flex items-end gap-2 rounded-[20px] bg-white p-1.5 pl-3.5 shadow-sm ring-1 ring-black/10 focus-within:ring-2 focus-within:ring-leaf">
          <textarea
            ref={inputRef}
            id={inputId}
            rows={1}
            value={text}
            maxLength={2000}
            disabled={loading}
            placeholder="Ask about this plant"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void submit(text);
              }
            }}
            className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-[15px] [field-sizing:content] placeholder:text-stone focus-visible:outline-none"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={loading || sending || !text.trim()}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-leaf text-white transition-colors duration-150 hover:bg-leaf-dark disabled:opacity-40"
          >
            <ArrowUp className="size-[18px]" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1.5 px-1 text-[12px] text-stone">Enter to send · Shift+Enter for a new line</p>
      </form>
    </div>
  );
}
