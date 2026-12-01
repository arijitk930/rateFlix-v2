import { cn } from "@/lib/utils";

/** Placeholder with a soft light sweep (static under reduced motion). */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "bg-muted relative overflow-hidden rounded-md",
        "before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_1.6s_ease-in-out_infinite]",
        "before:via-foreground/[0.07] before:bg-gradient-to-r before:from-transparent before:to-transparent",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
