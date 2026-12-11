import {
  ArrowsClockwise,
  Check,
  CloudCheck,
  CloudSlash,
  Copy,
  DeviceMobile,
  DownloadSimple,
  QrCode,
  UploadSimple,
  X,
} from '@phosphor-icons/react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { formatDateTimeVN } from '../lib/dateUtils';
import { buildPairingUrl, createPrivateGist, detectDeviceName } from '../lib/sync';
import type { SyncConfig, SyncState, WorkDeskData } from '../types';

interface Props {
  open: boolean;
  syncConfig: SyncConfig | null;
  syncState: SyncState;
  syncError: string | null;
  lastSyncedAt: string | null;
  data: WorkDeskData;
  onClose: () => void;
  onSaveConfig: (cfg: SyncConfig | null) => void;
  onTriggerSync: () => void;
  onImportData: (incoming: WorkDeskData) => void;
}

export function SyncModal({
  open,
  syncConfig,
  syncState,
  syncError,
  lastSyncedAt,
  data,
  onClose,
  onSaveConfig,
  onTriggerSync,
  onImportData,
}: Props) {
  const [gistId, setGistId] = useState(syncConfig?.gistId || '');
  const [token, setToken] = useState(syncConfig?.token || '');
  const [deviceName, setDeviceName] = useState(syncConfig?.deviceName || detectDeviceName());
  const [creating, setCreating] = useState(false);
  const [localErr, setLocalErr] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [copiedPair, setCopiedPair] = useState(false);

  useEffect(() => {
    if (open) {
      setGistId(syncConfig?.gistId || '');
      setToken(syncConfig?.token || '');
      setDeviceName(syncConfig?.deviceName || detectDeviceName());
      setLocalErr(null);
      setShowQr(false);
    }
  }, [open, syncConfig]);

  useEffect(() => {
    if (showQr && syncConfig) {
      const url = buildPairingUrl(syncConfig);
      QRCode.toDataURL(url, { width: 240, margin: 2, color: { dark: '#0f172a', light: '#ffffff' } })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(null));
    }
  }, [showQr, syncConfig]);

  if (!open) return null;

  const handleSave = () => {
    if (!gistId.trim() || !token.trim()) {
      setLocalErr('Vui lòng nhập đầy đủ Gist ID và GitHub Token (quyền gist).');
      return;
    }
    setLocalErr(null);
    onSaveConfig({
      gistId: gistId.trim(),
      token: token.trim(),
      autoSync: true,
      deviceName: deviceName.trim() || detectDeviceName(),
    });
  };

  const handleCreateNewGist = async () => {
    if (!token.trim()) {
      setLocalErr('Nhập GitHub Token (có quyền gist) trước để tự tạo kho lưu trữ riêng.');
      return;
    }
    setCreating(true);
    setLocalErr(null);
    try {
      const newId = await createPrivateGist(token.trim(), data);
      setGistId(newId);
      onSaveConfig({
        gistId: newId,
        token: token.trim(),
        autoSync: true,
        deviceName: deviceName.trim() || detectDeviceName(),
      });
    } catch (e) {
      setLocalErr(e instanceof Error ? e.message : 'Lỗi tạo kho dữ liệu mới.');
    } finally {
      setCreating(false);
    }
  };

  const handleCopyPairingLink = () => {
    if (!syncConfig) return;
    navigator.clipboard.writeText(buildPairingUrl(syncConfig)).then(() => {
      setCopiedPair(true);
      setTimeout(() => setCopiedPair(false), 2000);
    });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workdesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as WorkDeskData;
        if (!Array.isArray(parsed.tasks)) throw new Error('File không đúng định dạng WorkDesk.');
        onImportData(parsed);
        setLocalErr(null);
      } catch (err) {
        setLocalErr(err instanceof Error ? err.message : 'Không đọc được file JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Đồng bộ Đám mây & Điện thoại</h2>
            <p className="text-xs text-slate-500">
              Dữ liệu lưu riêng tư trên Private GitHub Gist — đồng bộ 2 chiều Máy tính, Điện thoại & Antigravity.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Current Status Card */}
          <div
            className={`flex items-center justify-between rounded-xl border p-3.5 ${
              syncConfig
                ? syncState === 'error'
                  ? 'border-rose-200 bg-rose-50/70'
                  : 'border-emerald-200 bg-emerald-50/60'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {syncConfig ? (
                <CloudCheck size={22} weight="fill" className={syncState === 'error' ? 'text-rose-600' : 'text-emerald-600'} />
              ) : (
                <CloudSlash size={22} className="text-slate-400" />
              )}
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {syncConfig
                    ? syncState === 'syncing'
                      ? 'Đang đồng bộ...'
                      : syncState === 'error'
                        ? 'Lỗi đồng bộ'
                        : 'Đã kết nối đồng bộ đám mây'
                    : 'Chưa kết nối đám mây (đang lưu cục bộ)'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {syncError
                    ? syncError
                    : lastSyncedAt
                      ? `Lần đồng bộ gần nhất: ${formatDateTimeVN(lastSyncedAt)}`
                      : 'Kết nối để tự động đồng bộ giữa PC, Điện thoại và Antigravity'}
                </p>
              </div>
            </div>

            {syncConfig && (
              <button
                type="button"
                onClick={onTriggerSync}
                disabled={syncState === 'syncing'}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <ArrowsClockwise size={14} className={syncState === 'syncing' ? 'animate-spin' : ''} />
                <span>Sync</span>
              </button>
            )}
          </div>

          {/* Phone Pairing QR Section */}
          {syncConfig && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <DeviceMobile size={18} weight="duotone" className="text-blue-700" />
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">Kết nối nhanh lên Điện thoại</h3>
                    <p className="text-[11px] text-slate-600">
                      Quét QR bằng camera điện thoại — tự nạp cấu hình sync và xóa khỏi thanh địa chỉ ngay lập tức.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowQr(!showQr)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <QrCode size={15} />
                  <span>{showQr ? 'Ẩn mã QR' : 'Hiện mã QR ghép nối'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyPairingLink}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                >
                  {copiedPair ? <Check size={14} weight="bold" /> : <Copy size={14} />}
                  <span>{copiedPair ? 'Đã copy link!' : 'Copy link ghép nối'}</span>
                </button>
              </div>

              {showQr && qrDataUrl && (
                <div className="flex flex-col items-center rounded-xl bg-white p-4 border border-blue-100">
                  <img src={qrDataUrl} alt="Mã QR ghép nối điện thoại" className="h-52 w-52" />
                  <p className="mt-2 text-center text-[11px] text-slate-500">
                    Mở trên Safari (iPhone) hoặc Chrome (Android), rồi chọn <strong>Thêm vào Màn hình chính</strong> để dùng như App!
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Manual Config Form */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Cấu hình Private GitHub Gist
            </h3>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                GitHub Token (chỉ cần quyền <code className="rounded bg-slate-100 px-1">gist</code>)
              </label>
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="ghp_... hoặc gho_..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs focus:border-blue-500 focus:outline-none"
              />
              <a
                href="https://github.com/settings/tokens/new?scopes=gist&description=WorkDesk+Cloud+Sync"
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block text-[11px] font-medium text-blue-600 hover:underline"
              >
                Tạo nhanh Token chỉ có quyền Gist trên GitHub →
              </a>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Gist ID</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={gistId}
                  onChange={(e) => setGistId(e.target.value)}
                  placeholder="Dán Gist ID có sẵn..."
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs focus:border-blue-500 focus:outline-none"
                />
                {!gistId.trim() && (
                  <button
                    type="button"
                    onClick={handleCreateNewGist}
                    disabled={creating}
                    className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {creating ? 'Đang tạo...' : 'Tạo kho mới'}
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tên thiết bị này</label>
              <input
                type="text"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            {localErr && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 border border-rose-200">
                {localErr}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {syncConfig ? (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Ngắt kết nối đồng bộ trên thiết bị này? (Dữ liệu trên đám mây vẫn được giữ nguyên)')) {
                      onSaveConfig(null);
                    }
                  }}
                  className="text-xs font-medium text-rose-600 hover:underline"
                >
                  Ngắt kết nối
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={handleSave}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600"
              >
                Lưu & Đồng bộ ngay
              </button>
            </div>
          </div>

          {/* Local Backup */}
          <div className="border-t border-slate-200 pt-4">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              Sao lưu & Khôi phục file JSON
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <DownloadSimple size={15} />
                <span>Tải bản sao lưu (.json)</span>
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <UploadSimple size={15} />
                <span>Nhập từ file (.json)</span>
                <input type="file" accept=".json,application/json" onChange={handleImportJson} className="hidden" />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
