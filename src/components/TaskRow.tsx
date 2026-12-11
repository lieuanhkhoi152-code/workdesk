import {
  ChatTeardropText,
  Check,
  CheckSquare,
  LinkSimple,
  PushPin,
  Sparkle,
} from '@phosphor-icons/react';
import { PRIORITY_META, SOURCE_META, STATUS_META, TYPE_COLOR_STYLES } from '../config/taskTypes';
import { formatCurrencyDisplay, formatDueBadge, formatShortDate } from '../lib/dateUtils';
import type { TaskItem, TaskStatus, TaskTypeConfig } from '../types';
import { TypeIcon } from './TypeIcon';

interface Props {
  task: TaskItem;
  typeConfig?: TaskTypeConfig;
  showTypeBadge?: boolean;
  isSelected?: boolean;
  onSelect: (task: TaskItem) => void;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
}

export function TaskRow({
  task,
  typeConfig,
  showTypeBadge = true,
  isSelected = false,
  onSelect,
  onStatusChange,
}: Props) {
  const isDone = task.status === 'done';
  const typeColor = TYPE_COLOR_STYLES[typeConfig?.color || 'slate'];
  const due = formatDueBadge(task.dueDate, task.dueTime, isDone);

  const adaptiveBadges: Array<{ key: string; label: string; value: string; highlight?: boolean }> = [];
  if (typeConfig) {
    for (const field of typeConfig.fields) {
      if (!field.showInCard) continue;
      const raw = task.details?.[field.key]?.trim();
      if (!raw) continue;
      let display = raw;
      if (field.type === 'currency') display = formatCurrencyDisplay(raw);
      if (field.type === 'date') display = `${field.label.includes('nhắc') || field.label.includes('follow') ? 'Nhắc ' : ''}${formatShortDate(raw)}`;
      adaptiveBadges.push({
        key: field.key,
        label: field.label,
        value: display,
        highlight: field.highlight,
      });
    }
  }

  const doneSubtasks = task.subtasks.filter((s) => s.done).length;
  const totalSubtasks = task.subtasks.length;

  const toggleDone = (e: React.MouseEvent) => {
    e.stopPropagation();
    onStatusChange(task.id, isDone ? 'todo' : 'done');
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(task)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(task);
        }
      }}
      className={`group relative flex cursor-pointer items-start gap-3 rounded-xl border bg-white px-3.5 py-3 transition-all ${
        isSelected
          ? 'border-blue-500 ring-2 ring-blue-500/15'
          : 'border-slate-200/90 hover:border-slate-300 hover:shadow-xs'
      } ${isDone ? 'opacity-65' : ''}`}
    >
      {/* Left priority indicator bar */}
      {(task.priority === 'urgent' || task.priority === 'high') && !isDone && (
        <span
          className={`absolute top-2.5 bottom-2.5 left-0 w-1 rounded-r-full ${PRIORITY_META[task.priority].bar}`}
        />
      )}

      {/* 1-click completion checkbox */}
      <button
        type="button"
        onClick={toggleDone}
        aria-label={isDone ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành'}
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90 ${
          isDone
            ? 'border-emerald-500 bg-emerald-500 text-white'
            : task.priority === 'urgent'
              ? 'border-rose-400 hover:border-rose-600 hover:bg-rose-50'
              : 'border-slate-300 hover:border-blue-500 hover:bg-blue-50'
        }`}
      >
        {isDone && <Check size={12} weight="bold" />}
      </button>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
          <div className="flex min-w-0 flex-1 items-start gap-1.5">
            {task.pinned && (
              <PushPin size={14} weight="fill" className="mt-0.5 shrink-0 text-amber-500" />
            )}
            <h3
              className={`text-sm font-semibold leading-snug ${
                isDone ? 'text-slate-500 line-through' : 'text-slate-900'
              }`}
            >
              {task.title}
            </h3>
            {task.createdBy === 'ai' && (
              <span
                title="Được Antigravity AI tạo/sắp xếp"
                className="mt-0.5 inline-flex shrink-0 items-center gap-0.5 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700"
              >
                <Sparkle size={10} weight="fill" />
                AI
              </span>
            )}
          </div>

          {/* Right compact status + due pills */}
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {due && (
              <span
                className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11px] font-medium ${
                  due.tone === 'overdue'
                    ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                    : due.tone === 'today'
                      ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                      : due.tone === 'soon'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-slate-100 text-slate-600'
                }`}
              >
                {due.label}
              </span>
            )}

            <select
              value={task.status}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
              aria-label="Đổi trạng thái"
              className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium focus:outline-none ${STATUS_META[task.status].badge}`}
            >
              {(Object.keys(STATUS_META) as TaskStatus[]).map((st) => (
                <option key={st} value={st} className="bg-white text-slate-900">
                  {STATUS_META[st].short}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Adaptive Fields Metadata Strip */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          {showTypeBadge && typeConfig && (
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${typeColor.bgSoft} ${typeColor.text} ${typeColor.border}`}
            >
              <TypeIcon icon={typeConfig.icon} size={12} weight="fill" />
              <span>{typeConfig.shortName}</span>
            </span>
          )}

          {task.priority === 'urgent' && !isDone && (
            <span className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700">
              Gấp
            </span>
          )}
          {task.priority === 'high' && !isDone && (
            <span className="inline-flex items-center rounded-md border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[11px] font-medium text-orange-700">
              Ưu tiên cao
            </span>
          )}

          {adaptiveBadges.map((item) => (
            <span
              key={item.key}
              title={item.label}
              className={`inline-flex max-w-[220px] items-center truncate rounded-md px-2 py-0.5 text-[11px] ${
                item.highlight
                  ? 'border border-slate-200 bg-slate-900 font-medium text-white'
                  : 'border border-slate-200/80 bg-slate-50 font-medium text-slate-700'
              }`}
            >
              {item.value}
            </span>
          ))}

          {task.source && task.source !== 'self' && (
            <span className="rounded-md bg-slate-100/80 px-1.5 py-0.5 text-[11px] text-slate-500">
              {SOURCE_META[task.source]?.label}
            </span>
          )}

          {totalSubtasks > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100/80 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
              <CheckSquare size={12} />
              {doneSubtasks}/{totalSubtasks}
            </span>
          )}

          {task.logs.length > 0 && (
            <span
              title={`Ghi chú gần nhất: ${task.logs[task.logs.length - 1].text}`}
              className="inline-flex items-center gap-1 rounded-md bg-slate-100/80 px-1.5 py-0.5 text-[11px] text-slate-600"
            >
              <ChatTeardropText size={12} />
              {task.logs.length}
            </span>
          )}

          {task.links.length > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-slate-100/80 px-1.5 py-0.5 text-[11px] text-slate-600">
              <LinkSimple size={12} />
              {task.links.length}
            </span>
          )}

          {task.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="text-[11px] font-medium text-blue-600">
              #{tag}
            </span>
          ))}
        </div>

        {/* Latest log preview if present & task not done */}
        {!isDone && task.logs.length > 0 && (
          <p className="mt-1.5 truncate text-xs text-slate-500">
            <span className="font-medium text-slate-600">Cập nhật:</span>{' '}
            {task.logs[task.logs.length - 1].text}
          </p>
        )}
      </div>
    </div>
  );
}
