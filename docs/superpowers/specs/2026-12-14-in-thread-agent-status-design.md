# Thiết kế: Status row trong thread cho agent

Ngày: 2026-12-14. Trạng thái: **chờ phê duyệt** (chưa viết code).

Liên quan: `2026-12-14-shell-ui-refinement-design.md` (shell hiện tại). Spec này chỉ đổi cách hiển thị trạng thái của agent.

## 1. Ý định và lý do

Người dùng nhận xét: trạng thái nên hiển thị ngay trong thread/chỗ tool như repo mẫu ("Thinking…", "Working…", "writing"), **không** đặt một dòng status dưới khung nhập. Trong hội thoại đã chọn **phương án A**: một status row ở cuối thread, dùng mascot `Mark` (đã có 4 state) + text trạng thái.

Hiện tại dòng `Model đang trả lời...` nằm ở footer của `AgentPromptInput` (`apps/web/src/components/agent/prompt-input.tsx:58`), là nơi duy nhất báo khi model đã nhận câu hỏi nhưng chưa có part nào trong thread.

## 2. Mục tiêu

- Bỏ text status khỏi footer khung nhập; **giữ** nút Dừng và Gửi (control, không phải status).
- Thêm **StatusRow** ở cuối thread khi agent đang bận, với text theo thứ tự ưu tiên:
  1. có tool part đang chạy → **"Đang chạy…"** (`Mark state="thinking"`)
  2. text part đang stream và đã có chữ → **"Đang viết…"** (`Mark state="writing"`)
  3. còn lại (submitted, hoặc streaming chưa có part) → **"Đang suy nghĩ…"** (`Mark state="thinking"`)
- Row có `role="status"` (aria-live polite), tự biến mất khi hết bận.
- Tôn trọng `prefers-reduced-motion` (Mark đã có `motion-reduce`).

## 3. Không mục tiêu

- Không đổi nội dung/thứ tự các turn, bubble, ToolLine/TaskLine/Trace hiện có.
- Không thêm dependency.
- Không đổi màu/token; không đổi model, tool, policy.
- Không bỏ `PacedText` (nhịp chờ token đầu của text vẫn giữ).

## 4. Ràng buộc

- Một `AgentConsoleProvider`; thread không reset khi đổi mode.
- `packages/ui` import qua subpath; palette monochrome tạm thời; không email/phone.
- Test web + lint + typecheck phải xanh; CI `pnpm turbo run lint typecheck test build`.

## 5. Phương án đã cân nhắc

| | Cách | Đổi lại | Chọn? |
|---|---|---|---|
| A | Status row cuối thread (Mark + text, role=status) | Rõ trạng thái, tận dụng mascot có sẵn; thêm một row vào thread | **Có** |
| B | StatusLine kiểu Trace (collapsible) | Chi tiết hơn nhưng trùng vai trò với TaskLine/ToolLine | Không |
| C | Không thêm row, chỉ dựa vào PacedText/Reasoning/ToolLine | Ít code nhất nhưng khoảng lặng submitted không có phản hồi thị giác | Không |

Người dùng chọn **A**.

## 6. Thiết kế chi tiết

### 6.1 ChatView

- `ChatView` nhận thêm prop `busy?: boolean` (mặc định `false`).
- Suy trạng thái từ `items` + `busy`:
  - `runningTool` = tồn tại part `tool-*` với `state` là `input-streaming | input-available` (đúng điều kiện `isStreaming` đã có, mở rộng cho tool).
  - `streamingText` = tồn tại part `text` với `state === 'streaming'` và `text` khác rỗng.
- Thứ tự ưu tiên đúng như mục 2. Không hiện row khi `busy === false`.
- Row render sau danh sách turn, là `Message align="start"` + `MessageContent`:
  `<div role="status" className="flex items-center gap-2 text-muted-foreground"><Mark state={...} className="size-5" /><span>{label}</span></div>`
- Không truyền animation mới; row xuất hiện/biến mất theo điều kiện.

### 6.2 AgentConsole

- Truyền `busy={busy}` xuống `ChatView` (`apps/web/src/components/agent-console.tsx`).

### 6.3 PromptInput

- Xóa dòng `Model đang trả lời...` và prop `busy` chỉ còn dùng cho nút Dừng (nếu `onStop` còn). Không đổi nút Gửi.

### 6.4 Test

- `apps/web/tests/agent-status-row.test.tsx` (mới): render `ChatView` với
  - `busy` + thread rỗng → "Đang suy nghĩ…";
  - `busy` + text part `streaming` có chữ → "Đang viết…";
  - `busy` + tool part `input-available` → "Đang chạy…";
  - không busy → không có `role="status"`.
- `apps/web/tests/agent-prompt-input.test.tsx`: bỏ assert text "Model đang trả lời", giữ assert nút Dừng.
- `apps/web/tests/agent-console.test.tsx`: thêm một case tích hợp: gửi câu hỏi khi chat `submitted` → row status trong thread, không có text đó trong form.

## 7. Quyết định đã chốt (call của tôi, bạn có thể đính chính)

1. Nút Dừng ở lại khung nhập; chỉ bỏ text status.
2. Ưu tiên tool > text > mặc định khi chọn label.
3. Row dùng `Mark` sẵn có, không tạo mascot mới.
4. `ChatView` nhận `busy` thay vì tự đọc console store, để component vẫn presentational và dễ test.
