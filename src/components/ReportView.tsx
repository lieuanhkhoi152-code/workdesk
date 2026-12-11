import { Check, Copy, FileText } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { TYPE_COLOR_STYLES } from '../config/taskTypes';
import { generateReportText, type ReportRange } from '../lib/report';
import type { TaskItem, TaskTypeConfig } from '../types';
import { TypeIcon } from './TypeIcon';

interface Props {
  tasks: TaskItem[];
  taskTypes: TaskTypeConfig[];
}

export function ReportView({ tasks, taskTypes }: Props) {
  const [range, setRange] = useState<ReportRange>('today');
  const [copied, setCopied] = useState(false);

  const activeTasks = useMemo(() => tasks.filter((t) => !t.deletedAt), [tasks]);
  const reportText = useMemo(
    () => generateReportText(activeTasks, taskTypes, range),
    [activeTasks, taskTypes, range]
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(reportText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const tabs: Array<{ id: ReportRange; label: string }> = [
    { id: 'today', label: 'Báo cáo hôm nay' },
    { id: 'by_type', label: 'Đang mở theo loại việc' },
    { id: 'waiting', label: 'Việc đang chờ phản hồi' },
    { id: 'week', label: 'Tổng hợp tuần' },
  ];

  return (
    <div className="space-y-5">
      {/* Breakdown by Type */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {taskTypes.map((tt) => {
          const allOfType = activeTasks.filter((t) => t.typeId === tt.id);
          const openCount = allOfType.filter((t) => t.status !== 'done').length;
          const doneCount = allOfType.filter((t) => t.status === 'done').length;
          const color = TYPE_COLOR_STYLES[tt.color] || TYPE_COLOR_STYLES.slate;
          return (
            <div
              key={tt.id}
              className="rounded-xl border border-slate-200 bg-white p-3"
            >
              <div className="flex items-center gap-1.5">
                <span className={`flex h-6 w-6 items-center justify-center rounded-md ${color.bgSoft} ${color.text}`}>
                  <TypeIcon icon={tt.icon} size={14} weight="fill" />
                </span>
                <span className="truncate text-xs font-semibold text-slate-700">{tt.shortName}</span>
              </div>
              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="font-mono text-xl font-bold text-slate-900">{openCount}</span>
                <span className="text-[11px] text-emerald-700 font-medium">{doneCount} xong</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Report Generator Card */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRange(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  range === t.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 active:scale-[0.98]"
          >
            {copied ? <Check size={14} weight="bold" /> : <Copy size={14} />}
            <span>{copied ? 'Đã copy báo cáo!' : 'Copy gửi Zalo / Email'}</span>
          </button>
        </div>

        <div className="p-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <FileText size={14} />
            <span>Bản xem trước (bạn có thể copy hoặc chỉnh sửa trực tiếp trước khi gửi):</span>
          </div>
          <pre className="max-h-[480px] overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
            {reportText}
          </pre>
        </div>
      </div>
    </div>
  );
}
