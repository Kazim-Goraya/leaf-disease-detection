"use client";

import { FileText, Leaf, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Avatar, UserMenu } from "@/components/auth/UserMenu";

const links = [
  { href: "/", label: "Home" },
  { href: "/diagnose", label: "Diagnose" },
  { href: "/crop-pulse", label: "CropPulse" },
  { href: "/about", label: "About" },
];

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-heading text-xl font-semibold">
      <Leaf className="text-leaf" aria-hidden="true" />
      PhytoScan
    </Link>
  );
}

const shell = "sticky top-0 z-50 border-b border-line bg-surface";
const linkBase = "py-3 underline-offset-8 transition-colors duration-150 hover:text-leaf";
const navGap = "hidden items-center gap-5 md:flex lg:gap-8";

/** Same width as the account control, so nothing shifts once the session is known. */
const AccountPlaceholder = () => <span className="block h-10 w-[58px]" aria-hidden="true" />;

export function Header() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const { status, user, signOut } = useAuth();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const signIn = path.startsWith("/sign-") ? "/sign-in" : `/sign-in?next=${encodeURIComponent(path)}`;

  // Close the mobile menu with the Escape key (links close it on click)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const items = links.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      onClick={() => setOpen(false)}
      aria-current={active(href) ? "page" : undefined}
      className={`${linkBase} ${active(href) ? "font-semibold text-leaf underline" : ""}`}
    >
      {label}
    </Link>
  ));

  const signInLink = (extra = "") => (
    <Link href={signIn} onClick={() => setOpen(false)}
      className={`${linkBase} ${active("/sign-in") ? "font-semibold text-leaf underline" : ""} ${extra}`}>
      Sign in
    </Link>
  );

  return (
    <header className={shell}>
      <div className="container-page flex h-[72px] items-center justify-between">
        <Logo />

        <nav aria-label="Main" className={navGap}>
          {items}
          {status === "loading" ? <AccountPlaceholder /> : status === "signed-in" ? <UserMenu /> : signInLink("w-[58px] text-center")}
          <Link href="/diagnose" className="btn-primary">Check a leaf</Link>
        </nav>

        <button
          type="button"
          className="-mr-3 grid size-12 place-items-center rounded-md md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="Mobile" className="border-t border-line bg-surface md:hidden">
          <div className="container-page flex flex-col py-4">
            {items}
            <div className="my-2 border-t border-line" />
            {status === "signed-in" && user ? (
              <>
                <p className="flex items-center gap-3 py-3 font-semibold">
                  <Avatar name={user.name} size="size-8" /> <span className="truncate">{user.name}</span>
                </p>
                <Link href="/crop-pulse/mine" onClick={() => setOpen(false)} className={`${linkBase} flex items-center gap-3`}>
                  <FileText className="size-4 text-stone" aria-hidden="true" /> My posts
                </Link>
                <button type="button" onClick={() => { setOpen(false); void signOut(); }}
                  className={`${linkBase} flex items-center gap-3 text-left`}>
                  <LogOut className="size-4 text-stone" aria-hidden="true" /> Sign out
                </button>
              </>
            ) : status === "signed-out" ? (
              signInLink()
            ) : (
              <span className="block h-12" aria-hidden="true" />
            )}
            <Link href="/diagnose" className="btn-primary mt-3" onClick={() => setOpen(false)}>Check a leaf</Link>
          </div>
        </nav>
      )}
    </header>
  );
}

/** Shown while the current path is not yet known (pages with a dynamic URL segment). */
export function HeaderFallback() {
  return (
    <header className={shell}>
      <div className="container-page flex h-[72px] items-center justify-between">
        <Logo />
        <nav aria-label="Main" className={navGap}>
          {links.map(({ href, label }) => (
            <Link key={href} href={href} className={linkBase}>{label}</Link>
          ))}
          <AccountPlaceholder />
          <Link href="/diagnose" className="btn-primary">Check a leaf</Link>
        </nav>
        <span className="size-12 md:hidden" aria-hidden="true" />
      </div>
    </header>
  );
}
