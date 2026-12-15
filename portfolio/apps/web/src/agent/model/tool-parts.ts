/**
 * Plain state → Vietnamese label mapping for AI SDK tool parts.
 *
 * Pure and self-contained: it reads only the part it is given, with no
 * activity-stage vocabulary, so any UI can describe a tool call from the
 * native AI SDK state alone.
 */
export function describeToolPart(part: {
  state?: string;
  errorText?: string;
  approval?: { approved?: boolean; reason?: string };
}): { label: string; tone: 'muted' | 'running' | 'success' | 'error'; detail?: string } {
  switch (part.state) {
    case 'input-streaming':
    case 'input-available':
      return { label: 'Đang chạy ...', tone: 'running' };
    case 'output-available':
      return { label: 'Hoàn tất', tone: 'success' };
    case 'output-error':
      return { label: 'Có lỗi xảy ra', tone: 'error', detail: part.errorText };
    case 'approval-requested':
      return { label: 'Chờ xác nhận', tone: 'muted' };
    case 'approval-responded':
      return part.approval?.approved === false
        ? { label: 'Đã từ chối', tone: 'error' }
        : { label: 'Đã xác nhận', tone: 'success' };
    case 'output-denied':
      return { label: 'Đã từ chối', tone: 'error' };
    default:
      return { label: 'Đang xử lý', tone: 'muted' };
  }
}
