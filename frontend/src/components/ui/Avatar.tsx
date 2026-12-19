import { cn } from "@/lib/cn";
import styles from "./Avatar.module.css";

type AvatarSize = "sm" | "md" | "lg";

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  className?: string;
}

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();

  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

const SIZE_PX: Record<AvatarSize, number> = {
  sm: 30,
  md: 38,
  lg: 50,
};

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  const dimension = SIZE_PX[size];

  return (
    <span
      className={cn(styles.avatar, styles[size], className)}
      title={name}
      aria-label={name}
      role="img"
    >
      {src ? (
        <img
          className={styles.image}
          src={src}
          alt=""
          width={dimension}
          height={dimension}
          loading="lazy"
        />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}
