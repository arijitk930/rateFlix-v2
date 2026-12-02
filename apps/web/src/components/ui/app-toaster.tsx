"use client";

import { Check, Info, LoaderCircle, TriangleAlert, X } from "lucide-react";
import { useTheme } from "next-themes";
import type { CSSProperties, ReactNode } from "react";
import { Toaster } from "sonner";
import { cn } from "@/lib/utils";

/** A round badge: the shape of a toast's status is readable before its words are. */
function Badge({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={cn("flex size-7 items-center justify-center rounded-full", className)}>
      {children}
    </span>
  );
}

/**
 * The app's toasts: frosted glass in the theme's own colours, a status badge on
 * the left (solid check = done, red cross = failed), the message in the middle,
 * and an optional action (such as Undo) as a pill on the right. Success stays
 * neutral on purpose: colour in RateFlix means a score, so only errors get colour.
 */
export function AppToaster() {
  const { resolvedTheme } = useTheme();

  return (
    <Toaster
      // Follow the app's theme, not the operating system's.
      theme={resolvedTheme === "light" ? "light" : "dark"}
      position="bottom-center"
      duration={4500}
      visibleToasts={3}
      gap={10}
      offset={{ bottom: 24 }}
      mobileOffset={{ bottom: 16, left: 12, right: 12 }}
      style={{ "--width": "400px" } as CSSProperties}
      icons={{
        success: (
          <Badge className="bg-foreground text-background">
            <Check className="size-4" strokeWidth={3} />
          </Badge>
        ),
        error: (
          <Badge className="bg-destructive/15 text-destructive">
            <X className="size-4" strokeWidth={3} />
          </Badge>
        ),
        warning: (
          <Badge className="bg-foreground/10 text-foreground">
            <TriangleAlert className="size-4" />
          </Badge>
        ),
        info: (
          <Badge className="bg-foreground/10 text-foreground">
            <Info className="size-4" />
          </Badge>
        ),
        loading: (
          <Badge className="bg-foreground/10 text-foreground">
            <LoaderCircle className="size-4 animate-spin" />
          </Badge>
        ),
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: cn(
            "group flex w-full items-center gap-3 rounded-2xl py-3 pr-3.5 pl-3 text-sm",
            "text-popover-foreground ring-1 ring-foreground/10 backdrop-blur-2xl backdrop-saturate-150",
            "bg-[color-mix(in_oklab,var(--popover)_84%,transparent)]",
            "shadow-[0_24px_60px_-22px_rgb(var(--hover-shadow)/0.65),0_8px_20px_-12px_rgb(var(--hover-shadow)/0.4)]",
          ),
          icon: "m-0 flex shrink-0",
          content: "flex min-w-0 flex-1 flex-col gap-0.5",
          title: "leading-snug font-medium",
          description: "text-muted-foreground text-[13px] leading-snug",
          actionButton:
            "ml-1 shrink-0 rounded-full bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background transition-transform hover:scale-[1.05] active:scale-95",
          cancelButton:
            "shrink-0 rounded-full px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground",
        },
      }}
    />
  );
}
