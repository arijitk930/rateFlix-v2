import type { ReactNode } from "react";

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="font-display text-5xl">{title}</h1>
      {children && <p className="text-muted-foreground mt-3">{children}</p>}
    </div>
  );
}
