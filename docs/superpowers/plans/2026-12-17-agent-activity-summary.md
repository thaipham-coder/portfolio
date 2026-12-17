# Agent Activity Summary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hiện dòng `Đã xong · 4.2s · 3 công cụ` sau mỗi câu trả lời của agent, trong khi reasoning/tool vẫn thu gọn và chỉ mở khi người dùng bấm.

**Architecture:** Một helper thuần đo thời gian theo `message.id` (Map cấp module, sống qua lúc ChatView unmount khi đổi mode) và format chuỗi tiếng Việt. `ChatTurn` gọi helper rồi render dòng tóm tắt khi `settled && !busy`. Không đụng `UIMessage`, không thêm dependency, không đổi server.

**Tech Stack:** Next 16.5.1, React 19.3.1, `ai@7.1.5`, `@ai-sdk/react@4.0.201`, vitest 5 + jsdom, `@playwright/test`, pnpm 9.

**Spec:** `docs/superpowers/specs/2026-12-17-agent-activity-summary-design.md`

## Global Constraints

- Copy cố định: `Đã xong · {n}s · {count} công cụ`; khi không đo được thời gian: `Đã xong · {count} công cụ`.
- Không đổi nhãn `Hoàn tất` của tool (`describeToolPart` giữ nguyên).
- ReasoningLine/ToolLine giữ `defaultOpen={false}` — chỉ mở bằng click.
- Chỉ render summary khi `settled && !busy` (SDK `status === 'ready'`).
- Timing keyed bằng `message.id` (object message bị thay thế mỗi chunk), lưu trong `Map` cấp module, không dọn.
- Không thêm dependency; không đổi cấu trúc `UIMessage`; không lấy timestamp từ server.
- **Một commit gộp duy nhất** ở cuối Task 3, gồm cả fix bug #1 (gating chip theo `busy`) đã làm trước đó — theo ý người dùng.

## Review Focus

- Session cũ khôi phục (message chưa từng `unsettled`) → không hiện thời gian giả ở turn sau, chỉ hiện số công cụ → Task 1 test case 4 + test "message đã xong từ trước không tự có thời gian khi có turn mới".
- Message object bị thay thế khi stream nhưng `id` giữ nguyên → timing không reset → Task 2 integration test dùng object khác cùng id.
- Tool vừa trả output, text chưa bắt đầu (`busy` vẫn true) → chưa hiện summary → Task 2 test first render.
- Không dùng tool nào → vẫn hiện `0 công cụ` → Task 1 test case 3.
- Reasoning/tool tự mở là regression → chạy `tests/reasoning-line.test.tsx` và `tests/tool-line.test.tsx` ở Task 3.

---

### Task 1: Helper đo và format

**Files:**
- Create: `apps/web/src/components/agent/activity-summary.ts`
- Test: `apps/web/tests/agent-activity-summary.test.tsx`

**Interfaces:**
- Consumes: không có.
- Produces:
  - `trackActivity(messageId: string, settled: boolean, busy: boolean): { durationMs?: number }`
  - `formatActivity(durationMs: number | undefined, toolCount: number): string`

- [ ] **Step 1: Viết test thất bại** trong `apps/web/tests/agent-activity-summary.test.tsx`, các case:
  1. `formatActivity(4200, 3)` → `'Đã xong · 4.2s · 3 công cụ'`
  2. `formatActivity(1500, 1)` → `'Đã xong · 1.5s · 1 công cụ'`
  3. `formatActivity(undefined, 0)` → `'Đã xong · 0 công cụ'`
  4. `trackActivity('m-old', true, false)` (lần đầu, không thấy busy) → `durationMs === undefined`
  5. Với `vi.spyOn(Date, 'now')`: `trackActivity('m1', false, true)` ở `now=1000`, rồi `now=5200` → `trackActivity('m1', true, false).durationMs === 4200`; gọi lại cùng tham số → vẫn `4200`.
  Dùng id mới cho mỗi test để tránh dính state của test trước.

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- tests/agent-activity-summary.test.tsx`
Expected: FAIL — module không tồn tại.

- [ ] **Step 3: Implement helper**

Trong `apps/web/src/components/agent/activity-summary.ts`:
- `const timings = new Map<string, { startedAt: number; doneAt?: number; sawUnsettled: boolean }>()` cấp module.
- `trackActivity`: tạo entry nếu chưa có (`startedAt: Date.now(), sawUnsettled: false`); nếu `!settled` thì `sawUnsettled = true` (**không** dùng `busy` global — reviewer đã bắt được bug message cũ bị gán thời gian giả); nếu `settled && !busy && sawUnsettled && doneAt === undefined` thì `doneAt = Date.now()`; trả `{ durationMs: doneAt === undefined ? undefined : doneAt - startedAt }`.
- `formatActivity`: dùng `.toFixed(1)` cho giây, nối chuỗi như Global Constraints.

- [ ] **Step 4: Chạy test, xác nhận pass**

Run: `pnpm --filter web test -- tests/agent-activity-summary.test.tsx`
Expected: PASS (5 tests).

- [ ] **Step 5: Không commit riêng** — giữ thay đổi cho commit gộp ở Task 3.

---

### Task 2: Render dòng tóm tắt trong ChatView

**Files:**
- Modify: `apps/web/src/components/agent/chat-view.tsx`
- Test: `apps/web/tests/agent-activity-summary.test.tsx` (thêm integration test)

**Interfaces:**
- Consumes: `trackActivity`, `formatActivity` từ Task 1.
- Produces: dòng summary trong `ChatTurn`, chỉ khi `settled && !busy`.

- [ ] **Step 1: Viết integration test thất bại**, nối vào file test Task 1:
  - `vi.spyOn(Date, 'now').mockReturnValue(1000)`; render `<ChatView items={[{kind:'chat',id:'chat:m1',message:{id:'m1',role:'assistant',parts:[]}}]} emptyLabel="" busy onFollowUp={vi.fn()} />` → assert `queryByText(/Đã xong/)` là `null`.
  - Đổi `now` thành `5200`; `rerender` với **object message mới** nhưng vẫn `id: 'm1'`, parts gồm `{type:'tool-get_projects', state:'output-available', output:{kind:'projects',items:[]}}` và `{type:'text', state:'done', text:'Xong.'}`, `busy={false}`.
  - Assert `screen.getByText('Đã xong · 4.2s · 1 công cụ')` tồn tại.

- [ ] **Step 2: Chạy test, xác nhận fail**

Run: `pnpm --filter web test -- tests/agent-activity-summary.test.tsx`
Expected: FAIL — không tìm thấy dòng summary.

- [ ] **Step 3: Implement trong `ChatTurn`**

Sau khi tính `settled` (đã có trong file), thêm:
- `const toolCount = message.parts.filter((part) => part.type.startsWith('tool-')).length;`
- `const { durationMs } = trackActivity(message.id, settled, busy);`
- Trong JSX, sau vòng `message.parts.map(...)` và trước `{widgetPart ? ... : null}`, thêm:
  `settled && !busy ? <p className="text-xs text-muted-foreground">{formatActivity(durationMs, toolCount)}</p> : null`

- [ ] **Step 4: Chạy test, xác nhận pass**

Run: `pnpm --filter web test -- tests/agent-activity-summary.test.tsx`
Expected: PASS (6 tests).

- [ ] **Step 5: Không commit riêng** — giữ cho commit gộp ở Task 3.

---

### Task 3: E2E, regression, verification và commit gộp

**Files:**
- Modify: `apps/web/e2e/agent-chat.mock.spec.ts`

**Interfaces:**
- Consumes: dòng summary từ Task 2.

- [ ] **Step 1: Thêm assertion E2E**

Trong test `1. a normal prompt renders the assistant markdown`, sau assertion markdown, thêm:
`await expect(page.getByText(/Đã xong · .* công cụ/)).toBeVisible();`

- [ ] **Step 2: Chạy E2E**

Run: `pnpm --filter web test:e2e`
Expected: PASS 7/7 (kèm assertion mới).

- [ ] **Step 3: Chạy regression + full verification**

Run: `pnpm --filter web test -- tests/reasoning-line.test.tsx tests/tool-line.test.tsx`
Expected: PASS — reasoning/tool vẫn `aria-expanded="false"`.

Run: `pnpm --filter web test` → PASS 250/250
Run: `pnpm --filter web lint` → PASS
Run: `pnpm --filter web typecheck` → PASS

- [ ] **Step 4: Commit gộp (ý người dùng)**

```bash
git add \
  docs/superpowers/specs/2026-12-17-agent-activity-summary-design.md \
  docs/superpowers/plans/2026-12-17-agent-activity-summary.md \
  portfolio/apps/web/src/components/agent/chat-view.tsx \
  portfolio/apps/web/src/components/agent/activity-summary.ts \
  portfolio/apps/web/tests/agent-deferred-ui.test.tsx \
  portfolio/apps/web/tests/agent-activity-summary.test.tsx \
  portfolio/apps/web/e2e/agent-chat.mock.spec.ts
git commit -m "feat(web): defer suggestions and summarize agent activity"
```

Không thêm file docs/README/.superpowers/.turbo đang dở của người dùng.
