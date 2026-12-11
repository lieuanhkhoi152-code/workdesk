import { PRIORITY_META, STATUS_META, TYPE_COLOR_STYLES } from '../config/taskTypes';
import { formatCurrencyDisplay, formatDueBadge } from '../lib/dateUtils';
import type { TaskItem, TaskStatus, TaskTypeConfig } from '../types';
import { TypeIcon } from './TypeIcon';

interface Props {
  tasks: TaskItem[];
  taskTypes: TaskTypeConfig[];
  onSelect: (task: TaskItem) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
}

const COLUMNS: TaskStatus[] = ['todo', 'in_progress', 'waiting', 'done'];

export function KanbanBoard({ tasks, taskTypes, onSelect, onStatusChange }: Props) {
  const typeMap = new Map(taskTypes.map((t) => [t.id, t]));

  return (
    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((status) => {
        const colTasks = tasks.filter((t) => t.status === status);
        const meta = STATUS_META[status];
        return (
          <div
            key={status}
            className="flex flex-col rounded-xl border border-slate-200 bg-slate-100/70 p-2.5"
          >
            <div className="mb-2.5 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                <h3 className="text-xs font-bold text-slate-800">{meta.label}</h3>
              </div>
              <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 shadow-2xs">
                {colTasks.length}
              </span>
            </div>

            <div className="space-y-2">
              {colTasks.map((task) => {
                const tt = typeMap.get(task.typeId);
                const tc = TYPE_COLOR_STYLES[tt?.color || 'slate'];
                const due = formatDueBadge(task.dueDate, task.dueTime, task.status === 'done');

                const topFields = (tt?.fields || [])
                  .filter((f) => f.showInCard && task.details[f.key]?.trim())
                  .slice(0, 2);

                return (
                  <div
                    key={task.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelect(task)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(task);
                      }
                    }}
                    className="cursor-pointer rounded-xl border border-slate-200/90 bg-white p-3 shadow-2xs transition hover:border-blue-400 hover:shadow-xs"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-1.5">
                      {tt && (
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${tc.bgSoft} ${tc.text}`}
                        >
                          <TypeIcon icon={tt.icon} size={11} weight="fill" />
                          {tt.shortName}
                        </span>
                      )}
                      {task.priority !== 'normal' && (
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${PRIORITY_META[task.priority].pill}`}
                        >
                          {PRIORITY_META[task.priority].label}
                        </span>
                      )}
                    </div>

                    <p
                      className={`text-xs font-semibold leading-snug ${
                        task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </p>

                    {topFields.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {topFields.map((f) => {
                          const raw = task.details[f.key];
                          const val = f.type === 'currency' ? formatCurrencyDisplay(raw) : raw;
                          return (
                            <span
                              key={f.key}
                              className="max-w-full truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                            >
                              {val}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      {due ? (
                        <span
                          className={`font-mono text-[10px] font-semibold ${
                            due.tone === 'overdue'
                              ? 'text-rose-600'
                              : due.tone === 'today'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {due.label}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">Không hạn</span>
                      )}

                      <select
                        value={task.status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
                        aria-label="Chuyển cột"
                        className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 focus:outline-none"
                      >
                        {COLUMNS.map((c) => (
                          <option key={c} value={c}>
                            {STATUS_META[c].short}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}

              {colTasks.length === 0 && (
                <div className="rounded-lg border border-dashed border-slate-300/80 py-6 text-center text-[11px] text-slate-400">
                  Trống
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
