import { PRIORITY_META, STATUS_META } from '../config/taskTypes';
import type { TaskItem, TaskTypeConfig } from '../types';
import { diffDaysFromToday, formatCurrencyDisplay, formatShortDate, formatTodayHeading } from './dateUtils';

export type ReportRange = 'today' | 'week' | 'waiting' | 'by_type';

function taskSummaryLine(task: TaskItem, typeCfg?: TaskTypeConfig): string {
  const parts: string[] = [];
  if (typeCfg) {
    for (const f of typeCfg.fields) {
      const val = task.details[f.key]?.trim();
      if (val && f.showInCard) {
        parts.push(f.type === 'currency' ? formatCurrencyDisplay(val) : val);
      }
    }
  }
  const detailStr = parts.length > 0 ? ` (${parts.slice(0, 3).join(' · ')})` : '';
  const dueStr = task.dueDate ? ` [Hạn: ${formatShortDate(task.dueDate)}]` : '';
  const latestLog = task.logs.length > 0 ? ` — Cập nhật: ${task.logs[task.logs.length - 1].text}` : '';
  return `- [${STATUS_META[task.status].short}] ${task.title}${detailStr}${dueStr}${latestLog}`;
}

export function generateReportText(
  tasks: TaskItem[],
  types: TaskTypeConfig[],
  range: ReportRange
): string {
  const active = tasks.filter((t) => !t.deletedAt);
  const typeMap = new Map(types.map((t) => [t.id, t]));
  const headerDate = formatTodayHeading();

  if (range === 'today') {
    const doneToday = active.filter((t) => {
      if (t.status !== 'done') return false;
      const compDate = (t.completedAt || t.updatedAt || '').slice(0, 10);
      return diffDaysFromToday(compDate) === 0;
    });
    const inProgress = active.filter((t) => t.status === 'in_progress');
    const overdueOrToday = active.filter((t) => {
      if (t.status === 'done') return false;
      const d = diffDaysFromToday(t.dueDate);
      return (d !== null && d <= 0) || t.priority === 'urgent';
    });
    const waiting = active.filter((t) => t.status === 'waiting');

    const lines: string[] = [
      `BÁO CÁO CÔNG VIỆC — ${headerDate}`,
      '',
      `1. ĐÃ HOÀN THÀNH HÔM NAY (${doneToday.length}):`,
      ...(doneToday.length ? doneToday.map((t) => taskSummaryLine(t, typeMap.get(t.typeId))) : ['- Chưa có việc hoàn thành hôm nay']),
      '',
      `2. ĐANG XỬ LÝ (${inProgress.length}):`,
      ...(inProgress.length ? inProgress.map((t) => taskSummaryLine(t, typeMap.get(t.typeId))) : ['- Không có']),
      '',
      `3. VIỆC GẤP / ĐẾN HẠN (${overdueOrToday.length}):`,
      ...(overdueOrToday.length
        ? overdueOrToday.map((t) => taskSummaryLine(t, typeMap.get(t.typeId)))
        : ['- Không có việc tồn gấp']),
      '',
      `4. ĐANG CHỜ PHẢN HỒI (${waiting.length}):`,
      ...(waiting.length ? waiting.map((t) => taskSummaryLine(t, typeMap.get(t.typeId))) : ['- Không có']),
    ];
    return lines.join('\n');
  }

  if (range === 'waiting') {
    const waiting = active
      .filter((t) => t.status === 'waiting' || t.typeId === 'followup')
      .filter((t) => t.status !== 'done');
    const lines = [
      `DANH SÁCH VIỆC ĐANG CHỜ PHẢN HỒI / FOLLOW-UP — ${headerDate}`,
      `Tổng cộng: ${waiting.length} đầu việc`,
      '',
      ...(waiting.length
        ? waiting.map((t) => taskSummaryLine(t, typeMap.get(t.typeId)))
        : ['- Hiện không có việc nào đang chờ phản hồi.']),
    ];
    return lines.join('\n');
  }

  if (range === 'by_type') {
    const open = active.filter((t) => t.status !== 'done');
    const lines: string[] = [
      `TỔNG HỢP CÔNG VIỆC ĐANG MỞ THEO PHÂN LOẠI — ${headerDate}`,
      `Tổng cộng: ${open.length} việc đang xử lý`,
      '',
    ];
    for (const tt of types.filter((x) => !x.deletedAt)) {
      const group = open
        .filter((t) => t.typeId === tt.id)
        .sort((a, b) => PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank);
      if (group.length === 0) continue;
      lines.push(`▸ ${tt.name.toUpperCase()} (${group.length}):`);
      for (const t of group) {
        lines.push(taskSummaryLine(t, tt));
      }
      lines.push('');
    }
    return lines.join('\n').trim();
  }

  // week
  const weekTasks = active.filter((t) => {
    const d = diffDaysFromToday(t.dueDate);
    if (t.status === 'done') {
      const compDate = (t.completedAt || t.updatedAt || '').slice(0, 10);
      const cd = diffDaysFromToday(compDate);
      return cd !== null && cd >= -6 && cd <= 0;
    }
    return d === null || d <= 7;
  });

  const doneWeek = weekTasks.filter((t) => t.status === 'done');
  const openWeek = weekTasks.filter((t) => t.status !== 'done');

  return [
    `TỔNG HỢP CÔNG VIỆC TUẦN — ${headerDate}`,
    '',
    `✓ Đã hoàn thành trong 7 ngày qua (${doneWeek.length}):`,
    ...(doneWeek.length ? doneWeek.map((t) => taskSummaryLine(t, typeMap.get(t.typeId))) : ['- Chưa có']),
    '',
    `▸ Đang triển khai & Kế hoạch 7 ngày tới (${openWeek.length}):`,
    ...(openWeek.length ? openWeek.map((t) => taskSummaryLine(t, typeMap.get(t.typeId))) : ['- Không có']),
  ].join('\n');
}
