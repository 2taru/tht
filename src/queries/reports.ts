import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface ReportRow {
  date: string;
  userId: string;
  workspaceId: string;
  projectId: string;
  projectName: string;
  projectColor: string;
  projectRate: number | null;
  taskTitle: string | null;
  description: string | null;
  minutes: number;
}

interface RawRow {
  entry_date: string;
  user_id: string;
  workspace_id: string;
  start_minute: number;
  end_minute: number;
  description: string | null;
  project_id: string;
  projects: {
    name: string;
    color: string;
    hourly_rate: number | string | null;
  } | null;
  tasks: { title: string } | null;
}

const REPORT_SELECT =
  "entry_date, user_id, workspace_id, start_minute, end_minute, description, project_id, projects(name, color, hourly_rate), tasks(title)";

function toReportRow(r: RawRow): ReportRow {
  return {
    date: r.entry_date,
    userId: r.user_id,
    workspaceId: r.workspace_id,
    projectId: r.project_id,
    projectName: r.projects?.name ?? "—",
    projectColor: r.projects?.color ?? "#64748b",
    projectRate:
      r.projects?.hourly_rate == null ? null : Number(r.projects.hourly_rate),
    taskTitle: r.tasks?.title ?? null,
    description: r.description,
    minutes: r.end_minute - r.start_minute,
  };
}

/**
 * Записи часу за період (з назвами проєкту/задачі) для звітів.
 * `memberId`: конкретний user_id або null = усі учасники простору (RLS все одно
 * обмежує читання межами команди).
 */
export function useReportEntries(
  workspaceId: string | null,
  memberId: string | null,
  fromISO: string,
  toISO: string,
) {
  return useQuery({
    queryKey: ["report", workspaceId, memberId, fromISO, toISO],
    enabled: !!workspaceId,
    queryFn: async (): Promise<ReportRow[]> => {
      let q = supabase
        .from("time_entries")
        .select(REPORT_SELECT)
        .eq("workspace_id", workspaceId!)
        .gte("entry_date", fromISO)
        .lte("entry_date", toISO);
      if (memberId) q = q.eq("user_id", memberId);
      const { data, error } = await q
        .order("entry_date", { ascending: true })
        .order("start_minute", { ascending: true });
      if (error) throw error;
      return (data as unknown as RawRow[]).map(toReportRow);
    },
  });
}

/**
 * Записи часу за всіма просторами поточного користувача (крос-workspace звіт).
 * Фільтр по workspace_id відсутній — RLS сам обмежує видимість членством.
 */
export function useReportEntriesAll(
  userId: string | null,
  fromISO: string,
  toISO: string,
) {
  return useQuery({
    queryKey: ["report-all", userId, fromISO, toISO],
    enabled: !!userId,
    queryFn: async (): Promise<ReportRow[]> => {
      const { data, error } = await supabase
        .from("time_entries")
        .select(REPORT_SELECT)
        .eq("user_id", userId!)
        .gte("entry_date", fromISO)
        .lte("entry_date", toISO)
        .order("entry_date", { ascending: true })
        .order("start_minute", { ascending: true });
      if (error) throw error;
      return (data as unknown as RawRow[]).map(toReportRow);
    },
  });
}

/**
 * Сумарно відпрацьовані хвилини користувача за період — для накопиченого
 * балансу норми (беремо лише межі записів, без назв проєктів/задач, бо період
 * може тягнутися на місяці). `crossWorkspace` — по всіх просторах користувача
 * (RLS обмежує вибірку його членством), інакше — лише вказаний простір.
 */
/**
 * Дата найранішого запису часу (у просторі або в усіх просторах користувача);
 * `null` — записів немає. Потрібна, щоб накопичений баланс не рахував норму за
 * період, коли простір ще не вівся.
 */
export function useFirstEntryDate(
  workspaceId: string | null,
  userId: string | null,
  crossWorkspace = false,
) {
  return useQuery({
    queryKey: [
      "first-entry-date",
      crossWorkspace ? "all" : workspaceId,
      userId,
    ],
    enabled: !!userId && (crossWorkspace || !!workspaceId),
    queryFn: async (): Promise<string | null> => {
      let q = supabase
        .from("time_entries")
        .select("entry_date")
        .eq("user_id", userId!)
        .order("entry_date", { ascending: true })
        .limit(1);
      if (!crossWorkspace) q = q.eq("workspace_id", workspaceId!);
      const { data, error } = await q;
      if (error) throw error;
      return (data as { entry_date: string }[])[0]?.entry_date ?? null;
    },
  });
}

export function useWorkedMinutes(
  workspaceId: string | null,
  userId: string | null,
  fromISO: string | null,
  toISO: string,
  crossWorkspace = false,
) {
  return useQuery({
    queryKey: [
      "worked-minutes",
      crossWorkspace ? "all" : workspaceId,
      userId,
      fromISO,
      toISO,
    ],
    enabled: !!userId && !!fromISO && (crossWorkspace || !!workspaceId),
    queryFn: async (): Promise<number> => {
      let q = supabase
        .from("time_entries")
        .select("start_minute, end_minute")
        .eq("user_id", userId!)
        .gte("entry_date", fromISO!)
        .lte("entry_date", toISO);
      if (!crossWorkspace) q = q.eq("workspace_id", workspaceId!);
      const { data, error } = await q;
      if (error) throw error;
      return (data as { start_minute: number; end_minute: number }[]).reduce(
        (sum, r) => sum + (r.end_minute - r.start_minute),
        0,
      );
    },
  });
}
