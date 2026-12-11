import { Plus, Trash, X } from '@phosphor-icons/react';
import { useState } from 'react';
import { TYPE_COLOR_STYLES } from '../config/taskTypes';
import { uid } from '../lib/dateUtils';
import type { AdaptiveFieldDef, FieldType, TaskTypeConfig, TypeColor, TypeIconKey } from '../types';
import { TypeIcon } from './TypeIcon';

interface Props {
  open: boolean;
  taskTypes: TaskTypeConfig[];
  onClose: () => void;
  onSaveType: (cfg: TaskTypeConfig) => void;
  onDeleteType: (typeId: string) => void;
}

const COLOR_OPTIONS: TypeColor[] = ['blue', 'emerald', 'amber', 'indigo', 'orange', 'rose', 'violet', 'slate'];
const ICON_OPTIONS: TypeIconKey[] = ['briefcase', 'buildings', 'receipt', 'package', 'clock', 'list', 'folder', 'star'];

export function TypeManagerModal({ open, taskTypes, onClose, onSaveType, onDeleteType }: Props) {
  const [editing, setEditing] = useState<TaskTypeConfig | null>(null);

  if (!open) return null;

  const startCreate = () => {
    setEditing({
      id: uid('type'),
      name: '',
      shortName: '',
      description: '',
      color: 'violet',
      icon: 'folder',
      fields: [
        { key: 'field_1', label: 'Người phụ trách / Liên hệ', type: 'text', placeholder: '', showInCard: true },
        { key: 'field_2', label: 'Trạng thái chi tiết', type: 'text', placeholder: '', showInCard: true },
      ],
      isSystem: false,
      updatedAt: new Date().toISOString(),
    });
  };

  const addFieldRow = () => {
    if (!editing) return;
    const idx = editing.fields.length + 1;
    setEditing({
      ...editing,
      fields: [
        ...editing.fields,
        { key: `f_${Date.now().toString(36)}_${idx}`, label: '', type: 'text', placeholder: '', showInCard: true },
      ],
    });
  };

  const updateField = (idx: number, patch: Partial<AdaptiveFieldDef>) => {
    if (!editing) return;
    const next = editing.fields.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    setEditing({ ...editing, fields: next });
  };

  const handleSave = () => {
    if (!editing) return;
    const name = editing.name.trim();
    if (!name) return;
    const shortName = editing.shortName.trim() || name.slice(0, 16);
    const cleanedFields = editing.fields
      .filter((f) => f.label.trim())
      .map((f) => ({
        ...f,
        label: f.label.trim(),
        options:
          f.type === 'select' && f.options
            ? f.options.map((x) => x.trim()).filter(Boolean)
            : undefined,
      }));
    onSaveType({
      ...editing,
      name,
      shortName,
      fields: cleanedFields,
      updatedAt: new Date().toISOString(),
    });
    setEditing(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Quản lý Phân loại công việc</h2>
            <p className="text-xs text-slate-500">
              Mỗi loại việc có bộ trường thông tin riêng để bạn nhập nhanh mà vẫn đủ chi tiết.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {!editing ? (
            <div className="space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={startCreate}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-600"
                >
                  <Plus size={14} weight="bold" />
                  <span>Tạo loại việc mới</span>
                </button>
              </div>

              {taskTypes.map((tt) => {
                const st = TYPE_COLOR_STYLES[tt.color] || TYPE_COLOR_STYLES.slate;
                return (
                  <div
                    key={tt.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white ${st.bg}`}>
                        <TypeIcon icon={tt.icon} size={16} weight="fill" />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">{tt.name}</h3>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                            {tt.fields.length} trường
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">{tt.description}</p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {tt.fields.map((f) => (
                            <span
                              key={f.key}
                              className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-600"
                            >
                              {f.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing(JSON.parse(JSON.stringify(tt)))}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Chỉnh sửa
                      </button>
                      {!tt.isSystem && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Xóa loại việc "${tt.name}"?`)) {
                              onDeleteType(tt.id);
                            }
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Tên đầy đủ</label>
                  <input
                    type="text"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="VD: Marketing & Sự kiện"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Tên ngắn (hiển thị trên chip)</label>
                  <input
                    type="text"
                    value={editing.shortName}
                    onChange={(e) => setEditing({ ...editing, shortName: e.target.value })}
                    placeholder="VD: Marketing"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Mô tả ngắn</label>
                  <input
                    type="text"
                    value={editing.description}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    placeholder="Dùng cho nhóm công việc nào?"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Màu đại diện</label>
                  <div className="flex items-center gap-1.5">
                    {COLOR_OPTIONS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setEditing({ ...editing, color: c })}
                        className={`h-6 w-6 rounded-full ${TYPE_COLOR_STYLES[c].bg} ${
                          editing.color === c ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Biểu tượng</label>
                  <div className="flex items-center gap-1">
                    {ICON_OPTIONS.map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => setEditing({ ...editing, icon: ic })}
                        className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                          editing.icon === ic
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <TypeIcon icon={ic} size={15} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Các trường thông tin chi tiết</label>
                  <button
                    type="button"
                    onClick={addFieldRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    <Plus size={13} />
                    Thêm trường
                  </button>
                </div>

                <div className="space-y-2">
                  {editing.fields.map((f, idx) => (
                    <div key={f.key} className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={f.label}
                          onChange={(e) => updateField(idx, { label: e.target.value })}
                          placeholder="Tên trường (VD: Khách hàng)"
                          className="min-w-[140px] flex-1 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                        />
                        <select
                          value={f.type}
                          onChange={(e) => updateField(idx, { type: e.target.value as FieldType })}
                          className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                        >
                          <option value="text">Văn bản</option>
                          <option value="select">Danh sách chọn</option>
                          <option value="currency">Số tiền (VNĐ)</option>
                          <option value="date">Ngày tháng</option>
                          <option value="tel">SĐT / Zalo</option>
                          <option value="number">Số lượng</option>
                        </select>
                        <label className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                          <input
                            type="checkbox"
                            checked={!!f.showInCard}
                            onChange={(e) => updateField(idx, { showInCard: e.target.checked })}
                          />
                          Hiện ngoài thẻ
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              fields: editing.fields.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                      {f.type === 'select' && (
                        <input
                          type="text"
                          value={(f.options || []).join(', ')}
                          onChange={(e) =>
                            updateField(idx, {
                              options: e.target.value.split(',').map((s) => s.trimStart()),
                            })
                          }
                          placeholder="Các lựa chọn cách nhau bằng dấu phẩy (VD: Mới, Đang xử lý, Đã duyệt)"
                          className="w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-xs focus:border-blue-500 focus:outline-none"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!editing.name.trim()}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:bg-slate-200"
                >
                  Lưu phân loại
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
