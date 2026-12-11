import { DEFAULT_TASK_TYPES } from '../config/taskTypes';
import type { QuickNote, TaskItem, TaskLog, TaskTypeConfig, WorkDeskData } from '../types';

function ts(iso?: string | null): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function mergeLogs(a: TaskLog[] = [], b: TaskLog[] = []): TaskLog[] {
  const map = new Map<string, TaskLog>();
  for (const log of [...a, ...b]) {
    if (!map.has(log.id)) {
      map.set(log.id, log);
    }
  }
  return Array.from(map.values()).sort((x, y) => ts(x.at) - ts(y.at));
}

function mergeTask(local: TaskItem, remote: TaskItem): TaskItem {
  const winner = ts(local.updatedAt) >= ts(remote.updatedAt) ? local : remote;
  const other = winner === local ? remote : local;
  return {
    ...winner,
    logs: mergeLogs(winner.logs, other.logs),
  };
}

function mergeNote(local: QuickNote, remote: QuickNote): QuickNote {
  const winner = ts(local.updatedAt) >= ts(remote.updatedAt) ? local : remote;
  const other = winner === local ? remote : local;
  const linked = Array.from(new Set([...(winner.linkedTaskIds || []), ...(other.linkedTaskIds || [])]));
  return {
    ...winner,
    linkedTaskIds: linked,
  };
}

export function ensureSystemTypes(types: TaskTypeConfig[]): TaskTypeConfig[] {
  const map = new Map<string, TaskTypeConfig>();
  for (const def of DEFAULT_TASK_TYPES) {
    map.set(def.id, def);
  }
  for (const t of types) {
    const existing = map.get(t.id);
    if (!existing || ts(t.updatedAt) >= ts(existing.updatedAt)) {
      map.set(t.id, t);
    }
  }
  return Array.from(map.values());
}

export function mergeWorkDeskData(local: WorkDeskData, remote: WorkDeskData): WorkDeskData {
  const taskMap = new Map<string, TaskItem>();
  for (const t of remote.tasks || []) taskMap.set(t.id, t);
  for (const t of local.tasks || []) {
    const r = taskMap.get(t.id);
    taskMap.set(t.id, r ? mergeTask(t, r) : t);
  }

  const noteMap = new Map<string, QuickNote>();
  for (const n of remote.notes || []) noteMap.set(n.id, n);
  for (const n of local.notes || []) {
    const r = noteMap.get(n.id);
    noteMap.set(n.id, r ? mergeNote(n, r) : n);
  }

  const typeMap = new Map<string, TaskTypeConfig>();
  for (const tt of ensureSystemTypes(remote.taskTypes || [])) typeMap.set(tt.id, tt);
  for (const tt of ensureSystemTypes(local.taskTypes || [])) {
    const r = typeMap.get(tt.id);
    if (!r || ts(tt.updatedAt) >= ts(r.updatedAt)) {
      typeMap.set(tt.id, tt);
    }
  }

  const latestMod =
    ts(local.meta?.lastModifiedAt) >= ts(remote.meta?.lastModifiedAt)
      ? local.meta?.lastModifiedAt
      : remote.meta?.lastModifiedAt;

  return {
    schemaVersion: 1,
    tasks: Array.from(taskMap.values()),
    notes: Array.from(noteMap.values()),
    taskTypes: Array.from(typeMap.values()),
    meta: {
      lastModifiedAt: latestMod || new Date().toISOString(),
      lastSyncedBy: local.meta?.lastSyncedBy || remote.meta?.lastSyncedBy,
    },
  };
}

export function dataDigest(data: WorkDeskData): string {
  const tasks = [...data.tasks].sort((a, b) => a.id.localeCompare(b.id));
  const notes = [...data.notes].sort((a, b) => a.id.localeCompare(b.id));
  const types = [...data.taskTypes].sort((a, b) => a.id.localeCompare(b.id));
  return JSON.stringify({ tasks, notes, types });
}
