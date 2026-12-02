"use client";

import { LogOut, Menu, Moon, Search, Settings, Sun, User } from "lucide-react";
import {
  LayoutGroup,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useLogout, useMe } from "@/features/auth/use-auth";
import { SearchPalette } from "@/features/search/search-palette";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

const PUBLIC_LINKS = [
  { href: "/", label: "Discover" },
  { href: "/browse", label: "Browse" },
  { href: "/ask", label: "Ask" },
];
const MEMBER_LINKS = [
  { href: "/feed", label: "Feed" },
  { href: "/watchlist", label: "Watchlist" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function SiteNav() {
  const pathname = usePathname();
  // The tab that was just clicked counts as active straight away; the URL (and so
  // pathname) only changes once the page has loaded. Dropped as soon as it catches up.
  const [clicked, setClicked] = useState<{ href: string; from: string } | null>(null);
  const shownPath = clicked && clicked.from === pathname ? clicked.href : pathname;
  const { data: me } = useMe();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  // The path the nav was hidden on: a new page always starts with the nav shown.
  const [hiddenOn, setHiddenOn] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const links = me ? [...PUBLIC_LINKS, ...MEMBER_LINKS] : PUBLIC_LINKS;

  /*
   * Headroom behaviour: get out of the way while reading down the page, come
   * back the moment the user scrolls up (the usual sign they want to go
   * somewhere), and always show near the top.
   */
  useMotionValueEvent(scrollY, "change", (y) => {
    const delta = y - (scrollY.getPrevious() ?? y);
    setScrolled(y > 24);
    if (y < 120) setHiddenOn(null);
    else if (delta > 6) setHiddenOn(pathname);
    else if (delta < -6) setHiddenOn(null);
  });

  // Never hide while the nav is being used (keyboard focus or search open).
  const visible = hiddenOn !== pathname || searchOpen || focusWithin;

  return (
    <motion.header
      style={{ viewTransitionName: "site-nav" }}
      initial={false}
      animate={{ y: visible ? 0 : "-140%" }}
      transition={
        reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 40, mass: 0.8 }
      }
      onFocusCapture={() => setFocusWithin(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocusWithin(false);
        }
      }}
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-50 transition-[padding] duration-500 ease-[var(--ease-out-expo)]",
        scrolled ? "pt-2.5" : "pt-4",
      )}
    >
      {/* Same container as page content, so the pill lines up with the hero text and shelves. */}
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <nav
          className={cn(
            "pointer-events-auto flex h-14 w-full items-center gap-2 rounded-full pl-5 pr-2 transition-[background-color,box-shadow] duration-500 ease-[var(--ease-out-expo)]",
            "ring-foreground/10 bg-[color-mix(in_oklab,var(--card)_62%,transparent)] ring-1 backdrop-blur-2xl backdrop-saturate-150",
            "shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_12px_40px_-12px_rgb(0_0_0/0.45)]",
            scrolled &&
              "bg-[color-mix(in_oklab,var(--card)_86%,transparent)] shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_20px_50px_-12px_rgb(0_0_0/0.6)]",
          )}
        >
          <Logo className="mr-3 shrink-0" />

          <LayoutGroup>
            <ul className="hidden items-center gap-0.5 md:flex">
              {links.map((link) => {
                const active = isActive(shownPath, link.href);
                return (
                  <li key={link.href} className="relative">
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      onClick={(event) => {
                        // A new tab or window doesn't change this page, so don't move the pill.
                        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                          return;
                        setClicked({ href: link.href, from: pathname });
                      }}
                      className={cn(
                        "relative z-10 block rounded-full px-3.5 py-2 text-sm",
                        // The label's colour has to flip in step with the pill, not on its own clock:
                        // the tab being left lets go of its dark-on-white text at once, and the tab
                        // being reached keeps its light text until the pill has arrived under it.
                        active
                          ? "text-background transition-colors delay-100 duration-200"
                          : "text-muted-foreground hover:text-foreground transition-colors duration-100",
                      )}
                    >
                      {link.label}
                    </Link>
                    {active && (
                      <motion.span
                        layoutId="nav-pill"
                        className="bg-foreground absolute inset-0 rounded-full"
                        transition={{ type: "spring", stiffness: 520, damping: 38 }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </LayoutGroup>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search movies"
              className="text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground flex h-10 items-center gap-2 rounded-full px-3 text-sm transition-colors"
            >
              <Search className="size-4" />
              <span className="hidden lg:inline">Search</span>
              <kbd className="bg-foreground/[0.07] hidden rounded-md px-1.5 py-0.5 text-[11px] lg:inline">
                ⌘K
              </kbd>
            </button>

            {me === undefined ? (
              <span className="bg-muted size-10 animate-pulse rounded-full" aria-hidden />
            ) : me ? (
              <UserMenu me={me} />
            ) : (
              <div className="hidden items-center gap-1 sm:flex">
                <Link
                  href={`/login?next=${encodeURIComponent(pathname)}`}
                  className="text-muted-foreground hover:text-foreground rounded-full px-4 py-2 text-sm transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="bg-foreground text-background rounded-full px-4 py-2 text-sm font-semibold transition-transform hover:scale-[1.03]"
                >
                  Create account
                </Link>
              </div>
            )}

            <MobileMenu links={links} signedIn={Boolean(me)} pathname={pathname} />
          </div>
        </nav>
      </div>
      <SearchPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </motion.header>
  );
}

function UserMenu({ me }: { me: NonNullable<ReturnType<typeof useMe>["data"]> }) {
  const router = useRouter();
  const logout = useLogout();
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full outline-offset-2">
        <Avatar className="ring-border size-9 ring-1 transition-transform hover:scale-105">
          {me.avatarUrl && <AvatarImage src={me.avatarUrl} alt="" />}
          <AvatarFallback className="bg-secondary text-sm font-semibold">
            {me.displayName.slice(0, 1).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <span className="sr-only">Open account menu</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={12} className="w-64">
        <DropdownMenuLabel className="px-2.5 py-2.5 font-normal">
          <p className="font-semibold">{me.displayName}</p>
          <p className="text-muted-foreground text-sm">@{me.username}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`/u/${me.username}`}>
            <User /> Your profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings /> Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault();
            setTheme(resolvedTheme === "dark" ? "light" : "dark");
          }}
        >
          {resolvedTheme === "dark" ? <Sun /> : <Moon />}
          {resolvedTheme === "dark" ? "Light theme" : "Dark theme"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() =>
            logout.mutate(undefined, {
              onSuccess: () => {
                toast.success("Signed out");
                router.refresh();
              },
            })
          }
        >
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileMenu({
  links,
  signedIn,
  pathname,
}: {
  links: { href: string; label: string }[];
  signedIn: boolean;
  pathname: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full md:hidden"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="border-border bg-background w-[82vw] max-w-sm p-6">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <ul className="mt-10 space-y-1">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "font-display block py-2 text-5xl transition-colors",
                  isActive(pathname, link.href) ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        {!signedIn && (
          <div className="mt-10 grid gap-2">
            <Button asChild className="h-11 rounded-full" onClick={() => setOpen(false)}>
              <Link href="/register">Create account</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-full"
              onClick={() => setOpen(false)}
            >
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
