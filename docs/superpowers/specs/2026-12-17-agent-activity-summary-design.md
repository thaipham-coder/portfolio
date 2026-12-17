# Tóm tắt hoạt động của agent — design ngắn

## Intent

Sau khi agent trả lời xong, hiện một dòng nhỏ: **`Đã xong · 4.2s · 3 công cụ`**. Giữ nguyên các dòng reasoning/tool trace, mở chi tiết **chỉ khi người dùng bấm** (hiện đã `defaultOpen={false}`).

## Tại sao

- Nhãn `Hoàn tất` trên mỗi dòng là trạng thái của **một tool call**, không phải của câu trả lời. Nhiều tool → nhiều `Hoàn tất`, dễ đọc nhầm là agent đã xong.
- Người dùng muốn biết "agent tốn bao lâu, dùng bao nhiêu công cụ" thay vì đọc từng bước tracing.
- Không muốn tự động mở nội dung suy nghĩ.

## Goals

1. Reasoning và trace vẫn thu gọn mặc định; chỉ mở bằng click.
2. Hiện tóm tắt **sau khi turn kết thúc** (`settled && !busy`), không hiện sớm lúc tool vừa trả output.
3. Đếm số tool part của message và đo thời gian từ lúc message xuất hiện đến lúc xong.

## Non-goals / giới hạn

- Không đổi cấu trúc `UIMessage` của AI SDK, không thêm timestamp từ server, không thêm dependency.
- AI SDK **không cung cấp timestamp** trong part → phải tự đo ở client.
- Session khôi phục từ bản cũ không có thời gian đo được → chỉ hiện số công cụ, bỏ phần thời gian.
- Không đổi nhãn `Hoàn tất` của tool ( đó là câu hỏi giải thích, không phải yêu cầu đổi ).

## Cách tiếp cận

- **A (chọn):** giữ trace/reasoning + thêm dòng tóm tắt. Ưu: không mất chi tiết, khớp yêu cầu "chỉ mở khi bấm". Nhược: cần lưu thời gian.
- **B (loại):** thay hẳn các dòng bằng một dòng tóm tắt. Gọn nhưng mất chi tiết từng bước.

## Thiết kế

- Helper thuần `src/components/agent/activity-summary.ts`:
  - `Map<string, Timing>` keyed theo **`message.id`** — id ổn định trong suốt stream, còn object message thì bị thay thế ở mỗi chunk (`syncMessages` so sánh `message !== message`). Mỗi timing: `{ startedAt, doneAt?, sawUnsettled }`. Map cấp module để sống qua lúc chuyển mode (ChatView bị unmount/remount).
  - `trackActivity(messageId, settled, busy)`: ghi `startedAt` lần đầu; đánh dấu `sawUnsettled` khi **chính message này** chưa settle (không dùng `busy` global — nếu dùng, một message cũ đã xong sẽ bị gán thời gian giả ở turn tiếp theo); ghi `doneAt` một lần khi `settled && !busy && sawUnsettled`. `busy` chỉ chặn đóng sớm lúc tool trả output trước khi có text. Trả `{ durationMs }` chỉ khi có `doneAt`. Không dọn Map — quy mô app nhỏ, id chỉ tăng theo số tin nhắn.
  - `formatActivity(durationMs, toolCount)`: `"Đã xong · 4.2s · 3 công cụ"` hoặc `"Đã xong · 3 công cụ"` khi không có thời gian.
- `ChatView`: tính `toolCount` từ các part `tool-*` của message, gọi `trackActivity`, truyền summary xuống `ChatTurn`.
- `ChatTurn`: render dòng tóm tắt sau các part, **trước** card và chip gợi ý. Dùng class `text-xs text-muted-foreground`.
- `ReasoningLine` / `ToolLine`: giữ nguyên `defaultOpen={false}`.

## Test

- Unit: summary chỉ hiện khi `settled && !busy`; tool count đúng; message cũ (không `sawBusy`) chỉ hiện count; format `4.2s`.
- Unit regression: reasoning và tool output đều đóng mặc định.
- E2E: sau câu trả lời có dòng tóm tắt; nội dung reasoning không hiện cho đến khi click.

## Files

- `src/components/agent/activity-summary.ts` (mới)
- `src/components/agent/chat-view.tsx`
- `tests/agent-activity-summary.test.tsx` (mới)
- `tests/tool-line.test.tsx` / `tests/agent-markdown.test.tsx` (bổ sung regression nếu cần)
- `e2e/agent-chat.mock.spec.ts`

## Size

Nhỏ/trung bình: 1 helper thuần ~30 dòng, vài dòng trong `ChatView`/`ChatTurn`, ~5 test.
