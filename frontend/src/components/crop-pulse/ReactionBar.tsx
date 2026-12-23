"use client";

import { Heart, ThumbsUp, Users } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { api, type Post, type ReactionType } from "@/lib/api";
import { REACTION_LABELS } from "./meta";

const ICONS: Record<ReactionType, typeof Heart> = { helpful: ThumbsUp, same_problem: Users, thanks: Heart };
const ORDER: ReactionType[] = ["helpful", "same_problem", "thanks"];

/** One reaction per person: choosing another switches it, choosing the same one removes it. */
export function ReactionBar({ post }: { post: Post }) {
  const { requireUser, handleAuthError } = useAuth();
  const [state, setState] = useState({ reactions: post.reactions, mine: post.my_reaction });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const choose = async (type: ReactionType) => {
    if (busy || !requireUser()) return;
    const before = state;
    const removing = state.mine === type;
    // Update straight away; put the old state back if the server says no
    const counts = { ...state.reactions };
    if (state.mine) counts[state.mine] = Math.max(0, counts[state.mine] - 1);
    if (!removing) counts[type] += 1;
    setState({ reactions: counts, mine: removing ? null : type });
    setError(null);
    setBusy(true);
    try {
      const res = removing ? await api.unreact(post.id) : await api.react(post.id, type);
      setState({ reactions: res.reactions, mine: res.my_reaction });
    } catch (e) {
      setState(before);
      if (!handleAuthError(e)) setError("Your reaction wasn't saved. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Reactions">
        {ORDER.map((type) => {
          const Icon = ICONS[type];
          const on = state.mine === type;
          return (
            <button
              key={type}
              type="button"
              aria-pressed={on}
              onClick={() => void choose(type)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px] font-semibold transition-colors duration-150 ${
                on ? "border-leaf bg-leaf text-white hover:bg-leaf-dark" : "border-line bg-surface hover:border-edge hover:bg-mist"
              }`}
            >
              <Icon className={`size-4 ${on && type === "thanks" ? "fill-current" : ""}`} aria-hidden="true" />
              {REACTION_LABELS[type]}
              <span className={`tabular-nums ${on ? "text-white/85" : "text-stone"}`}>{state.reactions[type]}</span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite">{error && <p className="field-error">{error}</p>}</div>
    </div>
  );
}
