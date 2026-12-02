"use client";

import { Play } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

/** Opens a YouTube trailer in a cinema-dark modal (privacy-enhanced embed). */
export function TrailerDialog({
  youtubeKey,
  title,
  children,
  onOpenChange,
}: {
  youtubeKey: string;
  title: string;
  children?: ReactNode;
  /** Called when the trailer opens or closes (lets a parent pause its own motion). */
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpenState] = useState(false);
  function setOpen(next: boolean) {
    setOpenState(next);
    onOpenChange?.(next);
  }
  return (
    <>
      <span onClick={() => setOpen(true)} className="contents">
        {children ?? (
          <button
            type="button"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-5 font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20"
          >
            <Play className="size-4 fill-current" /> Watch trailer
          </button>
        )}
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-w-none! rounded-2xl! w-[min(92vw,1100px)] overflow-hidden border-white/10 bg-black p-0"
          showCloseButton
        >
          <DialogTitle className="sr-only">{title} trailer</DialogTitle>
          <div className="aspect-video w-full">
            {open && (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?autoplay=1&rel=0`}
                title={`${title} trailer`}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="size-full"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
