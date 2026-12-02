import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { m } from "motion/react";
import { X } from "lucide-react";
import { listItem } from "@/lib/motion";
import type {
  Label as LabelType,
  Project,
  TaskPriority,
  TaskStatus,
} from "@/types/domain";
import {
  useCreateTask,
  useDeleteTask,
  useUpdateTask,
  type TaskInput,
  type TaskWithLabels,
} from "@/queries/tasks";
import { useSetTaskLabels } from "@/queries/labels";
import { useTaskMinutes } from "@/queries/timeEntries";
import type { Member } from "@/queries/members";
import {
  useComments,
  useAddComment,
  useDeleteComment,
} from "@/queries/comments";
import { formatHours } from "@/lib/time";
import { formatDateTime } from "@/lib/dates";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/responsive-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ColorDot } from "@/components/ColorDot";
import { LabelPicker } from "./LabelPicker";
import {
  PRIORITIES,
  STATUSES,
  priorityLabelKey,
  statusLabelKey,
} from "./taskMeta";

const NO_PROJECT = "none";
const NO_ASSIGNEE = "none";

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: TaskWithLabels | null;
  projects: Project[];
  labels: LabelType[];
  members: Member[];
  workspaceId: string | null;
  userId: string | null;
  /** Початковий статус для нової задачі. */
  initialStatus?: TaskStatus;
}

export function TaskDialog({
  open,
  onOpenChange,
  task,
  ...rest
}: TaskDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-lg flex-col overflow-hidden">
        {open && (
          <TaskForm
            key={task?.id ?? "new"}
            task={task}
            onClose={() => onOpenChange(false)}
            {...rest}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface TaskFormProps {
  task: TaskWithLabels | null;
  projects: Project[];
  labels: LabelType[];
  members: Member[];
  workspaceId: string | null;
  userId: string | null;
  initialStatus?: TaskStatus;
  onClose: () => void;
}

function TaskForm({
  task,
  projects,
  labels,
  members,
  workspaceId,
  userId,
  initialStatus,
  onClose,
}: TaskFormProps) {
  const { t } = useTranslation();
  const isEdit = !!task;
  // Видалення задачі — лише owner/admin (UI-гейтинг; джерело істини — RLS).
  const myRole = members.find((m) => m.userId === userId)?.role;
  const canManage = myRole === "owner" || myRole === "admin";
  const create = useCreateTask(workspaceId, userId);
  const update = useUpdateTask(workspaceId);
  const remove = useDeleteTask(workspaceId);
  const setLabels = useSetTaskLabels(workspaceId);
  const { data: loggedMinutes } = useTaskMinutes(task?.id ?? null);
  const { data: comments = [] } = useComments(task?.id ?? null);
  const addComment = useAddComment({
    taskId: task?.id ?? null,
    workspaceId,
    userId,
  });
  const deleteComment = useDeleteComment(task?.id ?? null);
  const [commentText, setCommentText] = useState("");

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [projectId, setProjectId] = useState(task?.projectId ?? NO_PROJECT);
  const [status, setStatus] = useState<TaskStatus>(
    task?.status ?? initialStatus ?? "todo",
  );
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? "medium",
  );
  const [startDate, setStartDate] = useState(task?.startDate ?? "");
  const [dueDate, setDueDate] = useState(task?.dueDate ?? "");
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId ?? NO_ASSIGNEE);
  const [labelIds, setLabelIds] = useState<string[]>(
    (task?.labels ?? []).map((l) => l.id),
  );

  const activeProjects = projects.filter(
    (p) => !p.isArchived || p.id === task?.projectId,
  );
  // Початок не може бути пізніше за дедлайн (дублює CHECK у БД).
  const badRange = !!startDate && !!dueDate && startDate > dueDate;
  const canSave = title.trim().length > 0 && !badRange;

  async function handleSave() {
    if (!canSave) return;
    const input: TaskInput = {
      title: title.trim(),
      description: description.trim() || null,
      projectId: projectId === NO_PROJECT ? null : projectId,
      status,
      priority,
      startDate: startDate || null,
      dueDate: dueDate || null,
      assigneeId: assigneeId === NO_ASSIGNEE ? null : assigneeId,
    };
    try {
      const id = isEdit
        ? (await update.mutateAsync({ id: task!.id, ...input }), task!.id)
        : await create.mutateAsync(input);
      await setLabels.mutateAsync({ taskId: id, labelIds });
      onClose();
    } catch {
      toast.error(t("common.error"));
    }
  }

  async function handleDelete() {
    if (!task) return;
    try {
      await remove.mutateAsync(task.id);
      onClose();
    } catch {
      toast.error(t("common.error"));
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {isEdit ? t("tasks.editTitle") : t("tasks.createTitle")}
        </DialogTitle>
      </DialogHeader>

      <div className="-mx-6 min-h-0 flex-1 space-y-4 overflow-y-auto px-6">
        <div className="space-y-2">
          <Label htmlFor="task-title">{t("tasks.titleField")}</Label>
          <Input
            id="task-title"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>{t("tasks.project")}</Label>
          <Select value={projectId} onValueChange={setProjectId}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_PROJECT}>{t("tasks.noProject")}</SelectItem>
              {activeProjects.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  <span className="flex items-center gap-2">
                    <ColorDot color={p.color} className="size-3" />
                    {p.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>{t("tasks.dates")}</Label>
          {/* Два однакові `dd.mm.yyyy` без підписів не розрізнити — тому в
              кожного поля свій видимий лейбл, а не лише aria-label. */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label
                htmlFor="task-start-date"
                className="text-xs font-normal text-muted-foreground"
              >
                {t("tasks.startDate")}
              </Label>
              <Input
                id="task-start-date"
                type="date"
                max={dueDate || undefined}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label
                htmlFor="task-due-date"
                className="text-xs font-normal text-muted-foreground"
              >
                {t("tasks.dueDate")}
              </Label>
              <Input
                id="task-due-date"
                type="date"
                min={startDate || undefined}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("tasks.datesHint")}
          </p>
          {badRange && (
            <p className="text-xs text-destructive">{t("tasks.badRange")}</p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{t("tasks.statusField")}</Label>
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as TaskStatus)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(statusLabelKey[s])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t("tasks.priorityField")}</Label>
            <Select
              value={priority}
              onValueChange={(v) => setPriority(v as TaskPriority)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {t(priorityLabelKey[p])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>{t("tasks.assignee")}</Label>
          <Select value={assigneeId} onValueChange={setAssigneeId}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_ASSIGNEE}>
                {t("tasks.noAssignee")}
              </SelectItem>
              {members.map((m) => (
                <SelectItem key={m.userId} value={m.userId}>
                  {m.displayName ?? "—"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>{t("tasks.labels")}</Label>
          <LabelPicker
            workspaceId={workspaceId}
            labels={labels}
            selected={labelIds}
            onChange={setLabelIds}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="task-desc">{t("tasks.descriptionField")}</Label>
          <Textarea
            id="task-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </div>

        {isEdit && (
          <div className="space-y-2">
            <Label>{t("tasks.comments")}</Label>
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {comments.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {t("tasks.noComments")}
                </p>
              ) : (
                comments.map((c, i) => (
                  <m.div
                    key={c.id}
                    {...listItem(i)}
                    className="rounded-lg border p-2.5 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium">
                        {c.authorName ?? "—"}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(c.createdAt)}
                        </span>
                        {(c.userId === userId || canManage) && (
                          <button
                            type="button"
                            className="inline-flex size-6 items-center justify-center rounded-sm opacity-60 hover:opacity-100"
                            aria-label={t("tasks.deleteComment")}
                            onClick={() => {
                              deleteComment.mutate(c.id, {
                                onError: () => toast.error(t("common.error")),
                              });
                            }}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words">
                      {c.body}
                    </p>
                  </m.div>
                ))
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Textarea
                rows={2}
                placeholder={t("tasks.commentPlaceholder")}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={!commentText.trim() || addComment.isPending}
                  onClick={async () => {
                    const text = commentText.trim();
                    try {
                      await addComment.mutateAsync(text);
                      setCommentText("");
                    } catch {
                      toast.error(t("common.error"));
                    }
                  }}
                >
                  {t("tasks.commentSend")}
                </Button>
              </div>
            </div>
          </div>
        )}

        {isEdit && loggedMinutes !== undefined && loggedMinutes > 0 && (
          <p className="text-sm text-muted-foreground">
            {t("tasks.logged")}: {formatHours(loggedMinutes)}{" "}
            {t("common.hours")}
          </p>
        )}
      </div>

      <DialogFooter className="sm:justify-between">
        {isEdit && canManage ? (
          <Button variant="destructive" onClick={handleDelete}>
            {t("common.delete")}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={handleSave} disabled={!canSave}>
            {t("common.save")}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}
