"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { OwnerSwitcher } from "@/components/OwnerSwitcher";
import { SignOutButton } from "@/components/SignOutButton";
import { findOwnerByEmail } from "@/lib/owners";
import type { OwnerProfile } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: <IconGrid /> },
  { href: "/bookings", label: "Bookings", icon: <IconCalendar /> },
  { href: "/financials", label: "Financials", icon: <IconChart /> },
  { href: "/book-stay", label: "Book a Stay", icon: <IconKey /> },
  { href: "/messages", label: "Messages", icon: <IconChat /> },
  { href: "/profile", label: "Profile", icon: <IconUser /> },
];

export function AppShell({
  profile,
  children,
}: {
  profile: OwnerProfile;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Preserve the admin's selected owner across navigation.
  const ownerParam = searchParams.get("owner");

  // Header label for the current view.
  const scopeLabel = profile.is_admin
    ? ownerParam
      ? findOwnerByEmail(ownerParam)?.name ?? "All properties"
      : "All properties"
    : profile.name;
  const withScope = (href: string) =>
    ownerParam ? `${href}?owner=${encodeURIComponent(ownerParam)}` : href;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/5 bg-charcoal text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="-ml-1 rounded-lg p-2 text-white/70 hover:bg-white/10 md:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              <IconMenu />
            </button>
            <Link href={withScope("/")}>
              <Logo />
            </Link>
            <span className="hidden border-l border-white/15 pl-3 text-sm text-white/60 lg:inline">
              {scopeLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            {profile.is_admin ? <OwnerSwitcher /> : null}
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">{profile.name}</p>
              <p className="text-xs text-white/50">
                {profile.is_admin ? "Administrator" : "Owner"}
              </p>
            </div>
            <SignOutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6">
        {/* Sidebar (desktop) */}
        <aside className="hidden w-56 shrink-0 md:block">
          <nav className="sticky top-24 space-y-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={withScope(item.href)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive(item.href)
                    ? "bg-cream text-brass-dark"
                    : "text-charcoal/70 hover:bg-charcoal/5 hover:text-charcoal"
                }`}
              >
                <span className={isActive(item.href) ? "text-brass" : "text-charcoal/40"}>
                  {item.icon}
                </span>
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Mobile nav drawer */}
        {mobileOpen ? (
          <nav className="fixed inset-x-0 top-16 z-20 border-b border-charcoal/10 bg-white p-3 shadow-card md:hidden">
            <div className="grid grid-cols-2 gap-2">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={withScope(item.href)}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${
                    isActive(item.href)
                      ? "bg-cream text-brass-dark"
                      : "text-charcoal/70 hover:bg-charcoal/5"
                  }`}
                >
                  <span className="text-brass">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        ) : null}

        {/* Main content */}
        <main className="min-w-0 flex-1 animate-fade-in">{children}</main>
      </div>
    </div>
  );
}

/* --- Inline icons (no icon library dependency) --- */
function svgProps() {
  return {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
}
function IconGrid() {
  return (
    <svg {...svgProps()}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}
function IconCalendar() {
  return (
    <svg {...svgProps()}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
function IconChart() {
  return (
    <svg {...svgProps()}>
      <path d="M3 3v18h18" />
      <path d="M18 9l-5 5-3-3-4 4" />
    </svg>
  );
}
function IconKey() {
  return (
    <svg {...svgProps()}>
      <circle cx="7.5" cy="15.5" r="4.5" />
      <path d="M10.5 12.5L20 3M16 7l3 3" />
    </svg>
  );
}
function IconChat() {
  return (
    <svg {...svgProps()}>
      <path d="M21 11.5a8.38 8.38 0 0 1-9 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.2A8.5 8.5 0 1 1 21 11.5z" />
    </svg>
  );
}
function IconUser() {
  return (
    <svg {...svgProps()}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}
function IconMenu() {
  return (
    <svg {...svgProps()}>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  );
}
