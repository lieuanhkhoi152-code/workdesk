export type TaskStatus = 'todo' | 'in_progress' | 'waiting' | 'done';

export type TaskPriority = 'urgent' | 'high' | 'normal' | 'low';

export type TaskSource = 'zalo' | 'email' | 'direct' | 'phone' | 'meeting' | 'self' | 'ai';

export type FieldType = 'text' | 'tel' | 'currency' | 'date' | 'select' | 'number';

export type TypeColor =
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'indigo'
  | 'orange'
  | 'slate'
  | 'rose'
  | 'violet';

export type TypeIconKey =
  | 'briefcase'
  | 'buildings'
  | 'receipt'
  | 'package'
  | 'clock'
  | 'list'
  | 'folder'
  | 'star';

export interface AdaptiveFieldDef {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  options?: string[];
  showInCard?: boolean;
  highlight?: boolean;
}

export interface TaskTypeConfig {
  id: string;
  name: string;
  shortName: string;
  description: string;
  color: TypeColor;
  icon: TypeIconKey;
  fields: AdaptiveFieldDef[];
  isSystem?: boolean;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskLog {
  id: string;
  at: string;
  author: 'me' | 'ai';
  text: string;
}

export interface TaskLink {
  id: string;
  label: string;
  url: string;
}

export interface CustomField {
  id: string;
  label: string;
  value: string;
}

export interface TaskItem {
  id: string;
  title: string;
  typeId: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD or ''
  dueTime?: string; // HH:mm or ''
  source: TaskSource;
  tags: string[];
  description: string;
  details: Record<string, string>;
  customFields: CustomField[];
  subtasks: Subtask[];
  logs: TaskLog[];
  links: TaskLink[];
  pinned?: boolean;
  createdBy?: 'me' | 'ai';
  createdAt: string;
  updatedAt: string;
  completedAt?: string | null;
  deletedAt?: string | null;
}

export interface QuickNote {
  id: string;
  content: string;
  source?: TaskSource;
  suggestedTypeId?: string;
  status: 'raw' | 'processed' | 'archived';
  linkedTaskIds: string[];
  aiSummary?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface WorkDeskData {
  schemaVersion: number;
  tasks: TaskItem[];
  notes: QuickNote[];
  taskTypes: TaskTypeConfig[];
  meta: {
    lastModifiedAt: string;
    lastSyncedBy?: string;
  };
}

export interface SyncConfig {
  gistId: string;
  token: string;
  autoSync: boolean;
  deviceName: string;
}

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'error' | 'unconfigured';
