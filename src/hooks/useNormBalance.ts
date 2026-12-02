import { useMemo } from "react";
import { todayISO } from "@/lib/dates";
import { normBalanceRange, plannedMinutes } from "@/lib/workhours";
import { useDayOffs, useDayOffsAll } from "@/queries/dayOffs";
import { useFirstEntryDate, useWorkedMinutes } from "@/queries/reports";
import { useSettings } from "@/queries/settings";

export interface NormBalance {
  /** Початок відліку (дата з налаштувань) та сьогодні — межі включно. */
  from: string;
  to: string;
  workedMin: number;
  plannedMin: number;
  /** Відпрацьовано − норма: > 0 — перепрацювання, < 0 — недопрацювання. */
  diff: number;
}

interface Options {
  /** Вимкнути (напр. чужий таймшит, або блок приховано) — запити не йдуть. */
  enabled?: boolean;
  /** Рахувати по всіх просторах користувача (режим «Усі мої простори»). */
  crossWorkspace?: boolean;
}

/**
 * Накопичений баланс годин від дати `normStartDate` з налаштувань до сьогодні:
 * відпрацьовано vs планова норма (робочі дні тижня × тривалість дня, мінус
 * персональні вихідні). `null`, якщо дата не задана або хук вимкнено — тоді
 * норма показується лише за вибраний період/місяць, як і раніше.
 *
 * Завжди про ВЛАСНІ години користувача: норма береться з його налаштувань.
 */
export function useNormBalance(
  workspaceId: string | null,
  userId: string | null,
  { enabled = true, crossWorkspace = false }: Options = {},
): NormBalance | null {
  const { data: settings } = useSettings(userId);
  const today = todayISO();
  // Поки дата першого запису не завантажилась — передаємо null, щоб не
  // блимнути балансом за весь період і не перерахувати його одразу.
  const firstEntry = useFirstEntryDate(
    enabled ? workspaceId : null,
    enabled ? userId : null,
    crossWorkspace,
  );
  const firstEntryDate = firstEntry.isSuccess ? firstEntry.data : null;
  const from = enabled
    ? (normBalanceRange(settings?.normStartDate, today, firstEntryDate)?.from ??
      null)
    : null;

  const { data: workedMin } = useWorkedMinutes(
    workspaceId,
    userId,
    from,
    today,
    crossWorkspace,
  );
  const { data: dayOffsThis } = useDayOffs(
    crossWorkspace || !from ? null : workspaceId,
    userId,
    from ?? undefined,
    today,
  );
  const { data: dayOffsAll } = useDayOffsAll(
    crossWorkspace && from ? userId : null,
    from ?? today,
    today,
  );
  const dayOffs = crossWorkspace ? dayOffsAll : dayOffsThis;

  return useMemo(() => {
    if (!from || !settings) return null;
    const planned = plannedMinutes(
      from,
      today,
      settings.workDays ?? [],
      settings.workDayMinutes ?? 0,
      new Set((dayOffs ?? []).map((d) => d.date)),
    );
    const worked = workedMin ?? 0;
    return {
      from,
      to: today,
      workedMin: worked,
      plannedMin: planned,
      diff: worked - planned,
    };
  }, [from, today, settings, dayOffs, workedMin]);
}
