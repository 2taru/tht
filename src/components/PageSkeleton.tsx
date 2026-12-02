import { Skeleton } from "@/components/ui/skeleton";

/**
 * Каркас сторінки на час завантаження лінивого роуту: рядок заголовка +
 * кілька блоків контенту. Один великий прямокутник на всю висоту виглядає
 * як «застрягла» сторінка, тому повторюємо структуру.
 */
export function PageSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-9 w-32" />
      </div>
      <Skeleton className="h-10 w-full" />
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    </div>
  );
}
