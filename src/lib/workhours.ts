/**
 * Планова норма робочого часу за період: рахуємо робочі дні у діапазоні
 * (за днями тижня з налаштувань) і множимо на тривалість робочого дня.
 * Дати — локальні ISO 'YYYY-MM-DD' (обидві межі включно).
 */
import { eachDayOfInterval, getDay } from "date-fns";
import { fromISODate, toISODate } from "./dates";

/**
 * Кількість робочих днів у [fromISO, toISO] за списком днів тижня (0=нд…6=сб).
 * `daysOff` — опційний набір ISO-дат (персональні вихідні: свята/відпустка),
 * які не рахуються навіть якщо припадають на робочий день тижня.
 */
export function workDaysInRange(
  fromISO: string,
  toISO: string,
  workDays: number[],
  daysOff?: Iterable<string>,
): number {
  const from = fromISODate(fromISO);
  const to = fromISODate(toISO);
  if (from > to) return 0;
  const set = new Set(workDays);
  const off = new Set(daysOff ?? []);
  return eachDayOfInterval({ start: from, end: to }).reduce(
    (count, d) =>
      set.has(getDay(d)) && !off.has(toISODate(d)) ? count + 1 : count,
    0,
  );
}

/** Планова норма у хвилинах за період (з урахуванням персональних вихідних). */
export function plannedMinutes(
  fromISO: string,
  toISO: string,
  workDays: number[],
  workDayMinutes: number,
  daysOff?: Iterable<string>,
): number {
  return workDaysInRange(fromISO, toISO, workDays, daysOff) * workDayMinutes;
}

/**
 * Діапазон накопиченого балансу годин: від початкової дати з налаштувань до
 * сьогодні (включно). `null` — дата не задана (баланс не рахуємо).
 *
 * `firstEntryISO` — дата найранішого запису в поточному просторі. Дата норми
 * одна на користувача, а години рахуються в межах простору, тож у просторі,
 * заведеному пізніше, відлік від старої дати давав би фіктивний мінус за
 * місяці, коли простору ще не існувало. Тому початок зсувається на пізнішу з
 * двох дат, а без жодного запису баланс не рахується взагалі (`null`).
 * Якщо дата в майбутньому, діапазон лишається «порожнім» (from > to → норма 0).
 */
export function normBalanceRange(
  normStartISO: string | null | undefined,
  todayISO: string,
  firstEntryISO?: string | null,
): { from: string; to: string } | null {
  if (!normStartISO) return null;
  if (firstEntryISO === null) return null;
  const from =
    firstEntryISO && firstEntryISO > normStartISO
      ? firstEntryISO
      : normStartISO;
  return { from, to: todayISO };
}
