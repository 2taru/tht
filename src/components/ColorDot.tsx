import { cn } from "@/lib/utils";

interface ColorDotProps {
  /** Користувацький hex-колір; порожній → нейтральний сірий. */
  color?: string | null;
  /** Розмір/додаткові класи (дефолт — size-2.5). */
  className?: string;
}

/**
 * Кружечок кольору проєкту/мітки. Має тонке кільце, щоб дуже світлі кольори
 * (білий, лимонний) не зливалися з тлом картки.
 */
export function ColorDot({ color, className }: ColorDotProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2.5 shrink-0 rounded-full ring-1 ring-black/15 dark:ring-white/25",
        className,
      )}
      style={{ backgroundColor: color || "var(--muted-foreground)" }}
    />
  );
}
