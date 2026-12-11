export function uid(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function diffDaysFromToday(dateStr?: string): number | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

export function formatDueBadge(
  dateStr?: string,
  dueTime?: string,
  isDone?: boolean
): { label: string; tone: 'overdue' | 'today' | 'soon' | 'normal' | 'done' } | null {
  if (!dateStr) return null;
  const diff = diffDaysFromToday(dateStr);
  const timeSuffix = dueTime ? ` ${dueTime}` : '';
  if (isDone) {
    return { label: `${formatShortDate(dateStr)}${timeSuffix}`, tone: 'done' };
  }
  if (diff === null) return { label: dateStr, tone: 'normal' };
  if (diff < 0) {
    return {
      label: diff === -1 ? 'Trễ 1 ngày' : `Trễ ${Math.abs(diff)} ngày`,
      tone: 'overdue',
    };
  }
  if (diff === 0) return { label: `Hôm nay${timeSuffix}`, tone: 'today' };
  if (diff === 1) return { label: `Ngày mai${timeSuffix}`, tone: 'soon' };
  if (diff <= 3) return { label: `Còn ${diff} ngày (${formatShortDate(dateStr)})`, tone: 'soon' };
  return { label: `${formatShortDate(dateStr)}${timeSuffix}`, tone: 'normal' };
}

export function formatDateTimeVN(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}`;
}

export function formatCurrencyDisplay(raw?: string): string {
  if (!raw) return '';
  const cleaned = raw.replace(/[^\d]/g, '');
  if (!cleaned) return raw;
  const num = Number(cleaned);
  if (Number.isNaN(num)) return raw;
  return `${num.toLocaleString('vi-VN')} đ`;
}

export function formatTodayHeading(): string {
  const now = new Date();
  const weekdays = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const wd = weekdays[now.getDay()];
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${wd}, ${dd}/${mm}/${yyyy}`;
}
