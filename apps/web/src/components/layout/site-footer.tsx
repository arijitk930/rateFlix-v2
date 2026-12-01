import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-border/60 mt-32 border-t">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-10 px-5 py-14 md:flex-row md:items-end md:justify-between md:px-10">
        <div className="max-w-sm space-y-4">
          <Logo />
          <p className="text-muted-foreground text-sm">
            Rate what you watch, say why, and find your next film through people whose taste you
            trust.
          </p>
        </div>
        <div className="text-muted-foreground flex flex-col gap-4 text-sm md:items-end">
          <nav className="flex gap-5">
            <Link href="/browse" className="hover:text-foreground">
              Browse
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Create account
            </Link>
            <a
              href="https://github.com/"
              className="hover:text-foreground"
              target="_blank"
              rel="noreferrer"
            >
              Source
            </a>
          </nav>
          <p className="max-w-xs md:text-right">
            Movie data and images from{" "}
            <a
              href="https://www.themoviedb.org"
              className="hover:text-foreground underline underline-offset-4"
              target="_blank"
              rel="noreferrer"
            >
              TMDB
            </a>
            . This product uses the TMDB API but is not endorsed or certified by TMDB.
          </p>
        </div>
      </div>
    </footer>
  );
}
