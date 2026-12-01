import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

/** Avatar with an initial fallback tinted from the name, so empty avatars still differ. */
export function UserAvatar({
  user,
  className,
}: {
  user: { displayName: string; avatarUrl: string | null };
  className?: string;
}) {
  const hue = [...user.displayName].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 360;
  return (
    <Avatar className={cn("ring-border size-9 ring-1", className)}>
      {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
      <AvatarFallback
        className="font-semibold text-white"
        style={{ background: `oklch(0.45 0.09 ${hue})` }}
      >
        {user.displayName.slice(0, 1).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}
