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
      setMessages((prev) => [...prev, { role: "user", content: question }]);
      try {
        const answer = await api.sendMessage(conversationId, question);
        setMessages((prev) => [...prev, answer]);
        return true;
      } catch {
        setMessages((prev) => prev.slice(0, -1)); // take the unsent question back out
        setError("The reply didn't arrive. Send again.");
        return false;
      } finally {
        setSending(false);
      }
    },
    [sending, conversationId],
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
