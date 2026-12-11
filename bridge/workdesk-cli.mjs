#!/usr/bin/env node
/**
 * WorkDesk CLI Bridge — Two-way sync between Antigravity AI and WorkDesk PWA (Private GitHub Gist).
 * Uses `gh auth token` at runtime (no secrets stored on disk).
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const GIST_FILENAME = 'workdesk-data.json';

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function nowISO() {
  return new Date().toISOString();
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getToken() {
  if (process.env.WORKDESK_GH_TOKEN) return process.env.WORKDESK_GH_TOKEN.trim();
  try {
    return execSync('gh auth token', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    throw new Error('Could not obtain GitHub token from `gh auth token`. Run `gh auth login` first.');
  }
}

function loadConfig() {
  if (!fs.existsSync(CONFIG_PATH)) return null;
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
}

function saveConfig(cfg) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf8');
}

function ts(iso) {
  if (!iso) return 0;
  const p = Date.parse(iso);
  return Number.isNaN(p) ? 0 : p;
}

function mergeLogs(a = [], b = []) {
  const map = new Map();
  for (const log of [...a, ...b]) {
    if (!map.has(log.id)) map.set(log.id, log);
  }
  return Array.from(map.values()).sort((x, y) => ts(x.at) - ts(y.at));
}

function mergeData(local, remote) {
  const taskMap = new Map();
  for (const t of remote.tasks || []) taskMap.set(t.id, t);
  for (const t of local.tasks || []) {
    const r = taskMap.get(t.id);
    if (!r) {
      taskMap.set(t.id, t);
    } else {
      const winner = ts(t.updatedAt) >= ts(r.updatedAt) ? t : r;
      const other = winner === t ? r : t;
      taskMap.set(t.id, { ...winner, logs: mergeLogs(winner.logs, other.logs) });
    }
  }

  const noteMap = new Map();
  for (const n of remote.notes || []) noteMap.set(n.id, n);
  for (const n of local.notes || []) {
    const r = noteMap.get(n.id);
    if (!r) {
      noteMap.set(n.id, n);
    } else {
      const winner = ts(n.updatedAt) >= ts(r.updatedAt) ? n : r;
      const other = winner === n ? r : n;
      noteMap.set(n.id, {
        ...winner,
        linkedTaskIds: Array.from(new Set([...(winner.linkedTaskIds || []), ...(other.linkedTaskIds || [])])),
      });
    }
  }

  const typeMap = new Map();
  for (const tt of remote.taskTypes || []) typeMap.set(tt.id, tt);
  for (const tt of local.taskTypes || []) {
    const r = typeMap.get(tt.id);
    if (!r || ts(tt.updatedAt) >= ts(r.updatedAt)) typeMap.set(tt.id, tt);
  }

  return {
    schemaVersion: 1,
    tasks: Array.from(taskMap.values()),
    notes: Array.from(noteMap.values()),
    taskTypes: Array.from(typeMap.values()),
    meta: {
      lastModifiedAt: nowISO(),
      lastSyncedBy: 'Antigravity AI',
    },
  };
}

async function fetchData(gistId, token) {
  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!res.ok) throw new Error(`GitHub Gist fetch failed: HTTP ${res.status}`);
  const gist = await res.json();
  const file = gist.files?.[GIST_FILENAME];
  if (!file) {
    return { schemaVersion: 1, tasks: [], notes: [], taskTypes: [], meta: { lastModifiedAt: nowISO() } };
  }
  let content = file.content || '';
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url, { headers: { Authorization: `Bearer ${token}` } });
    if (rawRes.ok) content = await rawRes.text();
  }
  const parsed = content.trim() ? JSON.parse(content) : {};
  return {
    schemaVersion: 1,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    taskTypes: Array.isArray(parsed.taskTypes) ? parsed.taskTypes : [],
    meta: parsed.meta || { lastModifiedAt: nowISO() },
  };
}

async function pushData(gistId, token, data) {
  const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(
            {
              ...data,
              meta: { lastModifiedAt: nowISO(), lastSyncedBy: 'Antigravity AI' },
            },
            null,
            2
          ),
        },
      },
    }),
  });
  if (!res.ok) throw new Error(`GitHub Gist push failed: HTTP ${res.status}`);
}

async function createGist(token) {
  const initial = {
    schemaVersion: 1,
    tasks: [],
    notes: [],
    taskTypes: [],
    meta: { lastModifiedAt: nowISO(), lastSyncedBy: 'Antigravity AI' },
  };
  const res = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      description: 'WorkDesk — Private Task & Notes Sync Database (Antigravity Connected)',
      public: false,
      files: {
        [GIST_FILENAME]: { content: JSON.stringify(initial, null, 2) },
      },
    }),
  });
  if (!res.ok) throw new Error(`Create Gist failed: HTTP ${res.status}`);
  const json = await res.json();
  return json.id;
}

function normalizeTaskInput(input) {
  const now = nowISO();
  return {
    id: input.id || uid('task'),
    title: String(input.title || 'Công việc mới').trim(),
    typeId: input.typeId || 'general',
    status: input.status || 'todo',
    priority: input.priority || 'normal',
    dueDate: input.dueDate ?? '',
    dueTime: input.dueTime ?? '',
    source: input.source || 'ai',
    tags: Array.isArray(input.tags) ? input.tags : [],
    description: input.description || '',
    details: input.details && typeof input.details === 'object' ? input.details : {},
    customFields: Array.isArray(input.customFields)
      ? input.customFields.map((c) => ({ id: c.id || uid('cf'), label: c.label, value: c.value }))
      : [],
    subtasks: Array.isArray(input.subtasks)
      ? input.subtasks.map((s) =>
          typeof s === 'string'
            ? { id: uid('sub'), title: s, done: false }
            : { id: s.id || uid('sub'), title: s.title, done: !!s.done }
        )
      : [],
    logs: Array.isArray(input.logs)
      ? input.logs.map((l) =>
          typeof l === 'string'
            ? { id: uid('log'), at: now, author: 'ai', text: l }
            : { id: l.id || uid('log'), at: l.at || now, author: l.author || 'ai', text: l.text }
        )
      : [],
    links: Array.isArray(input.links)
      ? input.links.map((l) => ({ id: l.id || uid('lnk'), label: l.label || l.url, url: l.url }))
      : [],
    pinned: !!input.pinned,
    createdBy: input.createdBy || 'ai',
    createdAt: input.createdAt || now,
    updatedAt: now,
    completedAt: input.status === 'done' ? now : null,
    deletedAt: null,
  };
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i++;
      }
    } else {
      args._.push(a);
    }
  }
  return args;
}

function encodeBase64Url(str) {
  return Buffer.from(str, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0] || 'summary';
  const token = getToken();

  if (cmd === 'init') {
    let cfg = loadConfig();
    if (args['gist-id']) {
      cfg = { gistId: args['gist-id'], appUrl: args['app-url'] || cfg?.appUrl || '' };
      saveConfig(cfg);
      console.log(JSON.stringify({ ok: true, action: 'linked', gistId: cfg.gistId, appUrl: cfg.appUrl }));
      return;
    }
    if (cfg?.gistId && !args.force) {
      if (args['app-url']) {
        cfg.appUrl = args['app-url'];
        saveConfig(cfg);
      }
      console.log(JSON.stringify({ ok: true, action: 'existing', gistId: cfg.gistId, appUrl: cfg.appUrl }));
      return;
    }
    const gistId = await createGist(token);
    cfg = { gistId, appUrl: args['app-url'] || '' };
    saveConfig(cfg);
    console.log(JSON.stringify({ ok: true, action: 'created', gistId, appUrl: cfg.appUrl }));
    return;
  }

  const cfg = loadConfig();
  if (!cfg?.gistId) {
    throw new Error('WorkDesk bridge not initialized. Run `node bridge/workdesk-cli.mjs init` first.');
  }

  if (cmd === 'open-paired') {
    const appUrl = args['app-url'] || cfg.appUrl;
    if (!appUrl) throw new Error('Missing --app-url or config.appUrl');
    const payload = encodeBase64Url(JSON.stringify({ g: cfg.gistId, t: token }));
    const pairUrl = `${appUrl.replace(/#.*$/, '')}#pair=${payload}`;
    if (process.platform === 'win32') {
      execSync(`start "" "${pairUrl}"`, { shell: 'cmd.exe' });
    } else if (process.platform === 'darwin') {
      execSync(`open "${pairUrl}"`);
    } else {
      execSync(`xdg-open "${pairUrl}"`);
    }
    console.log('Opened paired WorkDesk app in your default browser (token kept local, never printed).');
    return;
  }

  const data = await fetchData(cfg.gistId, token);
  const activeTasks = data.tasks.filter((t) => !t.deletedAt);
  const activeNotes = data.notes.filter((n) => !n.deletedAt);

  if (cmd === 'summary') {
    const today = todayISO();
    const open = activeTasks.filter((t) => t.status !== 'done');
    const overdue = open.filter((t) => t.dueDate && t.dueDate < today);
    const dueToday = open.filter((t) => t.dueDate === today);
    const rawNotes = activeNotes.filter((n) => n.status === 'raw');

    console.log(
      JSON.stringify(
        {
          today,
          gistId: cfg.gistId,
          counts: {
            openTasks: open.length,
            overdue: overdue.length,
            dueToday: dueToday.length,
            waiting: open.filter((t) => t.status === 'waiting').length,
            rawNotes: rawNotes.length,
          },
          rawNotes: rawNotes.map((n) => ({
            id: n.id,
            createdAt: n.createdAt,
            source: n.source,
            suggestedTypeId: n.suggestedTypeId,
            content: n.content,
          })),
          openTasks: open.map((t) => ({
            id: t.id,
            title: t.title,
            typeId: t.typeId,
            status: t.status,
            priority: t.priority,
            dueDate: t.dueDate,
            dueTime: t.dueTime,
            source: t.source,
            details: t.details,
            tags: t.tags,
            subtasksCount: `${t.subtasks.filter((s) => s.done).length}/${t.subtasks.length}`,
            latestLog: t.logs.length ? t.logs[t.logs.length - 1] : null,
          })),
        },
        null,
        2
      )
    );
    return;
  }

  if (cmd === 'inbox') {
    const rawNotes = activeNotes.filter((n) => n.status === 'raw');
    console.log(JSON.stringify(rawNotes, null, 2));
    return;
  }

  if (cmd === 'list') {
    let list = activeTasks;
    if (args.type) list = list.filter((t) => t.typeId === args.type);
    if (args.status) list = list.filter((t) => t.status === args.status);
    if (args.search) {
      const q = String(args.search).toLowerCase();
      list = list.filter((t) => JSON.stringify(t).toLowerCase().includes(q));
    }
    console.log(JSON.stringify(list, null, 2));
    return;
  }

  if (cmd === 'add-task') {
    const raw = args.file ? fs.readFileSync(args.file, 'utf8') : args.json;
    if (!raw) throw new Error('Provide --json <json> or --file <path>');
    const parsed = JSON.parse(raw);
    const items = Array.isArray(parsed) ? parsed : [parsed];
    const created = items.map(normalizeTaskInput);
    const updated = mergeData({ ...data, tasks: [...created, ...data.tasks] }, data);
    await pushData(cfg.gistId, token, updated);
    console.log(JSON.stringify({ ok: true, createdIds: created.map((c) => c.id), count: created.length }));
    return;
  }

  if (cmd === 'update-task') {
    if (!args.id) throw new Error('Missing --id');
    const raw = args.file ? fs.readFileSync(args.file, 'utf8') : args.json;
    if (!raw) throw new Error('Provide --json or --file');
    const patch = JSON.parse(raw);
    const now = nowISO();
    const existing = data.tasks.find((t) => t.id === args.id);
    if (!existing) throw new Error(`Task not found: ${args.id}`);
    const nextStatus = patch.status ?? existing.status;
    const nextTask = {
      ...existing,
      ...patch,
      details: patch.details ? { ...existing.details, ...patch.details } : existing.details,
      completedAt: patch.status !== undefined ? (nextStatus === 'done' ? now : null) : existing.completedAt,
      updatedAt: now,
    };
    const localNext = { ...data, tasks: data.tasks.map((t) => (t.id === args.id ? nextTask : t)) };
    const latestRemote = await fetchData(cfg.gistId, token);
    await pushData(cfg.gistId, token, mergeData(localNext, latestRemote));
    console.log(JSON.stringify({ ok: true, updatedId: args.id }));
    return;
  }

  if (cmd === 'add-log') {
    if (!args.id || !args.text) throw new Error('Missing --id and --text');
    const now = nowISO();
    const existing = data.tasks.find((t) => t.id === args.id);
    if (!existing) throw new Error(`Task not found: ${args.id}`);
    const log = { id: uid('log'), at: now, author: 'ai', text: String(args.text) };
    const nextTask = { ...existing, logs: [...existing.logs, log], updatedAt: now };
    const localNext = { ...data, tasks: data.tasks.map((t) => (t.id === args.id ? nextTask : t)) };
    const latestRemote = await fetchData(cfg.gistId, token);
    await pushData(cfg.gistId, token, mergeData(localNext, latestRemote));
    console.log(JSON.stringify({ ok: true, taskId: args.id, logId: log.id }));
    return;
  }

  if (cmd === 'batch') {
    if (!args.file) throw new Error('Provide --file <path-to-batch-json>');
    const spec = JSON.parse(fs.readFileSync(args.file, 'utf8'));
    const now = nowISO();
    let tasks = [...data.tasks];
    let notes = [...data.notes];
    const createdIds = [];
    const updatedIds = [];

    for (const item of spec.createTasks || []) {
      const t = normalizeTaskInput(item);
      tasks = [t, ...tasks];
      createdIds.push(t.id);
      if (item.fromNoteId) {
        notes = notes.map((n) =>
          n.id === item.fromNoteId
            ? {
                ...n,
                status: 'processed',
                linkedTaskIds: Array.from(new Set([...(n.linkedTaskIds || []), t.id])),
                aiSummary: item.noteSummary || n.aiSummary || `Đã tạo task: ${t.title}`,
                updatedAt: now,
              }
            : n
        );
      }
    }

    for (const upd of spec.updateTasks || []) {
      tasks = tasks.map((t) => {
        if (t.id !== upd.id) return t;
        updatedIds.push(t.id);
        const nextStatus = upd.status ?? t.status;
        return {
          ...t,
          ...upd,
          details: upd.details ? { ...t.details, ...upd.details } : t.details,
          completedAt: upd.status !== undefined ? (nextStatus === 'done' ? now : null) : t.completedAt,
          updatedAt: now,
        };
      });
    }

    for (const logOp of spec.addLogs || []) {
      const log = { id: uid('log'), at: now, author: 'ai', text: logOp.text };
      tasks = tasks.map((t) =>
        t.id === logOp.taskId ? { ...t, logs: [...t.logs, log], updatedAt: now } : t
      );
    }

    for (const proc of spec.processNotes || []) {
      notes = notes.map((n) =>
        n.id === proc.noteId
          ? {
              ...n,
              status: proc.status || 'processed',
              aiSummary: proc.aiSummary || n.aiSummary,
              linkedTaskIds: Array.from(new Set([...(n.linkedTaskIds || []), ...(proc.linkedTaskIds || [])])),
              updatedAt: now,
            }
          : n
      );
    }

    const latestRemote = await fetchData(cfg.gistId, token);
    const merged = mergeData({ ...data, tasks, notes }, latestRemote);
    await pushData(cfg.gistId, token, merged);
    console.log(JSON.stringify({ ok: true, createdIds, updatedIds }));
    return;
  }

  throw new Error(`Unknown command: ${cmd}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
