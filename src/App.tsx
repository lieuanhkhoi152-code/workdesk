import {
  ArrowsClockwise,
  CalendarCheck,
  ChartBar,
  CloudCheck,
  CloudSlash,
  Funnel,
  Kanban,
  ListBullets,
  MagnifyingGlass,
  NotePencil,
  Plus,
  Sliders,
  Sparkle,
  SquaresFour,
  Sun,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KanbanBoard } from './components/KanbanBoard';
import { QuickAddBar } from './components/QuickAddBar';
import { QuickNotesView } from './components/QuickNotesView';
import { ReportView } from './components/ReportView';
import { SyncModal } from './components/SyncModal';
import { TaskDetailDrawer } from './components/TaskDetailDrawer';
import { TaskRow } from './components/TaskRow';
import { TypeIcon } from './components/TypeIcon';
import { TypeManagerModal } from './components/TypeManagerModal';
import { PRIORITY_META, STATUS_META, TYPE_COLOR_STYLES } from './config/taskTypes';
import {
  diffDaysFromToday,
  formatCurrencyDisplay,
  formatTodayHeading,
  todayISO,
  uid,
} from './lib/dateUtils';
import { mergeWorkDeskData } from './lib/merge';
import { createSampleItems } from './lib/sampleTasks';
import {
  consumePairingHash,
  loadLocalData,
  loadSyncConfig,
  saveLocalData,
  saveSyncConfig,
  syncWithCloud,
} from './lib/sync';
import type {
  QuickNote,
  SyncConfig,
  SyncState,
  TaskItem,
  TaskPriority,
  TaskSource,
  TaskStatus,
  TaskTypeConfig,
  WorkDeskData,
} from './types';

type NavKey = 'today' | 'all' | 'notes' | 'report' | `type:${string}`;
type DisplayMode = 'list' | 'grouped' | 'kanban';
type SortMode = 'smart' | 'due' | 'priority' | 'updated';

export function App() {
  const [data, setData] = useState<WorkDeskData>(() => loadLocalData());
  const [syncConfig, setSyncConfig] = useState<SyncConfig | null>(() => {
    const paired = consumePairingHash();
    return paired || loadSyncConfig();
  });
  const [syncState, setSyncState] = useState<SyncState>(() =>
    loadSyncConfig() ? 'idle' : 'unconfigured'
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const [nav, setNav] = useState<NavKey>('today');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('list');
  const [sortMode, setSortMode] = useState<SortMode>('smart');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'open' | 'all'>('open');
  const [filterPriority, setFilterPriority] = useState<TaskPriority | 'all'>('all');
  const [showFilters, setShowFilters] = useState(false);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [mobileAddOpen, setMobileAddOpen] = useState(false);
  const [mobileAddTab, setMobileAddTab] = useState<'task' | 'note'>('task');
  const [mobileNoteText, setMobileNoteText] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const quickAddRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const dataRef = useRef(data);
  dataRef.current = data;
  const syncingRef = useRef(false);
  const dirtyRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  const commitData = useCallback((updater: (prev: WorkDeskData) => WorkDeskData) => {
    setData((prev) => {
      const next = updater(prev);
      const stamped: WorkDeskData = {
        ...next,
        meta: {
          ...next.meta,
          lastModifiedAt: new Date().toISOString(),
        },
      };
      saveLocalData(stamped);
      dirtyRef.current = true;
      return stamped;
    });
  }, []);

  const runSync = useCallback(
    async (silent = false) => {
      if (!syncConfig) {
        setSyncState('unconfigured');
        return;
      }
      if (!navigator.onLine) {
        setSyncState('offline');
        return;
      }
      if (syncingRef.current) return;

      syncingRef.current = true;
      setSyncState('syncing');
      setSyncError(null);
      try {
        const res = await syncWithCloud(syncConfig, dataRef.current);
        dirtyRef.current = false;
        setData(res.merged);
        setSyncState('synced');
        setLastSyncedAt(new Date().toISOString());
        if (!silent) {
          showToast(
            res.pulledChanges ? 'Đã đồng bộ dữ liệu mới từ đám mây' : 'Đã đồng bộ thành công'
          );
        }
      } catch (err) {
        setSyncState('error');
        setSyncError(err instanceof Error ? err.message : 'Lỗi đồng bộ đám mây');
      } finally {
        syncingRef.current = false;
      }
    },
    [syncConfig, showToast]
  );

  // Initial sync & visibility/focus sync & periodic polling (20s)
  useEffect(() => {
    if (!syncConfig) return;
    runSync(true);

    const onFocus = () => runSync(true);
    const onVisible = () => {
      if (document.visibilityState === 'visible') runSync(true);
    };
    const onOnline = () => runSync(true);
    const onOffline = () => setSyncState('offline');

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') runSync(true);
    }, 20000);

    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.clearInterval(timer);
    };
  }, [syncConfig, runSync]);

  // Debounced auto-push after local edits
  useEffect(() => {
    if (!syncConfig || !dirtyRef.current) return;
    const t = window.setTimeout(() => {
      if (dirtyRef.current) runSync(true);
    }, 1800);
    return () => window.clearTimeout(t);
  }, [data, syncConfig, runSync]);

  // Desktop keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        setSelectedTaskId(null);
        setSyncModalOpen(false);
        setTypeModalOpen(false);
        setMobileAddOpen(false);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (typing) return;
      if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (nav === 'notes' || nav === 'report') setNav('all');
        setTimeout(() => quickAddRef.current?.focus(), 30);
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setNav('notes');
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [nav]);

  // Derived data
  const activeTypes = useMemo(
    () => data.taskTypes.filter((t) => !t.deletedAt),
    [data.taskTypes]
  );
  const typeMap = useMemo(() => new Map(activeTypes.map((t) => [t.id, t])), [activeTypes]);

  const activeTasks = useMemo(
    () => data.tasks.filter((t) => !t.deletedAt),
    [data.tasks]
  );

  const rawNoteCount = useMemo(
    () => data.notes.filter((n) => !n.deletedAt && n.status === 'raw').length,
    [data.notes]
  );

  const todayStats = useMemo(() => {
    const open = activeTasks.filter((t) => t.status !== 'done');
    const overdue = open.filter((t) => {
      const d = diffDaysFromToday(t.dueDate);
      return d !== null && d < 0;
    });
    const dueToday = open.filter((t) => {
      const d = diffDaysFromToday(t.dueDate);
      const fu = diffDaysFromToday(t.details?.nextFollowUp || t.details?.nextPingDate);
      return d === 0 || fu === 0;
    });
    const urgent = open.filter((t) => t.priority === 'urgent');
    const waiting = open.filter((t) => t.status === 'waiting');
    const doneToday = activeTasks.filter((t) => {
      if (t.status !== 'done') return false;
      const cd = (t.completedAt || t.updatedAt || '').slice(0, 10);
      return diffDaysFromToday(cd) === 0;
    });
    return {
      openCount: open.length,
      overdueCount: overdue.length,
      dueTodayCount: dueToday.length,
      urgentCount: urgent.length,
      waitingCount: waiting.length,
      doneTodayCount: doneToday.length,
      focusBadge: new Set([...overdue.map((x) => x.id), ...dueToday.map((x) => x.id), ...urgent.map((x) => x.id)]).size,
    };
  }, [activeTasks]);

  const activeCategoryType = useMemo(() => {
    if (!nav.startsWith('type:')) return null;
    const id = nav.slice(5);
    return typeMap.get(id) || null;
  }, [nav, typeMap]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();

    let list = activeTasks.filter((t) => {
      if (activeCategoryType && t.typeId !== activeCategoryType.id) return false;

      if (nav === 'today') {
        const d = diffDaysFromToday(t.dueDate);
        const fu = diffDaysFromToday(t.details?.nextFollowUp || t.details?.nextPingDate);
        const isDoneToday =
          t.status === 'done' &&
          diffDaysFromToday((t.completedAt || t.updatedAt || '').slice(0, 10)) === 0;
        const isRelevant =
          t.pinned ||
          t.priority === 'urgent' ||
          t.status === 'in_progress' ||
          (d !== null && d <= 0) ||
          (fu !== null && fu <= 0) ||
          isDoneToday;
        if (!isRelevant) return false;
      }

      if (nav !== 'today') {
        if (filterStatus === 'open' && t.status === 'done') return false;
        if (filterStatus !== 'open' && filterStatus !== 'all' && t.status !== filterStatus) {
          return false;
        }
      } else {
        if (filterStatus !== 'all' && filterStatus !== 'open' && t.status !== filterStatus) {
          return false;
        }
      }

      if (filterPriority !== 'all' && t.priority !== filterPriority) return false;

      if (q) {
        const haystack = [
          t.title,
          t.description,
          ...t.tags,
          ...Object.values(t.details || {}),
          ...(t.customFields || []).map((c) => `${c.label} ${c.value}`),
          ...t.logs.map((l) => l.text),
          ...t.subtasks.map((s) => s.title),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    list = [...list].sort((a, b) => {
      // Done always goes to bottom
      if (a.status === 'done' && b.status !== 'done') return 1;
      if (a.status !== 'done' && b.status === 'done') return -1;
      // Pinned goes first
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;

      if (sortMode === 'updated') {
        return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
      }
      if (sortMode === 'priority') {
        const pr = PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank;
        if (pr !== 0) return pr;
      }
      if (sortMode === 'due' || sortMode === 'smart') {
        if (sortMode === 'smart') {
          const da = diffDaysFromToday(a.dueDate);
          const db = diffDaysFromToday(b.dueDate);
          const overA = da !== null && da < 0 ? 0 : 1;
          const overB = db !== null && db < 0 ? 0 : 1;
          if (overA !== overB) return overA - overB;
          const pr = PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank;
          if (pr !== 0) return pr;
        }
        const dueA = a.dueDate || '9999-12-31';
        const dueB = b.dueDate || '9999-12-31';
        if (dueA !== dueB) return dueA.localeCompare(dueB);
      }
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });

    return list;
  }, [activeTasks, activeCategoryType, nav, filterStatus, filterPriority, search, sortMode]);

  // Contextual KPI for active category (e.g. Sales pipeline value!)
  const categoryInsight = useMemo(() => {
    if (!activeCategoryType) return null;
    const openInType = activeTasks.filter(
      (t) => t.typeId === activeCategoryType.id && t.status !== 'done'
    );
    const currencyField = activeCategoryType.fields.find((f) => f.type === 'currency');
    let totalMoney = 0;
    if (currencyField) {
      for (const t of openInType) {
        const num = Number((t.details[currencyField.key] || '').replace(/[^\d]/g, ''));
        if (!Number.isNaN(num)) totalMoney += num;
      }
    }
    return {
      openCount: openInType.length,
      totalMoney,
      currencyLabel: currencyField?.label || '',
    };
  }, [activeCategoryType, activeTasks]);

  const selectedTask = useMemo(
    () => activeTasks.find((t) => t.id === selectedTaskId) || null,
    [activeTasks, selectedTaskId]
  );

  // Handlers
  const handleCreateTask = (payload: {
    title: string;
    typeId: string;
    priority: TaskPriority;
    dueDate: string;
    source: TaskSource;
    openAfter?: boolean;
  }) => {
    const now = new Date().toISOString();
    const newTask: TaskItem = {
      id: uid('task'),
      title: payload.title,
      typeId: payload.typeId,
      status: 'todo',
      priority: payload.priority,
      dueDate: payload.dueDate,
      source: payload.source,
      tags: [],
      description: '',
      details: {},
      customFields: [],
      subtasks: [],
      logs: [],
      links: [],
      createdBy: 'me',
      createdAt: now,
      updatedAt: now,
    };
    commitData((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
    if (payload.openAfter) {
      setSelectedTaskId(newTask.id);
    } else {
      showToast('Đã thêm công việc mới');
    }
  };

  const handleUpdateTask = (updated: TaskItem) => {
    commitData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === updated.id ? updated : t)),
    }));
  };

  const handleStatusChange = (taskId: string, status: TaskStatus) => {
    const now = new Date().toISOString();
    commitData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, status, completedAt: status === 'done' ? now : null, updatedAt: now }
          : t
      ),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    const now = new Date().toISOString();
    commitData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, deletedAt: now, updatedAt: now } : t
      ),
    }));
    showToast('Đã xóa công việc');
  };

  const handleAddNote = (content: string, source: TaskSource, suggestedTypeId?: string) => {
    const now = new Date().toISOString();
    const note: QuickNote = {
      id: uid('note'),
      content,
      source,
      suggestedTypeId,
      status: 'raw',
      linkedTaskIds: [],
      createdAt: now,
      updatedAt: now,
    };
    commitData((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
    showToast('Đã lưu vào hộp Ghi chú nhanh');
  };

  const handleConvertNoteToTask = (note: QuickNote) => {
    const now = new Date().toISOString();
    const lines = note.content.trim().split('\n');
    const title = lines[0].slice(0, 110);
    const newTask: TaskItem = {
      id: uid('task'),
      title,
      typeId: note.suggestedTypeId || 'general',
      status: 'todo',
      priority: 'normal',
      dueDate: todayISO(),
      source: note.source || 'self',
      tags: [],
      description: note.content,
      details: {},
      customFields: [],
      subtasks: [],
      logs: [],
      links: [],
      createdBy: 'me',
      createdAt: now,
      updatedAt: now,
    };
    commitData((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
      notes: prev.notes.map((n) =>
        n.id === note.id
          ? {
              ...n,
              status: 'processed',
              linkedTaskIds: [...n.linkedTaskIds, newTask.id],
              updatedAt: now,
            }
          : n
      ),
    }));
    setSelectedTaskId(newTask.id);
    showToast('Đã chuyển ghi chú thành Task');
  };

  const handleDeleteNote = (noteId: string) => {
    const now = new Date().toISOString();
    commitData((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId ? { ...n, deletedAt: now, updatedAt: now } : n
      ),
    }));
  };

  const handleSaveTaskType = (cfg: TaskTypeConfig) => {
    commitData((prev) => {
      const exists = prev.taskTypes.some((t) => t.id === cfg.id);
      return {
        ...prev,
        taskTypes: exists
          ? prev.taskTypes.map((t) => (t.id === cfg.id ? cfg : t))
          : [...prev.taskTypes, cfg],
      };
    });
    showToast('Đã lưu phân loại công việc');
  };

  const handleDeleteTaskType = (typeId: string) => {
    const now = new Date().toISOString();
    commitData((prev) => ({
      ...prev,
      taskTypes: prev.taskTypes.map((t) =>
        t.id === typeId ? { ...t, deletedAt: now, updatedAt: now } : t
      ),
    }));
    if (nav === `type:${typeId}`) setNav('all');
  };

  const handleSaveSyncConfig = (cfg: SyncConfig | null) => {
    saveSyncConfig(cfg);
    setSyncConfig(cfg);
    if (!cfg) {
      setSyncState('unconfigured');
      setSyncError(null);
      showToast('Đã ngắt kết nối đám mây');
    } else {
      showToast('Đã lưu cấu hình đồng bộ');
    }
  };

  const handleImportData = (incoming: WorkDeskData) => {
    commitData((prev) => mergeWorkDeskData(prev, incoming));
    showToast('Đã gộp dữ liệu sao lưu thành công');
  };

  const handleLoadSamples = () => {
    const { tasks, notes } = createSampleItems();
    commitData((prev) => ({
      ...prev,
      tasks: [...tasks, ...prev.tasks],
      notes: [...notes, ...prev.notes],
    }));
    showToast('Đã tạo 5 công việc mẫu đủ các loại');
  };

  const viewTitle =
    nav === 'today'
      ? 'Tập trung hôm nay'
      : nav === 'all'
        ? 'Tất cả công việc'
        : nav === 'notes'
          ? 'Ghi chú nhanh & AI Inbox'
          : nav === 'report'
            ? 'Báo cáo & Tổng hợp'
            : activeCategoryType?.name || 'Công việc';

  const defaultQuickAddType = activeCategoryType?.id || 'sales';

  const renderTaskList = () => {
    if (displayMode === 'kanban') {
      return (
        <KanbanBoard
          tasks={filteredTasks}
          taskTypes={activeTypes}
          onSelect={(t) => setSelectedTaskId(t.id)}
          onStatusChange={handleStatusChange}
        />
      );
    }

    if (displayMode === 'grouped' && !activeCategoryType) {
      const groups = activeTypes
        .map((tt) => ({
          type: tt,
          items: filteredTasks.filter((t) => t.typeId === tt.id),
        }))
        .filter((g) => g.items.length > 0);

      if (groups.length === 0) return renderEmptyTasks();

      return (
        <div className="space-y-6">
          {groups.map(({ type, items }) => {
            const st = TYPE_COLOR_STYLES[type.color] || TYPE_COLOR_STYLES.slate;
            return (
              <section key={type.id} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-md text-white ${st.bg}`}>
                      <TypeIcon icon={type.icon} size={13} weight="fill" />
                    </span>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      {type.name}
                    </h2>
                    <span className="rounded-full bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                      {items.length}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  {items.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      typeConfig={type}
                      showTypeBadge={false}
                      isSelected={selectedTaskId === task.id}
                      onSelect={(t) => setSelectedTaskId(t.id)}
                      onStatusChange={handleStatusChange}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      );
    }

    if (filteredTasks.length === 0) return renderEmptyTasks();

    // In Today view, split Overdue/Urgent vs Today/Active vs Completed Today for instant clarity
    if (nav === 'today' && !search.trim()) {
      const overdue = filteredTasks.filter((t) => {
        if (t.status === 'done') return false;
        const d = diffDaysFromToday(t.dueDate);
        return (d !== null && d < 0) || t.priority === 'urgent';
      });
      const overdueIds = new Set(overdue.map((x) => x.id));
      const activeToday = filteredTasks.filter(
        (t) => t.status !== 'done' && !overdueIds.has(t.id)
      );
      const completedToday = filteredTasks.filter((t) => t.status === 'done');

      return (
        <div className="space-y-6">
          {overdue.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center gap-1.5 px-1 text-xs font-bold uppercase tracking-wider text-rose-700">
                <WarningCircle size={15} weight="fill" />
                <span>Ưu tiên khẩn & Quá hạn ({overdue.length})</span>
              </div>
              <div className="space-y-2">
                {overdue.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    typeConfig={typeMap.get(task.typeId)}
                    isSelected={selectedTaskId === task.id}
                    onSelect={(t) => setSelectedTaskId(t.id)}
                    onStatusChange={handleStatusChange}
                  />
                ))}
              </div>
            </section>
          )}

          {activeToday.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center gap-1.5 px-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                <Sun size={15} weight="duotone" className="text-amber-500" />
                <span>Cần xử lý hôm nay & Đang làm ({activeToday.length})</span>
              </div>
              <div className="space-y-2">
                {activeToday.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    typeConfig={typeMap.get(task.typeId)}
                    isSelected={selectedTaskId === task.id}
                    onSelect={(t) => setSelectedTaskId(t.id)}
                    onStatusChange={handleStatusChange}
                  />
                ))}
              </div>
            </section>
          )}

          {completedToday.length > 0 && (
            <section className="space-y-2">
              <div className="px-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
                Đã hoàn thành hôm nay ({completedToday.length})
              </div>
              <div className="space-y-2">
                {completedToday.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    typeConfig={typeMap.get(task.typeId)}
                    isSelected={selectedTaskId === task.id}
                    onSelect={(t) => setSelectedTaskId(t.id)}
                    onStatusChange={handleStatusChange}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {filteredTasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            typeConfig={typeMap.get(task.typeId)}
            showTypeBadge={!activeCategoryType}
            isSelected={selectedTaskId === task.id}
            onSelect={(t) => setSelectedTaskId(t.id)}
            onStatusChange={handleStatusChange}
          />
        ))}
      </div>
    );
  };

  const renderEmptyTasks = () => (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 px-6 py-12 text-center">
      <p className="text-sm font-bold text-slate-800">
        {search.trim()
          ? `Không tìm thấy việc nào khớp với "${search}"`
          : activeTasks.length === 0
            ? 'Sẵn sàng bắt đầu ngày làm việc gọn gàng!'
            : 'Không có đầu việc nào trong mục này'}
      </p>
      <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
        {activeTasks.length === 0
          ? 'Gõ nhanh công việc ở thanh phía trên, hoặc ném tin nhắn Zalo cho Antigravity để tự phân loại và đẩy thẳng vào đây.'
          : 'Thử bỏ bộ lọc hoặc chuyển sang mục "Tất cả công việc" để xem thêm.'}
      </p>
      {activeTasks.length === 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => quickAddRef.current?.focus()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-600"
          >
            <Plus size={14} weight="bold" />
            <span>Thêm việc đầu tiên</span>
          </button>
          <button
            type="button"
            onClick={handleLoadSamples}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Sparkle size={14} weight="duotone" className="text-blue-600" />
            <span>Nạp 5 việc mẫu để trải nghiệm</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] bg-slate-50 text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <img src="./icon.svg" alt="WorkDesk" className="h-8 w-8 rounded-lg shadow-xs" />
            <div>
              <h1 className="text-sm font-bold tracking-tight text-slate-900">WorkDesk</h1>
              <p className="text-[11px] text-slate-400">Task & AI Notes Hub</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => (syncConfig ? runSync(false) : setSyncModalOpen(true))}
            title={syncConfig ? 'Đồng bộ đám mây ngay' : 'Cài đặt đồng bộ'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
              syncState === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-600'
                : syncConfig
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
            }`}
          >
            {syncState === 'syncing' ? (
              <ArrowsClockwise size={15} className="animate-spin" />
            ) : syncConfig ? (
              <CloudCheck size={16} weight="fill" />
            ) : (
              <CloudSlash size={16} />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
          {/* Core Views */}
          <div className="space-y-0.5">
            <SidebarItem
              active={nav === 'today'}
              icon={<CalendarCheck size={17} weight={nav === 'today' ? 'fill' : 'duotone'} />}
              label="Tập trung hôm nay"
              badge={todayStats.focusBadge}
              badgeTone={todayStats.overdueCount > 0 ? 'danger' : 'default'}
              onClick={() => setNav('today')}
            />
            <SidebarItem
              active={nav === 'all'}
              icon={<SquaresFour size={17} weight={nav === 'all' ? 'fill' : 'duotone'} />}
              label="Tất cả công việc"
              badge={todayStats.openCount}
              onClick={() => setNav('all')}
            />
            <SidebarItem
              active={nav === 'notes'}
              icon={<NotePencil size={17} weight={nav === 'notes' ? 'fill' : 'duotone'} />}
              label="Ghi chú nhanh AI"
              badge={rawNoteCount}
              badgeTone={rawNoteCount > 0 ? 'accent' : 'default'}
              onClick={() => setNav('notes')}
            />
            <SidebarItem
              active={nav === 'report'}
              icon={<ChartBar size={17} weight={nav === 'report' ? 'fill' : 'duotone'} />}
              label="Báo cáo nhanh"
              onClick={() => setNav('report')}
            />
          </div>

          {/* Adaptive Categories */}
          <div>
            <div className="mb-1.5 flex items-center justify-between px-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Theo loại công việc
              </span>
              <button
                type="button"
                onClick={() => setTypeModalOpen(true)}
                title="Quản lý & thêm loại công việc"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <Sliders size={13} />
              </button>
            </div>
            <div className="space-y-0.5">
              {activeTypes.map((tt) => {
                const count = activeTasks.filter(
                  (t) => t.typeId === tt.id && t.status !== 'done'
                ).length;
                const active = nav === `type:${tt.id}`;
                const col = TYPE_COLOR_STYLES[tt.color] || TYPE_COLOR_STYLES.slate;
                return (
                  <button
                    key={tt.id}
                    type="button"
                    onClick={() => setNav(`type:${tt.id}`)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${
                          active ? 'bg-white/15 text-white' : `${col.bgSoft} ${col.text}`
                        }`}
                      >
                        <TypeIcon icon={tt.icon} size={13} weight="fill" />
                      </span>
                      <span className="truncate">{tt.shortName}</span>
                    </span>
                    {count > 0 && (
                      <span
                        className={`ml-2 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                          active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setTypeModalOpen(true)}
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-50 hover:text-blue-600"
              >
                <Plus size={14} />
                <span>Tùy chỉnh / Thêm loại việc</span>
              </button>
            </div>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-slate-100 p-3 space-y-2">
          <button
            type="button"
            onClick={() => setSyncModalOpen(true)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-blue-300 hover:bg-blue-50/50"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800">Đồng bộ & Điện thoại</p>
              <p className="truncate text-[11px] text-slate-500">
                {syncConfig ? 'Đã kết nối Cloud + QR' : 'Bấm để cài đồng bộ'}
              </p>
            </div>
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                syncState === 'error'
                  ? 'bg-rose-500'
                  : syncConfig
                    ? 'bg-emerald-500'
                    : 'bg-slate-300'
              }`}
            />
          </button>
          <p className="px-1 text-[10px] text-slate-400">
            Phím tắt: <kbd className="rounded bg-slate-100 px-1 font-mono">N</kbd> thêm việc ·{' '}
            <kbd className="rounded bg-slate-100 px-1 font-mono">I</kbd> ghi chú ·{' '}
            <kbd className="rounded bg-slate-100 px-1 font-mono">/</kbd> tìm
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Header */}
        <header className="safe-top sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <img src="./icon.svg" alt="" className="h-6 w-6 rounded-md lg:hidden" />
                <h2 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                  {viewTitle}
                </h2>
              </div>
              <p className="text-[11px] text-slate-500">
                {nav === 'today'
                  ? formatTodayHeading()
                  : activeCategoryType
                    ? activeCategoryType.description
                    : nav === 'notes'
                      ? `${rawNoteCount} ghi chú đang chờ Antigravity phân loại`
                      : `${todayStats.openCount} việc đang mở · ${todayStats.waitingCount} đang chờ phản hồi`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {nav !== 'notes' && nav !== 'report' && (
                <div className="relative hidden sm:block">
                  <MagnifyingGlass
                    size={15}
                    className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    ref={searchRef}
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm khách, PO, người nhờ... (/)"
                    className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 transition focus:w-64 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              )}

              {/* Sync pill (visible on mobile & desktop) */}
              <button
                type="button"
                onClick={() => (syncConfig ? runSync(false) : setSyncModalOpen(true))}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  syncState === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : syncConfig
                      ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                }`}
              >
                <ArrowsClockwise
                  size={14}
                  className={syncState === 'syncing' ? 'animate-spin text-blue-600' : ''}
                />
                <span className="hidden sm:inline">
                  {syncState === 'syncing'
                    ? 'Đang sync'
                    : syncConfig
                      ? 'Đồng bộ'
                      : 'Cài đồng bộ'}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Horizontal Category Bar (when viewing tasks) */}
          {nav !== 'notes' && nav !== 'report' && (
            <div className="flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 px-4 py-2 no-scrollbar lg:hidden">
              <button
                type="button"
                onClick={() => setNav('all')}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  nav === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Tất cả ({todayStats.openCount})
              </button>
              {activeTypes.map((tt) => {
                const active = nav === `type:${tt.id}`;
                const cnt = activeTasks.filter(
                  (t) => t.typeId === tt.id && t.status !== 'done'
                ).length;
                return (
                  <button
                    key={tt.id}
                    type="button"
                    onClick={() => setNav(`type:${tt.id}`)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <TypeIcon icon={tt.icon} size={12} weight="fill" />
                    <span>{tt.shortName}</span>
                    {cnt > 0 && <span className="opacity-75">({cnt})</span>}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setTypeModalOpen(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-500"
              >
                <Plus size={12} />
                Loại mới
              </button>
            </div>
          )}
        </header>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-36 sm:px-6 lg:pb-10 space-y-4">
          {nav === 'notes' ? (
            <QuickNotesView
              notes={data.notes}
              tasks={data.tasks}
              taskTypes={activeTypes}
              onAddNote={handleAddNote}
              onConvertNoteToTask={handleConvertNoteToTask}
              onDeleteNote={handleDeleteNote}
              onOpenTask={(t) => setSelectedTaskId(t.id)}
            />
          ) : nav === 'report' ? (
            <ReportView tasks={data.tasks} taskTypes={activeTypes} />
          ) : (
            <>
              {/* Summary Metrics Strip for Today View */}
              {nav === 'today' && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <MetricCard
                    label="Quá hạn"
                    value={todayStats.overdueCount}
                    tone={todayStats.overdueCount > 0 ? 'rose' : 'slate'}
                  />
                  <MetricCard
                    label="Hạn hôm nay"
                    value={todayStats.dueTodayCount}
                    tone={todayStats.dueTodayCount > 0 ? 'amber' : 'slate'}
                  />
                  <MetricCard
                    label="Chờ phản hồi"
                    value={todayStats.waitingCount}
                    tone="blue"
                  />
                  <MetricCard
                    label="Xong hôm nay"
                    value={todayStats.doneTodayCount}
                    tone="emerald"
                  />
                </div>
              )}

              {/* Contextual Category Summary Banner (e.g. Sales pipeline total) */}
              {activeCategoryType && categoryInsight && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-white ${
                        TYPE_COLOR_STYLES[activeCategoryType.color].bg
                      }`}
                    >
                      <TypeIcon icon={activeCategoryType.icon} size={17} weight="fill" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {categoryInsight.openCount} đầu việc đang mở trong nhóm {activeCategoryType.shortName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Các trường thông tin đặc thù tự động hiển thị trên từng thẻ để bạn nắm nhanh
                      </p>
                    </div>
                  </div>
                  {categoryInsight.totalMoney > 0 && (
                    <div className="rounded-lg bg-blue-50 px-3 py-1.5 text-right border border-blue-100">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                        Tổng {categoryInsight.currencyLabel}
                      </p>
                      <p className="font-mono text-sm font-bold text-blue-900">
                        {formatCurrencyDisplay(String(categoryInsight.totalMoney))}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Quick-Add Bar (always instant on Desktop & Mobile!) */}
              <QuickAddBar
                taskTypes={activeTypes}
                defaultTypeId={defaultQuickAddType}
                inputRef={quickAddRef}
                onCreate={handleCreateTask}
              />

              {/* Filter & View Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {/* Mobile Search Input */}
                  <div className="relative flex-1 sm:hidden">
                    <MagnifyingGlass
                      size={14}
                      className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Tìm kiếm..."
                      className="w-40 rounded-lg border border-slate-200 bg-white py-1.5 pr-2 pl-7 text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  {/* Status Filter Pills */}
                  {nav !== 'today' && (
                    <div className="hidden items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs sm:inline-flex">
                      {(
                        [
                          ['open', 'Đang mở'],
                          ['todo', 'Cần làm'],
                          ['in_progress', 'Đang làm'],
                          ['waiting', 'Đang chờ'],
                          ['done', 'Đã xong'],
                          ['all', 'Tất cả'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setFilterStatus(key)}
                          className={`rounded-md px-2.5 py-1 font-medium transition ${
                            filterStatus === key
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowFilters(!showFilters)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      showFilters || filterPriority !== 'all'
                        ? 'border-blue-300 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Funnel size={13} />
                    <span>Lọc & Xếp</span>
                  </button>
                </div>

                {/* Display Mode Switcher */}
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setDisplayMode('list')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                      displayMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                    title="Danh sách chi tiết"
                  >
                    <ListBullets size={14} />
                    <span className="hidden sm:inline">Danh sách</span>
                  </button>
                  {!activeCategoryType && (
                    <button
                      type="button"
                      onClick={() => setDisplayMode('grouped')}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                        displayMode === 'grouped'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                      title="Gom nhóm theo loại công việc"
                    >
                      <SquaresFour size={14} />
                      <span className="hidden sm:inline">Theo loại</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDisplayMode('kanban')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
                      displayMode === 'kanban'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                    title="Bảng Kanban"
                  >
                    <Kanban size={14} />
                    <span className="hidden sm:inline">Kanban</span>
                  </button>
                </div>
              </div>

              {/* Expandable Filters Bar */}
              {showFilters && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as TaskStatus | 'open' | 'all')}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700"
                  >
                    <option value="open">Trạng thái: Đang mở</option>
                    <option value="all">Trạng thái: Tất cả</option>
                    {(Object.keys(STATUS_META) as TaskStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {STATUS_META[s].label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value as TaskPriority | 'all')}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700"
                  >
                    <option value="all">Ưu tiên: Tất cả</option>
                    {(Object.keys(PRIORITY_META) as TaskPriority[]).map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_META[p].label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700"
                  >
                    <option value="smart">Sắp xếp: Thông minh (Gấp & Hạn)</option>
                    <option value="due">Sắp xếp: Hạn chót gần nhất</option>
                    <option value="priority">Sắp xếp: Mức ưu tiên</option>
                    <option value="updated">Sắp xếp: Mới cập nhật</option>
                  </select>

                  {(filterPriority !== 'all' || filterStatus !== 'open' || search) && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilterPriority('all');
                        setFilterStatus('open');
                        setSearch('');
                      }}
                      className="text-blue-600 font-semibold hover:underline"
                    >
                      Đặt lại bộ lọc
                    </button>
                  )}
                </div>
              )}

              {/* Tasks Content */}
              {renderTaskList()}
            </>
          )}
        </main>
      </div>

      {/* Mobile Floating Quick Capture Button */}
      <button
        type="button"
        onClick={() => {
          setMobileAddTab(nav === 'notes' ? 'note' : 'task');
          setMobileAddOpen(true);
        }}
        aria-label="Thêm nhanh"
        className="fixed right-4 bottom-20 z-30 flex h-13 w-13 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg shadow-blue-600/30 transition active:scale-95 lg:hidden"
      >
        <Plus size={24} weight="bold" />
      </button>

      {/* Mobile Bottom Tab Bar */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden">
        <div className="grid grid-cols-5 px-1 pt-1.5">
          <MobileTab
            active={nav === 'today'}
            icon={<CalendarCheck size={20} weight={nav === 'today' ? 'fill' : 'regular'} />}
            label="Hôm nay"
            badge={todayStats.focusBadge}
            onClick={() => setNav('today')}
          />
          <MobileTab
            active={nav === 'all' || nav.startsWith('type:')}
            icon={<SquaresFour size={20} weight={nav === 'all' || nav.startsWith('type:') ? 'fill' : 'regular'} />}
            label="Công việc"
            onClick={() => setNav('all')}
          />
          <MobileTab
            active={nav === 'notes'}
            icon={<NotePencil size={20} weight={nav === 'notes' ? 'fill' : 'regular'} />}
            label="Ghi chú AI"
            badge={rawNoteCount}
            onClick={() => setNav('notes')}
          />
          <MobileTab
            active={nav === 'report'}
            icon={<ChartBar size={20} weight={nav === 'report' ? 'fill' : 'regular'} />}
            label="Báo cáo"
            onClick={() => setNav('report')}
          />
          <MobileTab
            active={syncModalOpen}
            icon={syncConfig ? <CloudCheck size={20} weight="fill" /> : <CloudSlash size={20} />}
            label="Đồng bộ"
            onClick={() => setSyncModalOpen(true)}
          />
        </div>
      </nav>

      {/* Mobile Quick-Capture Bottom Sheet */}
      {mobileAddOpen && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileAddOpen(false)}
          />
          <div className="safe-bottom relative z-10 w-full rounded-t-2xl bg-white p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setMobileAddTab('task')}
                  className={`rounded-md px-3 py-1.5 ${
                    mobileAddTab === 'task' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  Thêm công việc
                </button>
                <button
                  type="button"
                  onClick={() => setMobileAddTab('note')}
                  className={`rounded-md px-3 py-1.5 ${
                    mobileAddTab === 'note' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  Ghi chú nhanh AI
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMobileAddOpen(false)}
                className="rounded-lg p-1.5 text-slate-400"
              >
                <X size={18} />
              </button>
            </div>

            {mobileAddTab === 'task' ? (
              <QuickAddBar
                compact
                taskTypes={activeTypes}
                defaultTypeId={defaultQuickAddType}
                onCreate={(payload) => {
                  handleCreateTask(payload);
                  setMobileAddOpen(false);
                }}
              />
            ) : (
              <div className="space-y-2.5">
                <textarea
                  rows={4}
                  autoFocus
                  value={mobileNoteText}
                  onChange={(e) => setMobileNoteText(e.target.value)}
                  placeholder="Gõ nhanh hoặc dán tin nhắn Zalo... Antigravity sẽ tự tách thành task chi tiết giúp bạn."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!mobileNoteText.trim()}
                  onClick={() => {
                    handleAddNote(mobileNoteText.trim(), 'zalo');
                    setMobileNoteText('');
                    setMobileAddOpen(false);
                    setNav('notes');
                  }}
                  className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white disabled:bg-slate-200 disabled:text-slate-400"
                >
                  Lưu vào Hộp Ghi chú nhanh
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Task Detail Slide-Over Drawer */}
      <TaskDetailDrawer
        task={selectedTask}
        taskTypes={activeTypes}
        onClose={() => setSelectedTaskId(null)}
        onUpdate={handleUpdateTask}
        onDelete={handleDeleteTask}
      />

      {/* Cloud Sync & QR Pairing Modal */}
      <SyncModal
        open={syncModalOpen}
        syncConfig={syncConfig}
        syncState={syncState}
        syncError={syncError}
        lastSyncedAt={lastSyncedAt}
        data={data}
        onClose={() => setSyncModalOpen(false)}
        onSaveConfig={handleSaveSyncConfig}
        onTriggerSync={() => runSync(false)}
        onImportData={handleImportData}
      />

      {/* Task Type Customizer Modal */}
      <TypeManagerModal
        open={typeModalOpen}
        taskTypes={activeTypes}
        onClose={() => setTypeModalOpen(false)}
        onSaveType={handleSaveTaskType}
        onDeleteType={handleDeleteTaskType}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-lg lg:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}

function SidebarItem({
  active,
  icon,
  label,
  badge,
  badgeTone = 'default',
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  badge?: number;
  badgeTone?: 'default' | 'danger' | 'accent';
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
        active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
      }`}
    >
      <span className="flex items-center gap-2.5">
        {icon}
        <span>{label}</span>
      </span>
      {badge !== undefined && badge > 0 && (
        <span
          className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold ${
            active
              ? 'bg-white/20 text-white'
              : badgeTone === 'danger'
                ? 'bg-rose-100 text-rose-700'
                : badgeTone === 'accent'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-slate-100 text-slate-600'
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

function MobileTab({
  active,
  icon,
  label,
  badge,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  badge?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold transition ${
        active ? 'text-blue-600' : 'text-slate-500'
      }`}
    >
      <div className="relative">
        {icon}
        {badge !== undefined && badge > 0 && (
          <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[9px] font-bold text-white">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </div>
      <span>{label}</span>
    </button>
  );
}

function MetricCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'rose' | 'amber' | 'blue' | 'emerald' | 'slate';
}) {
  const styles = {
    rose: 'border-rose-200/80 bg-rose-50/70 text-rose-700',
    amber: 'border-amber-200/80 bg-amber-50/70 text-amber-800',
    blue: 'border-blue-200/80 bg-blue-50/70 text-blue-700',
    emerald: 'border-emerald-200/80 bg-emerald-50/70 text-emerald-700',
    slate: 'border-slate-200 bg-white text-slate-700',
  }[tone];

  return (
    <div className={`rounded-xl border px-3.5 py-2.5 ${styles}`}>
      <p className="text-[11px] font-semibold opacity-80">{label}</p>
      <p className="mt-0.5 font-mono text-xl font-bold">{value}</p>
    </div>
  );
}

export default App;
