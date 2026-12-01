import Link from "next/link";
import { Logo } from "@/components/layout/logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-svh max-w-[1400px] flex-col px-5 py-8 md:px-10">
      <Logo />
      <div className="flex flex-1 flex-col justify-center">
        <p className="font-display tabular text-muted-foreground/30 text-[clamp(7rem,26vw,20rem)] leading-none">
          404
        </p>
        <h1 className="font-display -mt-4 text-5xl md:text-6xl">This reel is missing.</h1>
        <p className="text-muted-foreground mt-4 max-w-md">
          The page you followed doesn&apos;t exist, or the film was removed from the catalogue.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="bg-foreground text-background inline-flex h-11 items-center rounded-full px-6 font-semibold"
          >
            Go to Discover
          </Link>
          <Link
            href="/browse"
            className="border-border hover:bg-muted inline-flex h-11 items-center rounded-full border px-6 font-medium"
          >
            Browse films
          </Link>
        </div>
      </div>
    </main>
  );
}
