import { Suspense } from "react";
import { Logo } from "@/components/layout/logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteNav } from "@/components/layout/site-nav";

export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* The nav reads the URL, so it streams in; the fallback keeps the static shell identical in size. */}
      <Suspense fallback={<NavShell />}>
        <SiteNav />
      </Suspense>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}

function NavShell() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 pt-4">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="ring-foreground/10 flex h-14 w-full items-center rounded-full bg-[color-mix(in_oklab,var(--card)_62%,transparent)] pl-5 ring-1 backdrop-blur-2xl">
          <Logo />
        </div>
      </div>
    </header>
  );
}
