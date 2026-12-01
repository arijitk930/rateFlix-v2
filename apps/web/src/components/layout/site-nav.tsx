"use client";

import { LogOut, Menu, Moon, Search, Settings, Sun, User } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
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
  const { data: me } = useMe();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const links = me ? [...PUBLIC_LINKS, ...MEMBER_LINKS] : PUBLIC_LINKS;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      style={{ viewTransitionName: "site-nav" }}
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500",
        scrolled
          ? "border-border/60 bg-background/75 border-b backdrop-blur-xl backdrop-saturate-150"
          : "from-background/70 border-b border-transparent bg-gradient-to-b to-transparent",
      )}
    >
      <nav className="mx-auto flex h-16 max-w-[1400px] items-center gap-6 px-5 md:px-10">
        <Logo />

        <LayoutGroup>
          <ul className="hidden items-center gap-1 md:flex">
            {links.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href} className="relative">
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative z-10 block rounded-full px-3.5 py-1.5 text-sm transition-colors",
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="bg-foreground/[0.08] ring-foreground/10 absolute inset-0 rounded-full ring-1"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </LayoutGroup>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="border-border bg-card/60 text-muted-foreground hover:border-foreground/20 hover:text-foreground group flex h-9 items-center gap-2 rounded-full border pl-3 pr-2 text-sm transition-colors sm:w-56"
          >
            <Search className="size-4" />
            <span className="hidden sm:inline">Search movies</span>
            <kbd className="bg-muted text-muted-foreground ml-auto hidden rounded-md px-1.5 py-0.5 text-[11px] sm:inline">
              ⌘K
            </kbd>
          </button>

          {me === undefined ? (
            <span className="bg-muted size-9 animate-pulse rounded-full" aria-hidden />
          ) : me ? (
            <UserMenu me={me} />
          ) : (
            <div className="hidden items-center gap-1 sm:flex">
              <Button asChild variant="ghost" className="rounded-full">
                <Link href={`/login?next=${encodeURIComponent(pathname)}`}>Sign in</Link>
              </Button>
              <Button asChild className="rounded-full px-4">
                <Link href="/register">Create account</Link>
              </Button>
            </div>
          )}

          <MobileMenu links={links} signedIn={Boolean(me)} pathname={pathname} />
        </div>
      </nav>
      <SearchPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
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
      <DropdownMenuContent align="end" className="w-60 rounded-2xl p-1.5">
        <DropdownMenuLabel className="px-2.5 py-2 font-normal">
          <p className="font-semibold">{me.displayName}</p>
          <p className="text-muted-foreground text-sm">@{me.username}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="rounded-lg">
          <Link href={`/u/${me.username}`}>
            <User /> Your profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="rounded-lg">
          <Link href="/settings">
            <Settings /> Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="rounded-lg"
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
          className="rounded-lg"
          onSelect={() =>
            logout.mutate(undefined, {
              onSuccess: () => {
                toast("Signed out");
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
