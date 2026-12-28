"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, type Message } from "@/lib/api";

type Assistant = {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** The Diagnose check the chat belongs to; null on every other page, where the assistant is hidden. */
  conversationId: string | null;
  messages: Message[];
  loading: boolean;
  sending: boolean;
  error: string | null;
  send: (content: string) => Promise<boolean>;
  clear: () => Promise<void>;
  /** Open the window and send a question, e.g. from the Treatment card. */
  ask: (question: string) => void;
  /** Called by the Diagnose page so the chat uses that check's result as context. */
  attach: (id: string | null) => void;
};

const TYPE_INTERVAL_MS = 40;
const WORD_FADE_MS = 450; // same as .word-in in globals.css

/**
 * Shows text at a steady, readable pace however unevenly it arrives: whole words at a time,
 * more when it falls behind. `finish` resolves once everything received is on screen and has faded in.
 */
function createTypewriter(show: (text: string) => void) {
  let received = "";
  let shown = 0;
  let onCaughtUp: (() => void) | null = null;
  const timer = setInterval(() => {
    const waiting = received.length - shown;
    if (waiting > 0) {
      const target = shown + Math.min(waiting, Math.max(3, Math.ceil(waiting / 25)));
      const wordEnd = received.slice(target).search(/\s/);
      // The last word may still be arriving: hold it back until it is complete
      const next = wordEnd >= 0 ? target + wordEnd : onCaughtUp ? received.length : shown;
      if (next > shown) {
        shown = next;
        show(received.slice(0, shown));
      }
    }
    if (shown === received.length) onCaughtUp?.();
  }, TYPE_INTERVAL_MS);
  return {
    push: (piece: string) => {
      received += piece;
    },
    finish: async () => {
      await new Promise<void>((resolve) => (onCaughtUp = resolve));
      await new Promise((resolve) => setTimeout(resolve, WORD_FADE_MS));
    },
    stop: () => clearInterval(timer),
  };
}

const AssistantContext = createContext<Assistant | null>(null);

export function useAssistant() {
  const ctx = useContext(AssistantContext);
  if (!ctx) throw new Error("useAssistant must be used inside <AssistantProvider>");
  return ctx;
}

export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<string | null>(null);
  const run = useRef(0); // goes up with every question and change of check, so an old reply can't write into a new chat

  const loading = conversationId !== null && loadedFor !== conversationId;

  // Load the chat of the current check
  useEffect(() => {
    if (!conversationId) return;
    let current = true;
    api
      .messages(conversationId)
      .then((msgs) => {
        if (current) setMessages(msgs);
      })
      .catch(() => {
        if (current) setMessages([]);
      })
      .finally(() => {
        if (current) setLoadedFor(conversationId);
      });
    return () => {
      current = false;
    };
  }, [conversationId]);

  const send = useCallback(
    async (content: string) => {
      const question = content.trim();
      if (!question || sending || !conversationId) return false;
      setError(null);
      setSending(true);
      const before = messages;
      const asked: Message[] = [...before, { role: "user", content: question }];
      setMessages(asked);
      const current = ++run.current;
      const typewriter = createTypewriter((text) => {
        if (run.current === current) setMessages([...asked, { role: "assistant", content: text }]);
      });
      try {
        // If the visitor moves to another check the reply is still read to the end, so the server saves it
        await api.streamReply(conversationId, question, typewriter.push);
        await typewriter.finish();
        return true;
      } catch {
        if (run.current !== current) return true;
        setMessages(before); // half an answer could mislead: take it and the question back out
        setError("The reply didn't arrive. Send again.");
        return false;
      } finally {
        typewriter.stop();
        if (run.current === current) setSending(false);
      }
    },
    [sending, conversationId, messages],
  );

  const clear = useCallback(async () => {
    if (!conversationId) return;
    setError(null);
    try {
      await api.clearMessages(conversationId); // deleted on the server, so the assistant forgets it too
      setMessages([]);
    } catch {
      setError("The chat couldn't be cleared. Try again.");
    }
  }, [conversationId]);

  const ask = useCallback(
    (question: string) => {
      setOpen(true);
      if (loading) pending.current = question; // sent once the chat has loaded
      else void send(question);
    },
    [loading, send],
  );

  useEffect(() => {
    if (!loading && pending.current) {
      const q = pending.current;
      pending.current = null;
      queueMicrotask(() => void send(q));
    }
  }, [loading, send]);

  const attach = useCallback((id: string | null) => {
    // Switching check (or leaving the page): never show or extend the previous chat
    run.current++;
    setSending(false);
    setConversationId(id);
    setMessages([]);
    setLoadedFor(null);
    setError(null);
    if (!id) setOpen(false);
  }, []);

  const value = useMemo<Assistant>(
    () => ({ open, setOpen, conversationId, messages, loading, sending, error, send, clear, ask, attach }),
    [open, conversationId, messages, loading, sending, error, send, clear, ask, attach],
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}
