"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Label + input + animated error/hint, wired for accessibility. */
export function Field({
  label,
  error,
  hint,
  trailing,
  className,
  ...input
}: ComponentProps<typeof Input> & {
  label: string;
  error?: string | undefined;
  hint?: ReactNode;
  trailing?: ReactNode;
}) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {trailing}
      </div>
      <Input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? messageId : undefined}
        className="bg-card/60 h-11 rounded-xl px-3.5 text-base"
        {...input}
      />
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.p
            key="error"
            id={messageId}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="text-destructive text-sm"
          >
            {error}
          </motion.p>
        ) : hint ? (
          <motion.p
            key="hint"
            id={messageId}
            initial={false}
            className="text-muted-foreground text-sm"
          >
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="bg-foreground text-background relative inline-flex h-11 w-full items-center justify-center overflow-hidden rounded-full font-semibold transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70"
    >
      <span className={cn("transition-opacity", pending && "opacity-0")}>{children}</span>
      {pending && (
        <span
          aria-label="Working"
          className="border-background/30 border-t-background absolute size-5 animate-spin rounded-full border-2"
        />
      )}
    </button>
  );
}

export function FormError({ message }: { message: string | null }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          role="alert"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-destructive/10 text-destructive overflow-hidden rounded-xl px-3.5 py-2.5 text-sm"
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
