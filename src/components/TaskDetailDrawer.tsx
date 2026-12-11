import {
  ArrowSquareOut,
  ChatTeardropText,
  Check,
  CheckSquare,
  Copy,
  LinkSimple,
  PaperPlaneTilt,
  Phone,
  Plus,
  PushPin,
  Sparkle,
  Tag,
  Trash,
  X,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { PRIORITY_META, SOURCE_META, STATUS_META, TYPE_COLOR_STYLES } from '../config/taskTypes';
import { addDaysISO, formatCurrencyDisplay, formatDateTimeVN, todayISO, uid } from '../lib/dateUtils';
import type { TaskItem, TaskPriority, TaskSource, TaskStatus, TaskTypeConfig } from '../types';
import { TypeIcon } from './TypeIcon';

interface Props {
  task: TaskItem | null;
  taskTypes: TaskTypeConfig[];
  onClose: () => void;
  onUpdate: (updated: TaskItem) => void;
  onDelete: (taskId: string) => void;
}

export function TaskDetailDrawer({ task, taskTypes, onClose, onUpdate, onDelete }: Props) {
  const [newSubtask, setNewSubtask] = useState('');
  const [newLog, setNewLog] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [showAddLink, setShowAddLink] = useState(false);
  const [newCustomLabel, setNewCustomLabel] = useState('');
  const [newCustomVal, setNewCustomVal] = useState('');
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!task) return null;

  const activeType = taskTypes.find((t) => t.id === task.typeId) || taskTypes[0];
  const typeColor = TYPE_COLOR_STYLES[activeType?.color || 'slate'];

  const patch = (partial: Partial<TaskItem>) => {
    const now = new Date().toISOString();
    const nextStatus = partial.status ?? task.status;
    onUpdate({
      ...task,
      ...partial,
      completedAt:
        partial.status !== undefined
          ? nextStatus === 'done'
            ? now
            : null
          : task.completedAt,
      updatedAt: now,
    });
  };

  const updateDetail = (key: string, value: string) => {
    patch({
      details: {
        ...task.details,
        [key]: value,
      },
    });
  };

  const handleAddSubtask = () => {
    const clean = newSubtask.trim();
    if (!clean) return;
    patch({
      subtasks: [...task.subtasks, { id: uid('sub'), title: clean, done: false }],
    });
    setNewSubtask('');
  };

  const handleAddLog = () => {
    const clean = newLog.trim();
    if (!clean) return;
    patch({
      logs: [
        ...task.logs,
        { id: uid('log'), at: new Date().toISOString(), author: 'me', text: clean },
      ],
    });
    setNewLog('');
  };

  const handleAddTag = () => {
    const clean = newTag.trim().replace(/^#/, '').toLowerCase();
    if (!clean || task.tags.includes(clean)) {
      setNewTag('');
      return;
    }
    patch({ tags: [...task.tags, clean] });
    setNewTag('');
  };

  const handleAddLink = () => {
    const url = newLinkUrl.trim();
    if (!url) return;
    const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    const label = newLinkLabel.trim() || normalized.replace(/^https?:\/\//i, '').slice(0, 36);
    patch({
      links: [...task.links, { id: uid('lnk'), label, url: normalized }],
    });
    setNewLinkLabel('');
    setNewLinkUrl('');
    setShowAddLink(false);
  };

  const handleAddCustomField = () => {
    const label = newCustomLabel.trim();
    const value = newCustomVal.trim();
    if (!label || !value) return;
    patch({
      customFields: [...(task.customFields || []), { id: uid('cf'), label, value }],
    });
    setNewCustomLabel('');
    setNewCustomVal('');
    setShowAddCustom(false);
  };

  const handleCopySummary = () => {
    const detailLines = (activeType?.fields || [])
      .map((f) => {
        const v = task.details[f.key]?.trim();
        if (!v) return null;
        return `- ${f.label}: ${f.type === 'currency' ? formatCurrencyDisplay(v) : v}`;
      })
      .filter(Boolean);
    const customLines = (task.customFields || []).map((c) => `- ${c.label}: ${c.value}`);
    const text = [
      `[${activeType?.shortName || 'Công việc'}] ${task.title}`,
      `Trạng thái: ${STATUS_META[task.status].label} | Ưu tiên: ${PRIORITY_META[task.priority].label}${task.dueDate ? ` | Hạn: ${task.dueDate}` : ''}`,
      ...detailLines,
      ...customLines,
      task.description ? `\nGhi chú:\n${task.description}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const doneCount = task.subtasks.filter((s) => s.done).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl sm:border-l sm:border-slate-200">
        {/* Top Action Bar */}
        <div className="safe-top flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-4 py-3">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {(Object.keys(STATUS_META) as TaskStatus[]).map((st) => {
              const active = task.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => patch({ status: st })}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : STATUS_META[st].dot}`} />
                  <span>{STATUS_META[st].short}</span>
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => patch({ pinned: !task.pinned })}
              title={task.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
              className={`rounded-lg p-2 transition ${
                task.pinned ? 'bg-amber-100 text-amber-600' : 'text-slate-500 hover:bg-slate-200/70'
              }`}
            >
              <PushPin size={17} weight={task.pinned ? 'fill' : 'regular'} />
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              title="Copy tóm tắt gửi Zalo/Email"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800"
            >
              {copied ? <Check size={17} className="text-emerald-600" /> : <Copy size={17} />}
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Xóa công việc này?')) {
                  onDelete(task.id);
                  onClose();
                }
              }}
              title="Xóa công việc"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash size={17} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900"
            >
              <X size={18} weight="bold" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-5">
          {/* Title & Type Switcher */}
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              {taskTypes.map((tt) => {
                const selected = task.typeId === tt.id;
                const st = TYPE_COLOR_STYLES[tt.color] || TYPE_COLOR_STYLES.slate;
                return (
                  <button
                    key={tt.id}
                    type="button"
                    onClick={() => patch({ typeId: tt.id })}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition ${
                      selected
                        ? `${st.bgSoft} ${st.text} ${st.border} ring-2 ${st.ring}`
                        : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-800'
                    }`}
                  >
                    <TypeIcon icon={tt.icon} size={13} weight={selected ? 'fill' : 'regular'} />
                    <span>{tt.shortName}</span>
                  </button>
                );
              })}
            </div>

            <textarea
              rows={2}
              value={task.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder="Tên công việc..."
              className="w-full resize-none rounded-lg border border-transparent bg-transparent p-1 text-lg font-bold text-slate-900 placeholder:text-slate-400 hover:border-slate-200 focus:border-blue-500 focus:bg-slate-50/40 focus:outline-none"
            />
          </div>

          {/* Core Scheduling & Meta Grid */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Mức ưu tiên
              </label>
              <select
                value={task.priority}
                onChange={(e) => patch({ priority: e.target.value as TaskPriority })}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                {(Object.keys(PRIORITY_META) as TaskPriority[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Kênh nhận việc
              </label>
              <select
                value={task.source}
                onChange={(e) => patch({ source: e.target.value as TaskSource })}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                {(Object.keys(SOURCE_META) as TaskSource[]).map((s) => (
                  <option key={s} value={s}>
                    {SOURCE_META[s].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Giờ hẹn
              </label>
              <input
                type="time"
                value={task.dueTime || ''}
                onChange={(e) => patch({ dueTime: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="col-span-2 sm:col-span-3">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Hạn chót (Deadline)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="date"
                  value={task.dueDate || ''}
                  onChange={(e) => patch({ dueDate: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => patch({ dueDate: todayISO() })}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  onClick={() => patch({ dueDate: addDaysISO(1) })}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Ngày mai
                </button>
                <button
                  type="button"
                  onClick={() => patch({ dueDate: addDaysISO(3) })}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  +3 ngày
                </button>
                {task.dueDate && (
                  <button
                    type="button"
                    onClick={() => patch({ dueDate: '', dueTime: '' })}
                    className="rounded-md px-2 py-1 text-xs text-slate-400 hover:text-rose-600"
                  >
                    Xóa hạn
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Adaptive Task-Type Structured Fields */}
          {activeType && (
            <div className={`rounded-xl border p-4 ${typeColor.border} ${typeColor.bgSoft}/40`}>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`flex h-6 w-6 items-center justify-center rounded-md text-white ${typeColor.bg}`}>
                    <TypeIcon icon={activeType.icon} size={14} weight="fill" />
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      Thông tin chi tiết — {activeType.name}
                    </h4>
                    <p className="text-[11px] text-slate-500">{activeType.description}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {activeType.fields.map((field) => {
                  const val = task.details?.[field.key] || '';
                  return (
                    <div key={field.key} className={field.key === 'items' || field.key === 'packingNote' || field.key === 'product' ? 'sm:col-span-2' : ''}>
                      <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-700">
                        <span>{field.label}</span>
                        {field.type === 'currency' && val && (
                          <span className="font-mono text-[11px] font-semibold text-blue-700">
                            {formatCurrencyDisplay(val)}
                          </span>
                        )}
                      </label>

                      {field.type === 'select' ? (
                        <select
                          value={val}
                          onChange={(e) => updateDetail(field.key, e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                        >
                          <option value="">-- Chọn --</option>
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : field.type === 'tel' ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="tel"
                            value={val}
                            onChange={(e) => updateDetail(field.key, e.target.value)}
                            placeholder={field.placeholder}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                          />
                          {val.trim() && (
                            <a
                              href={`tel:${val.replace(/\s+/g, '')}`}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              title="Gọi ngay"
                            >
                              <Phone size={15} weight="fill" />
                            </a>
                          )}
                        </div>
                      ) : (
                        <input
                          type={field.type === 'date' ? 'date' : field.type === 'number' ? 'number' : 'text'}
                          value={val}
                          onChange={(e) => updateDetail(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Ad-hoc Custom Fields for any unexpected detail */}
              {(task.customFields || []).length > 0 && (
                <div className="mt-3 space-y-2 border-t border-slate-200/70 pt-3">
                  {task.customFields.map((cf) => (
                    <div key={cf.id} className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 border border-slate-200/80">
                      <span className="text-xs font-semibold text-slate-600">{cf.label}:</span>
                      <span className="flex-1 text-xs text-slate-900">{cf.value}</span>
                      <button
                        type="button"
                        onClick={() =>
                          patch({ customFields: task.customFields.filter((x) => x.id !== cf.id) })
                        }
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3">
                {!showAddCustom ? (
                  <button
                    type="button"
                    onClick={() => setShowAddCustom(true)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-700"
                  >
                    <Plus size={13} />
                    <span>Thêm trường thông tin riêng cho việc này</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                    <input
                      type="text"
                      value={newCustomLabel}
                      onChange={(e) => setNewCustomLabel(e.target.value)}
                      placeholder="Tên mục (VD: Mã số thuế)"
                      className="flex-1 min-w-[120px] rounded border border-slate-200 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newCustomVal}
                      onChange={(e) => setNewCustomVal(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddCustomField()}
                      placeholder="Nội dung"
                      className="flex-1 min-w-[120px] rounded border border-slate-200 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomField}
                      className="rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-600"
                    >
                      Lưu
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddCustom(false)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Mô tả & Lưu ý chi tiết
            </label>
            <textarea
              rows={3}
              value={task.description}
              onChange={(e) => patch({ description: e.target.value })}
              placeholder="Ghi thêm bối cảnh, yêu cầu đặc biệt, nội dung email/Zalo..."
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Subtasks Checklist */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <CheckSquare size={15} className="text-slate-500" />
                <span>Checklist việc nhỏ</span>
                {task.subtasks.length > 0 && (
                  <span className="font-mono text-[11px] font-medium text-slate-500">
                    ({doneCount}/{task.subtasks.length})
                  </span>
                )}
              </div>
            </div>

            {task.subtasks.length > 0 && (
              <div className="mb-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.round((doneCount / task.subtasks.length) * 100)}%` }}
                />
              </div>
            )}

            <div className="space-y-1.5">
              {task.subtasks.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center gap-2 rounded-lg border border-slate-200/70 bg-slate-50/50 px-2.5 py-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        subtasks: task.subtasks.map((s) =>
                          s.id === sub.id ? { ...s, done: !s.done } : s
                        ),
                      })
                    }
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                      sub.done
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-slate-300 bg-white hover:border-blue-500'
                    }`}
                  >
                    {sub.done && <Check size={10} weight="bold" />}
                  </button>
                  <span
                    className={`flex-1 text-xs ${
                      sub.done ? 'text-slate-400 line-through' : 'text-slate-800'
                    }`}
                  >
                    {sub.title}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patch({ subtasks: task.subtasks.filter((s) => s.id !== sub.id) })
                    }
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-2 flex items-center gap-1.5">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddSubtask()}
                placeholder="Thêm bước nhỏ cần làm... (Enter)"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                disabled={!newSubtask.trim()}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                Thêm
              </button>
            </div>
          </div>

          {/* Tags & Links */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Tag size={14} className="text-slate-500" />
                <span>Nhãn (#tags)</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {task.tags.map((tg) => (
                  <span
                    key={tg}
                    className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700"
                  >
                    #{tg}
                    <button
                      type="button"
                      onClick={() => patch({ tags: task.tags.filter((x) => x !== tg) })}
                      className="text-blue-400 hover:text-blue-800"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                  placeholder="+ thêm tag"
                  className="w-24 rounded-md border border-dashed border-slate-300 px-2 py-0.5 text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <LinkSimple size={14} className="text-slate-500" />
                  <span>Link & Tài liệu</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddLink(!showAddLink)}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  + Thêm link
                </button>
              </div>
              <div className="space-y-1">
                {task.links.map((lnk) => (
                  <div
                    key={lnk.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                  >
                    <a
                      href={lnk.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-w-0 items-center gap-1 font-medium text-blue-700 hover:underline"
                    >
                      <ArrowSquareOut size={13} className="shrink-0" />
                      <span className="truncate">{lnk.label}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => patch({ links: task.links.filter((l) => l.id !== lnk.id) })}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {showAddLink && (
                  <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2">
                    <input
                      type="text"
                      value={newLinkLabel}
                      onChange={(e) => setNewLinkLabel(e.target.value)}
                      placeholder="Tên link (VD: File báo giá Drive)"
                      className="w-full rounded border border-slate-200 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none"
                    />
                    <input
                      type="url"
                      value={newLinkUrl}
                      onChange={(e) => setNewLinkUrl(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddLink()}
                      placeholder="https://..."
                      className="w-full rounded border border-slate-200 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowAddLink(false)}
                        className="px-2 py-1 text-xs text-slate-500"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={handleAddLink}
                        className="rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white"
                      >
                        Lưu link
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Activity Progress Timeline */}
          <div className="border-t border-slate-200 pt-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <ChatTeardropText size={15} className="text-slate-500" />
              <span>Nhật ký tiến độ & Trao đổi ({task.logs.length})</span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newLog}
                onChange={(e) => setNewLog(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddLog()}
                placeholder="Ghi cập nhật mới... (VD: Đã gửi báo giá lần 2, khách hẹn mai chốt)"
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddLog}
                disabled={!newLog.trim()}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-600 disabled:bg-slate-200 disabled:text-slate-400"
              >
                <PaperPlaneTilt size={13} weight="fill" />
                <span>Ghi</span>
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {[...task.logs].reverse().map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg border border-slate-200/70 bg-slate-50/70 px-3 py-2"
                >
                  <div className="mb-0.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                      {log.author === 'ai' ? (
                        <>
                          <Sparkle size={11} weight="fill" className="text-blue-600" />
                          <span className="text-blue-700">Antigravity AI</span>
                        </>
                      ) : (
                        'Bạn'
                      )}
                    </span>
                    <span className="font-mono">{formatDateTimeVN(log.at)}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                    {log.text}
                  </p>
                </div>
              ))}
              {task.logs.length === 0 && (
                <p className="text-xs text-slate-400">
                  Chưa có nhật ký. Ghi lại mỗi lần gọi điện, nhắn Zalo hay bàn giao để dễ tra cứu lại sau.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Footer metadata */}
        <div className="safe-bottom flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-400">
          <span>Tạo lúc {formatDateTimeVN(task.createdAt)}</span>
          <span>Cập nhật {formatDateTimeVN(task.updatedAt)}</span>
        </div>
      </div>
    </div>
  );
}
