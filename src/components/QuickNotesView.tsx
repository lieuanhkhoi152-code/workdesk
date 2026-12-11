import {
  ArrowRight,
  Check,
  CheckCircle,
  Copy,
  NotePencil,
  PaperPlaneTilt,
  Sparkle,
  Trash,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { SOURCE_META, TYPE_COLOR_STYLES } from '../config/taskTypes';
import { formatDateTimeVN } from '../lib/dateUtils';
import type { QuickNote, TaskItem, TaskSource, TaskTypeConfig } from '../types';
import { TypeIcon } from './TypeIcon';

interface Props {
  notes: QuickNote[];
  tasks: TaskItem[];
  taskTypes: TaskTypeConfig[];
  onAddNote: (content: string, source: TaskSource, suggestedTypeId?: string) => void;
  onConvertNoteToTask: (note: QuickNote) => void;
  onDeleteNote: (noteId: string) => void;
  onOpenTask: (task: TaskItem) => void;
}

export function QuickNotesView({
  notes,
  tasks,
  taskTypes,
  onAddNote,
  onConvertNoteToTask,
  onDeleteNote,
  onOpenTask,
}: Props) {
  const [content, setContent] = useState('');
  const [source, setSource] = useState<TaskSource>('zalo');
  const [suggestedType, setSuggestedType] = useState<string>('');
  const [tab, setTab] = useState<'raw' | 'processed' | 'all'>('raw');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const visibleNotes = notes
    .filter((n) => !n.deletedAt)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const rawNotes = visibleNotes.filter((n) => n.status === 'raw');
  const processedNotes = visibleNotes.filter((n) => n.status === 'processed');
  const filtered =
    tab === 'raw' ? rawNotes : tab === 'processed' ? processedNotes : visibleNotes;

  const taskMap = new Map(tasks.filter((t) => !t.deletedAt).map((t) => [t.id, t]));
  const typeMap = new Map(taskTypes.map((t) => [t.id, t]));

  const handleSave = () => {
    const clean = content.trim();
    if (!clean) return;
    onAddNote(clean, source, suggestedType || undefined);
    setContent('');
    setSuggestedType('');
  };

  const handleCopyForAI = () => {
    const target = rawNotes.length > 0 ? rawNotes : visibleNotes.slice(0, 10);
    const body = target
      .map(
        (n, i) =>
          `${i + 1}. [${formatDateTimeVN(n.createdAt)} · ${SOURCE_META[n.source || 'self'].label}] ${n.content}`
      )
      .join('\n');
    const prompt = `Dọn hộp Ghi chú nhanh WorkDesk giúp mình — phân loại đúng nhóm công việc, điền chi tiết, hạn chót và đẩy thẳng vào app:\n\n${body}`;
    navigator.clipboard.writeText(prompt).then(() => {
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    });
  };

  return (
    <div className="space-y-5">
      {/* Antigravity Two-Way Info Banner */}
      <div className="flex flex-col gap-3 rounded-xl border border-blue-200/80 bg-blue-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Sparkle size={18} weight="fill" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Hộp Ghi chú nhanh — Kết nối 2 chiều với Antigravity
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              Đang vội hoặc dùng điện thoại? Cứ ném ghi chú thô, đoạn chat Zalo, yêu cầu sếp/đồng nghiệp vào đây.
              Sau đó chỉ cần nhắn Antigravity: <strong className="text-slate-900">"Dọn hộp ghi chú WorkDesk giúp mình"</strong> — AI sẽ tự đọc, tách thành từng task chuẩn theo loại việc và đồng bộ ngược lại máy bạn.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopyForAI}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-blue-300 bg-white px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-600 hover:text-white active:scale-[0.98]"
        >
          {copiedPrompt ? <Check size={14} weight="bold" /> : <Copy size={14} />}
          <span>{copiedPrompt ? 'Đã copy prompt' : 'Copy gửi Antigravity'}</span>
        </button>
      </div>

      {/* Fast Brain-Dump Composer */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              handleSave();
            }
          }}
          placeholder="Gõ nhanh mọi thứ vừa nảy ra hoặc dán thẳng tin nhắn Zalo/Email... (VD: Chị Lan kế toán nhắn bổ sung hóa đơn đỏ cho PO-142 trước 4h chiều; Anh Minh Công ty ABC hỏi lại giá 200 thùng...)"
          className="w-full resize-none bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as TaskSource)}
              aria-label="Nguồn ghi chú"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {(Object.keys(SOURCE_META) as TaskSource[]).map((s) => (
                <option key={s} value={s}>
                  Nguồn: {SOURCE_META[s].label}
                </option>
              ))}
            </select>

            <select
              value={suggestedType}
              onChange={(e) => setSuggestedType(e.target.value)}
              aria-label="Gợi ý phân loại"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="">Để AI tự phân loại</option>
              {taskTypes.map((tt) => (
                <option key={tt.id} value={tt.id}>
                  Gợi ý: {tt.shortName}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-[11px] text-slate-400 sm:inline">Ctrl+Enter để lưu</span>
            <button
              type="button"
              onClick={handleSave}
              disabled={!content.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-600 active:scale-[0.98] disabled:bg-slate-200 disabled:text-slate-400"
            >
              <PaperPlaneTilt size={14} weight="fill" />
              <span>Lưu ghi chú nhanh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab('raw')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            tab === 'raw' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Chờ AI sắp xếp ({rawNotes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('processed')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            tab === 'processed' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Đã chuyển thành Task ({processedNotes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('all')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            tab === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Tất cả ({visibleNotes.length})
        </button>
      </div>

      {/* Notes Feed */}
      <div className="space-y-2.5">
        {filtered.map((note) => {
          const suggested = note.suggestedTypeId ? typeMap.get(note.suggestedTypeId) : undefined;
          const stColor = suggested ? TYPE_COLOR_STYLES[suggested.color] : null;
          return (
            <div
              key={note.id}
              className="rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-slate-300"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {note.status === 'raw' ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 border border-amber-200">
                      <NotePencil size={12} weight="fill" />
                      Chờ xử lý
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 border border-emerald-200">
                      <CheckCircle size={12} weight="fill" />
                      Đã chuyển thành Task
                    </span>
                  )}

                  {note.source && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
                      {SOURCE_META[note.source]?.label}
                    </span>
                  )}

                  {suggested && stColor && (
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-medium ${stColor.bgSoft} ${stColor.text} ${stColor.border}`}
                    >
                      <TypeIcon icon={suggested.icon} size={11} weight="fill" />
                      {suggested.shortName}
                    </span>
                  )}
                  <span className="font-mono text-slate-400">{formatDateTimeVN(note.createdAt)}</span>
                </div>

                <div className="flex items-center gap-1">
                  {note.status === 'raw' && (
                    <button
                      type="button"
                      onClick={() => onConvertNoteToTask(note)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-blue-600 hover:border-blue-600 hover:text-white transition"
                    >
                      <span>Tạo Task ngay</span>
                      <ArrowRight size={11} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteNote(note.id)}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Xóa ghi chú"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
                {note.content}
              </p>

              {note.aiSummary && (
                <div className="mt-2 rounded-lg bg-blue-50/70 px-3 py-2 text-xs text-blue-900 border border-blue-100">
                  <span className="font-semibold">Antigravity đã xử lý:</span> {note.aiSummary}
                </div>
              )}

              {note.linkedTaskIds.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {note.linkedTaskIds.map((tid) => {
                    const linked = taskMap.get(tid);
                    if (!linked) return null;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => onOpenTask(linked)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
                      >
                        <ArrowRight size={12} />
                        <span className="max-w-[260px] truncate">{linked.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              {tab === 'raw' ? 'Hộp ghi chú đang sạch sẽ' : 'Chưa có ghi chú nào ở mục này'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Khi cần ghi nhanh lúc đang nghe điện thoại hoặc đọc Zalo, cứ gõ vào ô phía trên rồi để Antigravity dọn dẹp sau.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
