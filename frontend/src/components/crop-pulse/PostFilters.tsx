"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PostType } from "@/lib/api";
import { POST_TYPES } from "./meta";

const TABS: { type: PostType | ""; label: string }[] = [
  { type: "", label: "All" },
  ...(Object.keys(POST_TYPES) as PostType[]).map((t) => ({ type: t, label: POST_TYPES[t].plural })),
];

export const feedHref = (type: string, q: string) => {
  const p = new URLSearchParams();
  if (type) p.set("type", type);
  if (q) p.set("q", q);
  const s = p.toString();
  return s ? `/crop-pulse?${s}` : "/crop-pulse";
};

/** Type tabs and search. Both live in the URL, so a filtered feed can be shared or refreshed. */
export function PostFilters({ type, q }: { type: string; q: string }) {
  const router = useRouter();
  const [text, setText] = useState(q);

  return (
    <div className="space-y-4">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(feedHref(type, text.trim()));
        }}
        className="relative"
      >
        <label htmlFor="post-search" className="sr-only">Search posts by title, text or crop</label>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-stone" aria-hidden="true" />
        <input
          id="post-search"
          type="search"
          value={text}
          maxLength={100}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search by title, text or crop"
          className="field-input pr-28 pl-11 [&::-webkit-search-cancel-button]:hidden"
        />
        <div className="absolute inset-y-1 right-1 flex items-center gap-1">
          {text && (
            <button type="button" aria-label="Clear search" onClick={() => (setText(""), q && router.push(feedHref(type, "")))}
              className="grid size-10 place-items-center rounded-md text-stone hover:bg-mist hover:text-canopy">
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
          <button type="submit" className="h-full rounded-[5px] bg-leaf px-4 font-semibold text-white hover:bg-leaf-dark">Search</button>
        </div>
      </form>

      <nav aria-label="Post type" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        {TABS.map((t) => {
          const on = t.type === type;
          return (
            <Link
              key={t.label}
              href={feedHref(t.type, q)}
              aria-current={on ? "page" : undefined}
              className={`shrink-0 rounded-full px-4 py-2 text-[15px] font-semibold transition-colors duration-150 ${
                on ? "bg-canopy text-white" : "text-stone hover:bg-surface hover:text-canopy"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
