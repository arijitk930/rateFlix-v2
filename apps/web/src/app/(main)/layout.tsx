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
    <header className="from-background/70 fixed inset-x-0 top-0 z-50 bg-gradient-to-b to-transparent">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center px-5 md:px-10">
        <Logo />
      </div>
    </header>
  );
}
