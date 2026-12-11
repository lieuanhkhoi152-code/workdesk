import { DEFAULT_TASK_TYPES } from '../config/taskTypes';
import type { SyncConfig, WorkDeskData } from '../types';
import { dataDigest, ensureSystemTypes, mergeWorkDeskData } from './merge';

export const GIST_FILENAME = 'workdesk-data.json';
const STORAGE_DATA_KEY = 'workdesk_data_v1';
const STORAGE_SYNC_KEY = 'workdesk_sync_v1';

export function createEmptyData(): WorkDeskData {
  return {
    schemaVersion: 1,
    tasks: [],
    notes: [],
    taskTypes: DEFAULT_TASK_TYPES,
    meta: {
      lastModifiedAt: new Date().toISOString(),
    },
  };
}

export function loadLocalData(): WorkDeskData {
  try {
    const raw = localStorage.getItem(STORAGE_DATA_KEY);
    if (!raw) return createEmptyData();
    const parsed = JSON.parse(raw) as WorkDeskData;
    return {
      schemaVersion: 1,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      taskTypes: ensureSystemTypes(Array.isArray(parsed.taskTypes) ? parsed.taskTypes : []),
      meta: parsed.meta || { lastModifiedAt: new Date().toISOString() },
    };
  } catch {
    return createEmptyData();
  }
}

export function saveLocalData(data: WorkDeskData): void {
  try {
    localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadSyncConfig(): SyncConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_SYNC_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SyncConfig>;
    if (!parsed.gistId || !parsed.token) return null;
    return {
      gistId: parsed.gistId.trim(),
      token: parsed.token.trim(),
      autoSync: parsed.autoSync !== false,
      deviceName: parsed.deviceName || detectDeviceName(),
    };
  } catch {
    return null;
  }
}

export function saveSyncConfig(config: SyncConfig | null): void {
  if (!config) {
    localStorage.removeItem(STORAGE_SYNC_KEY);
    return;
  }
  localStorage.setItem(STORAGE_SYNC_KEY, JSON.stringify(config));
}

export function detectDeviceName(): string {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iPhone';
  if (/Android/i.test(ua)) return 'Android';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Mac/i.test(ua)) return 'Mac';
  return 'Web Browser';
}

function encodeBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(str: string): string {
  const norm = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function buildPairingUrl(config: SyncConfig): string {
  const payload = encodeBase64Url(JSON.stringify({ g: config.gistId, t: config.token }));
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#pair=${payload}`;
}

export function consumePairingHash(): SyncConfig | null {
  const hash = window.location.hash || '';
  const match = hash.match(/pair=([A-Za-z0-9_-]+)/);
  if (!match) return null;
  try {
    const decoded = JSON.parse(decodeBase64Url(match[1])) as { g?: string; t?: string };
    // Immediately scrub secret fragment from URL bar & history
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    if (decoded.g && decoded.t) {
      const cfg: SyncConfig = {
        gistId: decoded.g.trim(),
        token: decoded.t.trim(),
        autoSync: true,
        deviceName: detectDeviceName(),
      };
      saveSyncConfig(cfg);
      return cfg;
    }
  } catch {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  return null;
}

export async function fetchGistData(config: SyncConfig): Promise<WorkDeskData> {
  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(config.gistId)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${config.token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error('Token GitHub không hợp lệ hoặc hết quyền truy cập Gist.');
    }
    if (res.status === 404) {
      throw new Error('Không tìm thấy Gist ID này.');
    }
    throw new Error(`Lỗi kết nối đám mây (HTTP ${res.status}).`);
  }

  const gist = (await res.json()) as {
    files?: Record<string, { content?: string; truncated?: boolean; raw_url?: string }>;
  };

  const file = gist.files?.[GIST_FILENAME];
  if (!file) {
    return createEmptyData();
  }

  let rawContent = file.content || '';
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url, {
      headers: { Authorization: `Bearer ${config.token}` },
      cache: 'no-store',
    });
    if (rawRes.ok) {
      rawContent = await rawRes.text();
    }
  }

  if (!rawContent.trim()) return createEmptyData();
  const parsed = JSON.parse(rawContent) as WorkDeskData;
  return {
    schemaVersion: 1,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    taskTypes: ensureSystemTypes(Array.isArray(parsed.taskTypes) ? parsed.taskTypes : []),
    meta: parsed.meta || { lastModifiedAt: new Date().toISOString() },
  };
}

export async function pushGistData(config: SyncConfig, data: WorkDeskData): Promise<void> {
  const payload: WorkDeskData = {
    ...data,
    meta: {
      lastModifiedAt: new Date().toISOString(),
      lastSyncedBy: config.deviceName,
    },
  };

  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(config.gistId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${config.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(payload, null, 2),
        },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Không thể lưu lên đám mây (HTTP ${res.status}).`);
  }
}

export async function createPrivateGist(token: string, initialData: WorkDeskData): Promise<string> {
  const res = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      description: 'WorkDesk — Private Task & Notes Sync Database (Antigravity Connected)',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(initialData, null, 2),
        },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Không thể tạo kho dữ liệu mới (HTTP ${res.status}). Kiểm tra quyền 'gist' của token.`);
  }

  const json = (await res.json()) as { id: string };
  return json.id;
}

export async function syncWithCloud(
  config: SyncConfig,
  localData: WorkDeskData
): Promise<{ merged: WorkDeskData; pushed: boolean; pulledChanges: boolean }> {
  const remoteData = await fetchGistData(config);
  const merged = mergeWorkDeskData(localData, remoteData);

  const localHash = dataDigest(localData);
  const remoteHash = dataDigest(remoteData);
  const mergedHash = dataDigest(merged);

  const pulledChanges = mergedHash !== localHash;
  const needPush = mergedHash !== remoteHash;

  if (needPush) {
    await pushGistData(config, merged);
  }

  saveLocalData(merged);
  return { merged, pushed: needPush, pulledChanges };
}
