import type { TaskPriority, TaskSource, TaskStatus, TaskTypeConfig, TypeColor } from '../types';

const BASE_TIME = '2026-01-01T00:00:00.000Z';

export const DEFAULT_TASK_TYPES: TaskTypeConfig[] = [
  {
    id: 'sales',
    name: 'Kinh doanh & Khách hàng',
    shortName: 'Kinh doanh',
    description: 'Báo giá, chăm sóc khách hàng, thương lượng, chốt đơn, lịch follow-up',
    color: 'blue',
    icon: 'briefcase',
    isSystem: true,
    updatedAt: BASE_TIME,
    fields: [
      { key: 'customer', label: 'Khách hàng / Liên hệ', type: 'text', placeholder: 'VD: Anh Minh — Phòng Mua hàng', showInCard: true },
      { key: 'company', label: 'Công ty / Đơn vị', type: 'text', placeholder: 'VD: Công ty TNHH ABC', showInCard: true },
      { key: 'phone', label: 'SĐT / Zalo', type: 'tel', placeholder: '09xx xxx xxx' },
      {
        key: 'stage',
        label: 'Giai đoạn',
        type: 'select',
        options: ['Tiếp cận', 'Báo giá', 'Thương lượng', 'Chờ chốt', 'Đã chốt', 'Chăm sóc sau bán'],
        showInCard: true,
        highlight: true,
      },
      { key: 'value', label: 'Giá trị dự kiến (VNĐ)', type: 'currency', placeholder: 'VD: 45,000,000', showInCard: true },
      { key: 'product', label: 'Sản phẩm / Nhu cầu', type: 'text', placeholder: 'VD: 200 thùng nước ép, mẫu thử...' },
      { key: 'nextFollowUp', label: 'Ngày follow-up tiếp theo', type: 'date', showInCard: true },
    ],
  },
  {
    id: 'support',
    name: 'Hỗ trợ văn phòng',
    shortName: 'Hỗ trợ VP',
    description: 'Việc đồng nghiệp, sếp hoặc phòng ban nhờ xử lý nhanh hằng ngày',
    color: 'emerald',
    icon: 'buildings',
    isSystem: true,
    updatedAt: BASE_TIME,
    fields: [
      { key: 'requester', label: 'Người nhờ / Người giao', type: 'text', placeholder: 'VD: Chị Lan / Sếp Hùng', showInCard: true },
      {
        key: 'department',
        label: 'Phòng ban',
        type: 'select',
        options: ['Ban Giám đốc', 'Kinh doanh', 'Kế toán', 'Kho / Vận hành', 'Hành chính - NS', 'Marketing', 'Khác'],
        showInCard: true,
      },
      {
        key: 'scope',
        label: 'Phạm vi ảnh hưởng',
        type: 'select',
        options: ['Cá nhân', 'Nhóm nhỏ', 'Cả văn phòng', 'Liên phòng ban'],
      },
      { key: 'location', label: 'Hạng mục / Địa điểm', type: 'text', placeholder: 'VD: Phòng họp lầu 2, Máy in, Hồ sơ...' },
      { key: 'deliverable', label: 'Kết quả cần bàn giao', type: 'text', placeholder: 'VD: File tổng hợp, xác nhận đã gửi', showInCard: true },
    ],
  },
  {
    id: 'procurement',
    name: 'Mua sắm & Chứng từ',
    shortName: 'Mua sắm / Hồ sơ',
    description: 'PO, báo giá NCC, trình ký, hóa đơn, hồ sơ thanh toán, văn phòng phẩm',
    color: 'amber',
    icon: 'receipt',
    isSystem: true,
    updatedAt: BASE_TIME,
    fields: [
      { key: 'vendor', label: 'Nhà cung cấp', type: 'text', placeholder: 'VD: NCC Nguyên liệu X', showInCard: true },
      { key: 'docCode', label: 'Số PO / Mã chứng từ', type: 'text', placeholder: 'VD: PO-2026-0142', showInCard: true },
      {
        key: 'approvalStatus',
        label: 'Trạng thái hồ sơ',
        type: 'select',
        options: ['Đang lấy báo giá', 'Đang gom chứng từ', 'Đã trình ký', 'Đã duyệt', 'Chờ thanh toán', 'Hoàn tất'],
        showInCard: true,
        highlight: true,
      },
      { key: 'amount', label: 'Số tiền (VNĐ)', type: 'currency', placeholder: 'VD: 18,500,000', showInCard: true },
      { key: 'approver', label: 'Người duyệt / Kế toán phụ trách', type: 'text', placeholder: 'VD: Chị Hoa - Kế toán' },
      { key: 'items', label: 'Mặt hàng / Quy cách', type: 'text', placeholder: 'Mô tả ngắn mặt hàng hoặc chứng từ' },
    ],
  },
  {
    id: 'order',
    name: 'Đơn hàng & Giao nhận',
    shortName: 'Đơn hàng',
    description: 'Theo dõi soạn hàng, xuất kho, giao hàng, biên bản giao nhận, hóa đơn',
    color: 'indigo',
    icon: 'package',
    isSystem: true,
    updatedAt: BASE_TIME,
    fields: [
      { key: 'customer', label: 'Khách hàng / Điểm nhận', type: 'text', placeholder: 'VD: Siêu thị / Đại lý Q7', showInCard: true },
      { key: 'orderCode', label: 'Mã đơn hàng / PXK', type: 'text', placeholder: 'VD: DH-1211-05', showInCard: true },
      {
        key: 'deliveryStatus',
        label: 'Tình trạng giao nhận',
        type: 'select',
        options: ['Chờ xác nhận', 'Đang soạn hàng', 'Đang giao', 'Đã giao đủ', 'Thiếu hàng / Sự cố', 'Chờ xuất hóa đơn'],
        showInCard: true,
        highlight: true,
      },
      { key: 'carrier', label: 'Kho / Đơn vị vận chuyển', type: 'text', placeholder: 'VD: Xe công ty / Viettel Post' },
      { key: 'deliveryDate', label: 'Ngày giao dự kiến', type: 'date', showInCard: true },
      { key: 'packingNote', label: 'Lưu ý đóng gói / Hóa đơn', type: 'text', placeholder: 'VD: Kèm BBGN 2 bản, xuất VAT trước 16h' },
    ],
  },
  {
    id: 'followup',
    name: 'Chờ phản hồi / Follow-up',
    shortName: 'Chờ phản hồi',
    description: 'Các việc đã bàn giao/gửi đi nhưng cần bám sát nhắc lại để không trôi việc',
    color: 'orange',
    icon: 'clock',
    isSystem: true,
    updatedAt: BASE_TIME,
    fields: [
      { key: 'waitingFor', label: 'Đang chờ ai', type: 'text', placeholder: 'VD: Anh Tuấn (Khách hàng) / Kế toán', showInCard: true, highlight: true },
      { key: 'waitingWhat', label: 'Nội dung đang chờ', type: 'text', placeholder: 'VD: Chờ ký duyệt báo giá / Chờ chuyển cọc', showInCard: true },
      { key: 'lastPingDate', label: 'Lần nhắc gần nhất', type: 'date' },
      { key: 'pingCount', label: 'Số lần đã nhắc', type: 'number', placeholder: '1' },
      { key: 'nextPingDate', label: 'Ngày nhắc tiếp theo', type: 'date', showInCard: true },
    ],
  },
  {
    id: 'general',
    name: 'Việc chung & Cá nhân',
    shortName: 'Việc chung',
    description: 'Báo cáo định kỳ, họp hành, việc nội bộ linh hoạt không thuộc nhóm cố định',
    color: 'slate',
    icon: 'list',
    isSystem: true,
    updatedAt: BASE_TIME,
    fields: [
      { key: 'relatedPerson', label: 'Người liên quan', type: 'text', placeholder: 'VD: Team kinh doanh', showInCard: true },
      { key: 'context', label: 'Bối cảnh / Ghi chú ngắn', type: 'text', placeholder: 'VD: Chuẩn bị slide họp thứ 2', showInCard: true },
    ],
  },
];

export const STATUS_META: Record<
  TaskStatus,
  { label: string; short: string; dot: string; badge: string }
> = {
  todo: {
    label: 'Cần làm',
    short: 'Cần làm',
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  in_progress: {
    label: 'Đang xử lý',
    short: 'Đang làm',
    dot: 'bg-blue-500',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  waiting: {
    label: 'Chờ phản hồi',
    short: 'Đang chờ',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  done: {
    label: 'Hoàn thành',
    short: 'Xong',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; rank: number; pill: string; bar: string }
> = {
  urgent: {
    label: 'Khẩn cấp',
    rank: 0,
    pill: 'bg-rose-50 text-rose-700 border-rose-200',
    bar: 'bg-rose-500',
  },
  high: {
    label: 'Ưu tiên cao',
    rank: 1,
    pill: 'bg-orange-50 text-orange-700 border-orange-200',
    bar: 'bg-orange-500',
  },
  normal: {
    label: 'Bình thường',
    rank: 2,
    pill: 'bg-slate-100 text-slate-600 border-slate-200',
    bar: 'bg-slate-300',
  },
  low: {
    label: 'Thấp',
    rank: 3,
    pill: 'bg-slate-50 text-slate-500 border-slate-200',
    bar: 'bg-slate-200',
  },
};

export const SOURCE_META: Record<TaskSource, { label: string }> = {
  zalo: { label: 'Zalo' },
  email: { label: 'Email' },
  direct: { label: 'Trực tiếp' },
  phone: { label: 'Điện thoại' },
  meeting: { label: 'Cuộc họp' },
  self: { label: 'Tự tạo' },
  ai: { label: 'Antigravity AI' },
};

export const TYPE_COLOR_STYLES: Record<
  TypeColor,
  {
    bg: string;
    bgSoft: string;
    text: string;
    border: string;
    dot: string;
    ring: string;
  }
> = {
  blue: {
    bg: 'bg-blue-600',
    bgSoft: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    dot: 'bg-blue-600',
    ring: 'ring-blue-500/20',
  },
  emerald: {
    bg: 'bg-emerald-600',
    bgSoft: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-600',
    ring: 'ring-emerald-500/20',
  },
  amber: {
    bg: 'bg-amber-600',
    bgSoft: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    ring: 'ring-amber-500/20',
  },
  indigo: {
    bg: 'bg-indigo-600',
    bgSoft: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    dot: 'bg-indigo-600',
    ring: 'ring-indigo-500/20',
  },
  orange: {
    bg: 'bg-orange-600',
    bgSoft: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-200',
    dot: 'bg-orange-500',
    ring: 'ring-orange-500/20',
  },
  slate: {
    bg: 'bg-slate-700',
    bgSoft: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    dot: 'bg-slate-500',
    ring: 'ring-slate-500/20',
  },
  rose: {
    bg: 'bg-rose-600',
    bgSoft: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-600',
    ring: 'ring-rose-500/20',
  },
  violet: {
    bg: 'bg-violet-600',
    bgSoft: 'bg-violet-50',
    text: 'text-violet-700',
    border: 'border-violet-200',
    dot: 'bg-violet-600',
    ring: 'ring-violet-500/20',
  },
};
