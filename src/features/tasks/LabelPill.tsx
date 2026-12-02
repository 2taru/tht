import { readableTextColor } from "@/lib/color";
import { cn } from "@/lib/utils";

interface LabelPillProps {
  name: string;
  color: string;
  className?: string;
}

/**
 * Пігулка мітки з користувацьким кольором: текст обирається за контрастом
 * (на жовтій мітці — темний), тонка рамка відділяє дуже світлі мітки від тла.
 */
export function LabelPill({ name, color, className }: LabelPillProps) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center truncate rounded-full border border-current/20 px-1.5 py-0.5 text-[10px] font-medium",
        className,
      )}
      style={{ backgroundColor: color, color: readableTextColor(color) }}
    >
      {name}
    </span>
  );
}
