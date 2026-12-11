import {
  CalendarBlank,
  Flag,
  PaperPlaneTilt,
  Plus,
  SlidersHorizontal,
  Sparkle,
} from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import { PRIORITY_META, SOURCE_META, TYPE_COLOR_STYLES } from '../config/taskTypes';
import { addDaysISO, todayISO } from '../lib/dateUtils';
import type { TaskPriority, TaskSource, TaskTypeConfig } from '../types';
import { TypeIcon } from './TypeIcon';

interface Props {
  taskTypes: TaskTypeConfig[];
  defaultTypeId: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onCreate: (payload: {
    title: string;
    typeId: string;
    priority: TaskPriority;
    dueDate: string;
    source: TaskSource;
    openAfter?: boolean;
  }) => void;
  compact?: boolean;
}

export function QuickAddBar({ taskTypes, defaultTypeId, inputRef, onCreate, compact = false }: Props) {
  const internalRef = useRef<HTMLInputElement>(null);
  const activeRef = inputRef || internalRef;

  const [title, setTitle] = useState('');
  const [typeId, setTypeId] = useState(defaultTypeId || taskTypes[0]?.id || 'general');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [dueDate, setDueDate] = useState(todayISO());
  const [source, setSource] = useState<TaskSource>('zalo');
  const [expanded, setExpanded] = useState(compact);

  // Keep synced when switching category tab if user hasn't typed yet
  const effectiveTypeId = title.trim() ? typeId : defaultTypeId || typeId;

  const handleSubmit = (openAfter = false) => {
    const clean = title.trim();
    if (!clean) {
      activeRef.current?.focus();
      return;
    }
    onCreate({
      title: clean,
      typeId: effectiveTypeId,
      priority,
      dueDate,
      source,
      openAfter,
    });
    setTitle('');
    setPriority('normal');
    if (!compact) {
      setExpanded(false);
    }
    activeRef.current?.focus();
  };

  const cyclePriority = () => {
    const order: TaskPriority[] = ['normal', 'high', 'urgent', 'low'];
    const idx = order.indexOf(priority);
    setPriority(order[(idx + 1) % order.length]);
  };

  const today = todayISO();
  const tomorrow = addDaysISO(1);

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-xs transition-all focus-within:border-blue-500/70 focus-within:ring-4 focus-within:ring-blue-500/10">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
          <Plus size={16} weight="bold" />
        </div>
        <input
          ref={activeRef}
          type="text"
          value={title}
          onFocus={() => setExpanded(true)}
          onChange={(e) => {
            if (!title && defaultTypeId) setTypeId(defaultTypeId);
            setTitle(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e.ctrlKey || e.metaKey);
            }
          }}
          placeholder="Thêm việc nhanh... (VD: Gửi báo giá 200 thùng cho anh Minh — nhấn Enter)"
          className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        <div className="flex shrink-0 items-center gap-1.5">
          {title.trim() && (
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              title="Tạo & điền thông tin chi tiết (Ctrl+Enter)"
              className="hidden items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
            >
              <SlidersHorizontal size={13} />
              <span>Chi tiết</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            disabled={!title.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            <PaperPlaneTilt size={13} weight="fill" />
            <span>Thêm</span>
          </button>
        </div>
      </div>

      {(expanded || title.trim().length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-2 rounded-b-xl">
          {/* Adaptive Task Type Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {taskTypes.map((tt) => {
              const selected = effectiveTypeId === tt.id;
              const style = TYPE_COLOR_STYLES[tt.color] || TYPE_COLOR_STYLES.slate;
              return (
                <button
                  key={tt.id}
                  type="button"
                  onClick={() => setTypeId(tt.id)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition ${
                    selected
                      ? `${style.bgSoft} ${style.text} ${style.border} ring-2 ${style.ring}`
                      : 'border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  <TypeIcon icon={tt.icon} size={13} weight={selected ? 'fill' : 'regular'} />
                  <span>{tt.shortName}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Controls: Due Date, Priority, Source */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center rounded-md border border-slate-200 bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setDueDate(today)}
                className={`rounded px-2 py-0.5 font-medium transition ${
                  dueDate === today ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={() => setDueDate(tomorrow)}
                className={`rounded px-2 py-0.5 font-medium transition ${
                  dueDate === tomorrow ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Ngày mai
              </button>
              <label className="relative inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-slate-600 hover:bg-slate-100">
                <CalendarBlank size={13} />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-[102px] cursor-pointer bg-transparent text-xs focus:outline-none"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={cyclePriority}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition ${PRIORITY_META[priority].pill}`}
              title="Bấm để đổi mức ưu tiên"
            >
              <Flag size={13} weight={priority === 'urgent' || priority === 'high' ? 'fill' : 'regular'} />
              <span>{PRIORITY_META[priority].label}</span>
            </button>

            <select
              value={source}
              onChange={(e) => setSource(e.target.value as TaskSource)}
              aria-label="Kênh nhận việc"
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {(Object.keys(SOURCE_META) as TaskSource[]).map((k) => (
                <option key={k} value={k}>
                  Nguồn: {SOURCE_META[k].label}
                </option>
              ))}
            </select>

            {!compact && (
              <span className="hidden items-center gap-1 text-[11px] text-slate-400 xl:inline-flex">
                <Sparkle size={12} />
                Ctrl+Enter mở chi tiết
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
