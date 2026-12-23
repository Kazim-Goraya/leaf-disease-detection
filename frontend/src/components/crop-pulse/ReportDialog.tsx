"use client";

import { useId, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Dialog } from "@/components/Dialog";
import { api, ApiError, type ReportReason } from "@/lib/api";

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "spam", label: "Spam" },
  { value: "harmful_advice", label: "Harmful advice" },
  { value: "abuse", label: "Abuse" },
  { value: "other", label: "Other" },
];

type Props = { target: { post_id: number } | { comment_id: number }; label: string };

/** "Report" button and its dialog, for one post or comment. */
export function ReportButton({ target, label }: Props) {
  const { requireUser, handleAuthError } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const name = useId();
  const what = "post_id" in target ? "post" : "comment";

  const close = () => {
    setOpen(false);
    if (state === "sent") setState("idle");
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason) {
      setError("Choose a reason.");
      return;
    }
    setState("sending");
    setError(null);
    try {
      await api.report(target, reason);
      setState("sent");
    } catch (err) {
      setState("idle");
      if (handleAuthError(err)) return;
      if (err instanceof ApiError && err.status === 409) setState("sent");
      else if (err instanceof ApiError && err.status === 429) setError("Too many reports. Try again later.");
      else setError("The report wasn't sent. Try again.");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => requireUser() && (setOpen(true), setReason(null), setError(null))}
        aria-label={label}
        className="action-link"
      >
        Report
      </button>
      <Dialog open={open} onClose={close} title={`Report this ${what}`}>
        {state === "sent" ? (
          <div>
            <p className="mt-3 text-stone">Thanks. A moderator will review it.</p>
            <button type="button" className="btn-primary mt-6" onClick={close}>Done</button>
          </div>
        ) : (
          <form onSubmit={send} noValidate>
            <fieldset className="mt-3">
              <legend className="text-stone">Why are you reporting it?</legend>
              <div className="mt-3 space-y-1">
                {REASONS.map((r) => (
                  <label key={r.value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-mist">
                    <input type="radio" name={name} value={r.value} checked={reason === r.value}
                      onChange={() => setReason(r.value)} className="size-4 accent-leaf" />
                    {r.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div aria-live="polite">{error && <p className="field-error">{error}</p>}</div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="submit" className="btn-primary" disabled={state === "sending"}>
                {state === "sending" ? "Sending…" : "Send report"}
              </button>
              <button type="button" className="btn-secondary" onClick={close}>Cancel</button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
