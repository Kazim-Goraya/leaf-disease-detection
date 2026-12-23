"use client";

import { ChevronDown, FileText, LogOut } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { initials } from "@/lib/time";

export function Avatar({ name, size = "size-9" }: { name: string; size?: string }) {
  return (
    <span aria-hidden="true" className={`${size} grid shrink-0 place-items-center rounded-full bg-leaf text-[14px] font-semibold text-white`}>
      {initials(name)}
    </span>
  );
}

/** Desktop avatar menu: the user's name, My posts, Sign out. */
export function UserMenu() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) return null;
  const item = "flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left hover:bg-mist";

  return (
    <div ref={wrap} className="relative" onBlur={(e) => !wrap.current?.contains(e.relatedTarget as Node) && setOpen(false)}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Account menu for ${user.name}`}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 hover:bg-mist"
      >
        <Avatar name={user.name} />
        <ChevronDown className={`size-4 text-stone transition-transform duration-150 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div id={menuId} className="fade-in absolute top-[calc(100%+8px)] right-0 w-64 rounded-xl border border-line bg-surface p-2 shadow-lg">
          <div className="flex items-center gap-3 px-3 py-2">
            <Avatar name={user.name} />
            <p className="min-w-0 truncate font-semibold">{user.name}</p>
          </div>
          <div className="my-1 border-t border-line" />
          <Link href="/crop-pulse/mine" className={item} onClick={() => setOpen(false)}>
            <FileText className="size-4 text-stone" aria-hidden="true" /> My posts
          </Link>
          <button type="button" className={item} onClick={() => void signOut()}>
            <LogOut className="size-4 text-stone" aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
