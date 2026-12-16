# Answer Cards Agent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay agent điều khiển UI của portfolio bằng agent chỉ đọc dữ liệu, trả lời 1–2 câu kèm thẻ UI render từ component presentational và follow-up chip.

**Architecture:** Giữ nguyên shell 2 chế độ, session và form đặt lịch trên `main`. Bộ tool 8 cái điều khiển đổi thành 5 tool đọc trả object có cấu trúc; `useChat` nhận output đó, `ToolWidget` render component presentational sau phần text trong `ChatView`, follow-up chọn theo tool cuối. Gỡ toàn bộ bridge `@ui-sdk`, policy, WebMCP, confirm, highlight.

**Tech Stack:** pnpm monorepo, Next.js 16.5.1, React 19.3.1, `ai@7.1.5`, Zod, shadcn (`@thaipham-coder/ui`), Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-17-answer-cards-design.md` (đọc cùng plan này; spec là authority).

**Paths:** Đường dẫn trong mục **Files** tính từ gốc monorepo `C:\Users\admin\portfolio\portfolio`. Lệnh `git` chạy từ gốc repo `C:\Users\admin\portfolio` nên thêm prefix `portfolio/` khi `git add`.

## Global Constraints

- Chạy từ `C:\Users\admin\portfolio\portfolio`; kiểm chứng mỗi task: `pnpm turbo run lint typecheck test build`.
- Next 16.5.1 / React 19.3.1; `ai@7.1.5` yêu cầu Node >= 22. Không nâng version.
- Không đổi CI/CD, credentials, DNS, palette/token, route, shell 2 chế độ, session, `/api/availability`, `/api/book`.
- Không hiển thị email/phone; đặt lịch chỉ qua Cal.com; không gửi lịch từ chat.
- Không thêm auth/rate-limit vào code app; không thêm saved-answers/safety/BM25; không sửa spec/plan/HANDOFF cũ.
- Tên tool đúng: `get_profile`, `get_experience`, `get_projects`, `search_blog`, `get_availability`. `date` của `get_availability` là `z.string().regex(/^\d{4}-\d{2}-\d{2}$/)`.
- Ngày hôm nay trong prompt: `new Date().toISOString().slice(0, 10)`.
- Chuỗi lỗi slots đúng: `Không tải được khung giờ trống. Vui lòng thử lại.` (hiện ở `booking-section.tsx:90`).
- Gỡ hoàn toàn `@ui-sdk/core`, `@ui-sdk/react` khỏi source, `package.json` và lockfile.

## Review Focus

| Input / condition | Hành vi mong đợi | Test pinned ở |
|---|---|---|
| Người dùng yêu cầu đổi theme / lọc dự án / cuộn trang / mở link / đặt lịch | Agent từ chối ngắn gọn, nói người dùng tự dùng điều khiển trên trang; không gọi tool, không nói "đã làm" | Task 1 `tests/system-prompt.test.ts` |
| Tool trả object có cấu trúc | Cùng object vừa là fact cho model ở lượt sau, vừa là props của thẻ; output không phải ack rỗng | Task 1 `tests/model-tools.test.ts`, Task 3 `tests/tool-widget.test.tsx` |
| Thẻ trong câu trả lời | Thẻ đứng **sau** text, không đứng trước; chỉ thẻ của tool cuối có card | Task 3 `tests/tool-widget.test.tsx` |
| `get_availability` thiếu/sai date hoặc Cal.com lỗi | Trả `{ date, slots: [], error }` với chuỗi đúng; agent nói không tải được, không bịa slot | Task 1 `tests/model-tools.test.ts`, Task 3 `tests/tool-widget.test.tsx` |
| Thẻ đặt lịch bị click | Chỉ mở form trên Trang (`onOpenBooking`), **không** gọi `/api/book` | Task 3 `tests/tool-widget.test.tsx` |

## Execution control (subagent-driven)

- Mỗi task: 1 implementer subagent (không spawn subagent con) → BASE = `git rev-parse HEAD` → review package → 1 task reviewer (spec compliance + code quality) → fix loop nếu cần → ghi ledger. Không chạy implementer song song.
- Dùng worktree riêng theo `using-git-worktrees`; ledger `progress.md` trong workspace của plan; final whole-branch review sau Task 4.
- Mọi ruling/ambiguity ghi ledger dạng `Ruling: ... — ... — ...`. Dừng chỉ cho: thao tác phá hủy, security-sensitive, side effect ngoài worktree (merge/push/publish), hoặc plan không còn đường đi.

---

## File Structure (locked)

| File | Trách nhiệm |
|---|---|
| `apps/web/src/agent/model/tools.ts` | Khai báo 5 tool đọc; **xóa** `toConsoleCommand` |
| `apps/web/src/agent/model/read-tools.ts` (mới) | `runReadTool(name, input, deps)` thuần, trả `ReadToolOutput` |
| `apps/web/src/agent/model/system-prompt.ts` | `buildSystemPrompt()` mới |
| `apps/web/src/app/api/agent-chat/route.ts` | Bỏ `toolApproval`; giữ `maxDuration = 60` |
| `apps/web/src/components/agent/use-agent-console.tsx` | Chạy read-tool thay `runCommand`; nhận `profile/posts/onOpenBooking`; trim `HELP` |
| `apps/web/src/components/agent/console-parser.ts` | Chỉ `/help`, `/clear` |
| `apps/web/src/components/agent/types.ts` | Bỏ `AgentLike`, bỏ `addToolApprovalResponse`; giữ `ChatPartLike` |
| `apps/web/src/components/app-shell.tsx` | Truyền `profile`, `posts`, `onOpenBooking={() => navigate('book')}`; bỏ `SiteNavBridge` |
| `apps/web/src/components/agent-console.tsx` | Truyền `onOpenBooking` xuống `ChatView` |
| `apps/web/src/lib/llms-txt.ts` | Bỏ câu nhắc MCP `navigate_section` |
| `apps/web/src/components/presentational/{experience-list,post-list,project-cards,booking-summary}.tsx` (mới) | Markup thuần, nhận props |
| `apps/web/src/components/agent/tool-widget.tsx` (mới, thay `tool-card.tsx`) | `widgetForOutput` + `ToolWidget` |
| `apps/web/src/components/agent/chat-view.tsx` | Render widget sau vòng `map` parts |
| `apps/web/src/components/agent/follow-ups.ts` | Map 5 tool đọc |

---

### Task 1: Đổi tool điều khiển thành tool đọc dữ liệu (model + client + console)

**Files:**
- Create: `apps/web/src/agent/model/read-tools.ts`
- Modify: `apps/web/src/agent/model/tools.ts`, `apps/web/src/agent/model/system-prompt.ts`, `apps/web/src/app/api/agent-chat/route.ts`, `apps/web/src/components/agent/use-agent-console.tsx`, `apps/web/src/components/agent/console-parser.ts`, `apps/web/src/components/agent/types.ts`, `apps/web/src/components/app-shell.tsx`, `apps/web/src/components/agent-console.tsx`, `apps/web/src/lib/llms-txt.ts`
- Test: rewrite `apps/web/tests/model-tools.test.ts`, `apps/web/tests/system-prompt.test.ts`, `apps/web/tests/agent-chat-route.test.ts`, `apps/web/tests/console-parser.test.ts`, `apps/web/tests/agent-console-state.test.tsx`, `apps/web/tests/agent-sessions.test.tsx`, `apps/web/tests/agent-console.test.tsx`; update `apps/web/tests/app-shell.test.tsx`, `apps/web/tests/pages.test.tsx`, `apps/web/tests/llms-txt.test.ts`

**Interfaces:**
- Consumes: `Profile`/`Project` từ `apps/web/src/data/profile.ts`; `Post` từ `@thaipham-coder/blog`; `Slot` từ `@thaipham-coder/scheduling`; `availability` từ `apps/web/src/config/availability.ts`.
- Produces:
  - `agentTools` — keys đúng 5 tên ở Global Constraints; `get_projects` input `{ slugs?: string[] }`, `search_blog` input `{ query: string }`, `get_availability` input `{ date: string }`; không tool nào có `execute`.
  - `runReadTool(name: string, input: unknown, deps: { profile: Profile; posts: Post[]; fetchSlots?: (date: string) => Promise<{ slots: Slot[]; error?: string }> }): Promise<ReadToolOutput>` với
    `ReadToolOutput = { kind: 'profile'; name; role; bio; location; education; quote } | { kind: 'experience'; experiences: Experience[]; education: string } | { kind: 'projects'; items: Project[] } | { kind: 'blog'; items: Post[] } | { kind: 'availability'; date; slots: Slot[]; timezone; error?: string } | { kind: 'error'; message: string }`.
  - `AgentConsoleProvider({ chat?, profile, posts, onOpenBooking, children })`; `AgentConsoleStore` có thêm `onOpenBooking: () => void`.
  - `buildSystemPrompt(): string`; `parseConsoleCommand` chỉ trả `help | clear | error`.

- [ ] **Step 1: Viết test failing cho contract tool**

```ts
// apps/web/tests/model-tools.test.ts
it('khai báo đúng 5 tool đọc, không tool điều khiển', () => {
  expect(Object.keys(agentTools)).toEqual([
    'get_profile', 'get_experience', 'get_projects', 'search_blog', 'get_availability',
  ]);
});
it('get_availability bắt date YYYY-MM-DD', () => {
  const parsed = agentTools.get_availability.inputSchema.safeParse({ date: '15-12-2026' });
  expect(parsed.success).toBe(false);
});
it('runReadTool trả object cho model và cho thẻ', async () => {
  const out = await runReadTool('get_projects', { slugs: ['alpha'] }, { profile, posts });
  expect(out).toMatchObject({ kind: 'projects', items: [{ slug: 'alpha' }] });
});
it('get_availability lỗi Cal.com trả chuỗi đúng', async () => {
  const out = await runReadTool('get_availability', { date: '2026-12-17' }, {
    profile, posts,
    fetchSlots: async () => ({ slots: [], error: 'Không tải được khung giờ trống. Vui lòng thử lại.' }),
  });
  expect(out).toEqual({
    kind: 'availability', date: '2026-12-17', slots: [], timezone: availability.timezone,
    error: 'Không tải được khung giờ trống. Vui lòng thử lại.',
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `pnpm --filter web test model-tools`
Expected: FAIL — `runReadTool` chưa tồn tại / keys tool cũ.

- [ ] **Step 3: Implement tool contract**

Trong `apps/web/src/agent/model/tools.ts`: thay `agentTools` bằng 5 tool ở Global Constraints, xóa `BOOK_ACTIONS`, `field`, `toConsoleCommand`. Tool không có `execute`. Trong `read-tools.ts`: implement `runReadTool` — `get_profile` lấy các field text từ `profile`; `get_experience` lấy `profile.experiences` + `profile.education`; `get_projects` lọc `profile.projects` theo `slugs` (không có = tất cả, slug lạ bị bỏ); `search_blog` lọc `posts` theo substring (lowercase) trên `title`/`excerpt`/`tags`; `get_availability` gọi `fetchSlots` (mặc định `fetch('/api/availability?date=...')` rồi `json().slots`, catch → chuỗi lỗi đúng). Input lạ trả `{ kind: 'error', message }`. Không đưa credit/key vào output.

- [ ] **Step 4: Viết test failing cho prompt + route + console**

```ts
// apps/web/tests/system-prompt.test.ts
it('prompt chèn ngày hôm nay và dạy từ chối điều khiển UI', () => {
  const prompt = buildSystemPrompt();
  expect(prompt).toContain(new Date().toISOString().slice(0, 10));
  expect(prompt).toContain('get_availability');
  expect(prompt).toMatch(/không (thay đổi|điều khiển)|tự thao tác/);
});
// apps/web/tests/agent-chat-route.test.ts
it('không còn toolApproval cho book_submit', async () => {
  const source = await readFile('src/app/api/agent-chat/route.ts', 'utf8');
  expect(source).not.toContain('toolApproval');
  expect(source).toContain('maxDuration = 60');
});
// apps/web/tests/console-parser.test.ts
it('chỉ nhận /help và /clear', () => {
  expect(parseConsoleCommand('/go blog').kind).toBe('error');
  expect(parseConsoleCommand('/act theme dark').kind).toBe('error');
  expect(parseConsoleCommand('/help').kind).toBe('help');
  expect(parseConsoleCommand('/clear').kind).toBe('clear');
});
```

- [ ] **Step 5: Implement prompt, route, console core**

`buildSystemPrompt()`: lấy `today`, `toolNames = Object.keys(agentTools).join(', ')`, câu bio đầu của `profile`; rules — gọi tool trước khi nói fact, 1–2 câu tiếng Việt, in đậm tên riêng, không heading/list/emoji, **không nhắc thẻ**, thiếu data thì nói không có thông tin, yêu cầu điều khiển UI thì từ chối ngắn + hướng dẫn dùng điều khiển trên trang. Bỏ import `SECTIONS`, `availability.workdays`. `route.ts`: xóa block `toolApproval`, giữ phần còn lại. `console-parser.ts`: giữ `fail`, `tail`, `parseConsoleCommand` chỉ 2 case + default error. `types.ts`: xóa `AgentLike` và `addToolApprovalResponse`; giữ nguyên `ChatPartLike` (vẫn có `output`).

`use-agent-console.tsx`: `handleReadToolCall({ toolCall, profile, posts, addToolOutput })` gọi `runReadTool(toolCall.toolName, toolCall.input, { profile, posts, fetchSlots: ... })` rồi `addToolOutput({ tool, toolCallId, output })`; lỗi → `state: 'output-error'`. Xóa hoàn toàn: nhánh `snapshot/query/act` của `runParsedCommand`, `getAgent`, `requestConfirmation`, `highlightAgentTarget`, `CONFIRM`, `toConsoleCommand`, `agent` prop, `addToolApprovalResponse` ref + `approvalHandled`, `toolCallDisposition`, `holdsForApprovedToolRun`, import `CONFIRM`. `HELP` còn 2 dòng `/help`, `/clear`; `sendAutomaticallyWhen` chỉ `lastAssistantMessageIsCompleteWithToolCalls`. `onOpenBooking` không cần trong handler — chỉ đưa vào store cho Task 3. `AgentConsoleProvider` nhận `profile`, `posts`, `onOpenBooking` và đưa `onOpenBooking` vào store. `app-shell.tsx`: truyền 3 props đó, bỏ import/render `SiteNavBridge`, bỏ `detailExists` (không còn ai dùng). `agent-console.tsx`: lấy `onOpenBooking` từ store, truyền xuống `ChatView`. `llms-txt.ts`: bỏ câu "Agent có thể điều hướng section bằng tool MCP `navigate_section`.".

- [ ] **Step 6: Chạy test task 1, xác nhận PASS**

Run: `pnpm --filter web test model-tools system-prompt agent-chat-route console-parser agent-console agent-sessions agent-console-state app-shell pages llms-txt`
Expected: PASS (các test cũ `/go`, `/act`, `book_submit` đã được rewrite theo contract mới).

- [ ] **Step 7: Full check + commit**

Run: `pnpm turbo run lint typecheck test build` từ gốc monorepo.
Then:
```bash
git add portfolio/apps/web/src portfolio/apps/web/tests portfolio/apps/web/e2e
git commit -m "feat(web): swap agent control tools for read-only data tools"
```

---

### Task 2: Tách component presentational khỏi state trang

**Files:**
- Create: `apps/web/src/components/presentational/experience-list.tsx`, `post-list.tsx`, `project-cards.tsx`, `booking-summary.tsx`
- Modify: `apps/web/src/components/content-view.tsx`, `apps/web/src/components/blog-section.tsx`, `apps/web/src/components/projects-section.tsx`, `apps/web/src/components/booking-section.tsx`
- Test: rewrite `apps/web/tests/content-view.test.tsx`, `apps/web/tests/blog-section.test.tsx`, `apps/web/tests/projects-section.test.tsx`, `apps/web/tests/booking-form.test.tsx`; update `apps/web/tests/booking-control.test.tsx`

**Interfaces:**
- Consumes: `Experience`, `Project`, `Profile` từ `@/data/profile`; `Post` từ `@thaipham-coder/blog`; `Slot` từ `@thaipham-coder/scheduling`.
- Produces (component thuần, không fetch/effect/bridge):
  - `ExperienceList({ experiences: Experience[]; education: string }): JSX.Element`
  - `PostList({ posts: Post[]; expandedKey?: string | null; onExpand?: (key: string | null) => void }): JSX.Element`
  - `ProjectCards({ projects: Project[]; expandedSlug?: string | null; onExpand?: (slug: string | null) => void }): JSX.Element`
  - `BookingSummary({ date: string; slots: Slot[]; timezone: string; error?: string; slotsLoading?: boolean; onOpenBooking?: () => void }): JSX.Element` — **không** có submit, không gọi `/api/book`; nút (nếu có) chỉ gọi `onOpenBooking`. `error` và `slotsLoading` hiện dòng báo lỗi/đang tải y hệt `BookingForm.tsx:207–212`.

- [ ] **Step 1: Viết test failing cho component thuần**

```tsx
// apps/web/tests/content-view.test.tsx
it('ExperienceList render đủ kinh nghiệm và học vấn mà không cần bridge', () => {
  render(<ExperienceList experiences={profile.experiences} education={profile.education} />);
  for (const item of profile.experiences) {
    expect(screen.getByText(item.company)).toBeTruthy();
    expect(screen.getByText(item.role)).toBeTruthy();
  }
  expect(screen.getByText(profile.education)).toBeTruthy();
});
// apps/web/tests/booking-form.test.tsx
it('BookingSummary không gọi /api/book dù có slot', () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  render(<BookingSummary date="2026-12-17" slots={[slot]} timezone="Asia/Ho_Chi_Minh" />);
  expect(fetchSpy).not.toHaveBeenCalledWith('/api/book', expect.anything());
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `pnpm --filter web test content-view booking-form`
Expected: FAIL — component chưa tồn tại.

- [ ] **Step 3: Tách markup**

Tạo 4 file presentational, copy nguyên markup từ các vị trí: `content-view.tsx:92–121` (`ExperienceList`), `blog-section.tsx:40–100` (`PostList`), `projects-section.tsx` phần danh sách card (`ProjectCards`), `BookingForm.tsx:171–200` + `:147–169` (`BookingSummary` — bỏ `handleSubmit`/`submitting`/`confirmation`, giữ `<dl>` và danh sách slot + dòng lỗi). Không import primitive, `getAgent`, `requestConfirmation`. Dùng chung class/tag/style cũ để giữ nhận diện.

- [ ] **Step 4: Dùng lại component ở trang**

`content-view.tsx`: thay đoạn `<ol>` experience + khối học vấn bằng `<ExperienceList .../>`, giữ `<section id="experience">` + `SectionHeading`. `blog-section.tsx`: giữ wrapper `<section>`, heading, gọi `<PostList posts={posts} expandedKey={expandedKey} onExpand={onExpand}/>`. `projects-section.tsx`: giữ filter UI (tạm thời vẫn bọc `ProjectFilterAgentControl` đến Task 4), gọi `<ProjectCards .../>`; trỏ `onExpand` vào `ProjectCards`. `booking-section.tsx`: giữ draft/slots/fetch/reset/`formKey` và wrapper `BookingAgentControl` (đến Task 4), chỉ đổi chỗ `BookingForm` nhận props từ `BookingSection`. Trong `BookingForm.tsx`, thay đoạn `<dl>` + danh sách slot (`BookingForm.tsx:172–253`) bằng `<BookingSummary date={value.date} slots={slots} timezone={availability.timezone} slotsLoading={slotsLoading} slotsError={slotsError} />`; `handleSubmit`, `submitting`, `confirmation` và nút submit vẫn nằm trong `BookingForm`. `BookingSummary` nhận thêm `slotsLoading?: boolean`. Không xóa `/api/book`.

- [ ] **Step 5: Chạy test + full check + commit**

Run: `pnpm --filter web test content-view blog-section projects-section booking-form booking-control`
Expected: PASS.
Run: `pnpm turbo run lint typecheck test build`.
```bash
git add portfolio/apps/web/src portfolio/apps/web/tests
git commit -m "refactor(web): extract presentational portfolio components"
```

---

### Task 3: Thẻ inline trong câu trả lời + follow-up

**Files:**
- Create: `apps/web/src/components/agent/tool-widget.tsx`
- Delete: `apps/web/src/components/agent/tool-card.tsx`
- Modify: `apps/web/src/components/agent/chat-view.tsx`, `apps/web/src/components/agent-console.tsx`, `apps/web/src/components/agent/follow-ups.ts`
- Test: create `apps/web/tests/tool-widget.test.tsx`; rewrite `apps/web/tests/follow-ups.test.ts`; delete `apps/web/tests/tool-card.test.tsx`

**Interfaces:**
- Consumes: `ReadToolOutput` (Task 1), `ExperienceList`/`PostList`/`ProjectCards`/`BookingSummary` (Task 2), `onOpenBooking` từ store (Task 1).
- Produces:
  - `widgetForOutput(output: unknown): { kind: 'experience' | 'projects' | 'blog' | 'availability' } | undefined` — nhận `output.kind` thuộc `ReadToolOutput`; `profile`/`error` → `undefined`.
  - `ToolWidget({ output, onOpenBooking }: { output: unknown; onOpenBooking?: () => void }): JSX.Element | null` — switch theo `kind`, truyền `experiences/education`, `items`, `items`, `{date, slots, timezone, error, onOpenBooking}`; validate field theo shape trước khi render (object lạ → `null`).
  - `followUpsFor(toolNames: readonly string[]): readonly string[]` — map đúng 5 tool; tối đa 3, unique, theo tool **cuối** có map.

- [ ] **Step 1: Viết test failing cho widget**

```tsx
// apps/web/tests/tool-widget.test.tsx
it('render thẻ từ output, không cần profile/posts truyền vào', () => {
  render(<ToolWidget output={{ kind: 'projects', items: [project] }} />);
  expect(screen.getByText(project.title)).toBeTruthy();
});
it('không render thẻ cho get_profile', () => {
  const { container } = render(<ToolWidget output={{ kind: 'profile', name: 'X' }} />);
  expect(container.firstChild).toBeNull();
});
it('thẻ đặt lịch chỉ gọi onOpenBooking, không gọi /api/book', () => {
  const onOpenBooking = vi.fn();
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  render(<ToolWidget output={{ kind: 'availability', date: '2026-12-17', slots: [slot], timezone: 'Asia/Ho_Chi_Minh' }} onOpenBooking={onOpenBooking} />);
  fireEvent.click(screen.getByRole('button', { name: /mở form đặt lịch/i }));
  expect(onOpenBooking).toHaveBeenCalledTimes(1);
  expect(fetchSpy).not.toHaveBeenCalledWith('/api/book', expect.anything());
});
it(' widgetForOutput nhận output lỗi slots', () => {
  expect(widgetForOutput({ kind: 'availability', date: '2026-12-17', slots: [], timezone: 'UTC', error: 'Không tải được khung giờ trống. Vui lòng thử lại.' })?.kind).toBe('availability');
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `pnpm --filter web test tool-widget`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Implement widget + follow-ups**

`widgetForOutput` trả `undefined` cho `profile`/`error` và cho object sai shape. `ToolWidget` render component tương ứng; `availability` truyền `error` vào `BookingSummary` và `onOpenBooking` cho nút. `follow-ups.ts`:
```ts
const BY_TOOL = {
  get_profile: ['Dự án nổi bật nhất?', 'Kinh nghiệm của bạn?', 'Có bài blog nào mới?'],
  get_experience: ['Dự án nổi bật nhất?', 'Có bài blog nào mới?', 'Cách đặt lịch?'],
  get_projects: ['Kinh nghiệm của bạn?', 'Có bài blog nào mới?', 'Cách đặt lịch?'],
  search_blog: ['Dự án nổi bật nhất?', 'Kinh nghiệm của bạn?', 'Cách đặt lịch?'],
  get_availability: ['Xem lịch trống ngày mai?', 'Dự án nổi bật nhất?', 'Cách đặt lịch?'],
} as const;
```
`followUpsFor` giữ logic cũ: `reverse().find(map)`, unique, `slice(0, 3)`.

- [ ] **Step 4: Render widget sau text**

Trong `ChatTurn` (`chat-view.tsx:73`), bỏ import `ToolCard`, bỏ `<ToolCard>` trong nhánh tool part. Sau vòng `message.parts.map(...)` và **trước** block follow-up, tính part có widget cuối cùng rồi render chính output của nó:
```ts
const widgetPart = [...message.parts].reverse().find(
  (part) => part.type.startsWith('tool-') && part.state === 'output-available' && widgetForOutput(part.output) !== undefined,
);
```
Render `{widgetPart ? <ToolWidget output={widgetPart.output} onOpenBooking={onOpenBooking} /> : null}`. `ChatView` nhận prop `onOpenBooking?: () => void`; `ThreadTurn` và `ChatTurn` truyền xuống. `AgentConsole` truyền `onOpenBooking` từ store. Chỉ render cho assistant message, không render cho user.

- [ ] **Step 5: Viết test failing chỗ render**

```tsx
it('thẻ đứng sau text, trước follow-up', () => {
  const { container } = render(
    <ChatView items={[{
      kind: 'chat', id: 'chat:1',
      message: { id: 'm1', role: 'assistant', parts: [
        { type: 'tool-get_projects', state: 'output-available', output: { kind: 'projects', items: [project] } },
        { type: 'text', text: 'Năm dự án, nổi bật là Alpha.' },
      ] },
    }]} emptyLabel="" onFollowUp={vi.fn()} />,
  );
  const text = screen.getByText('Năm dự án, nổi bật là Alpha.');
  const card = screen.getByText(project.title);
  expect(text.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(container.querySelectorAll('[data-slot="message-content"]').length).toBe(1);
});
```

- [ ] **Step 6: Chạy test + full check + commit**

Run: `pnpm --filter web test tool-widget follow-ups chat-view agent-console`
Expected: PASS.
Run: `pnpm turbo run lint typecheck test build`.
```bash
git add portfolio/apps/web/src portfolio/apps/web/tests
git commit -m "feat(web): render answer cards inline with follow-up chips"
```

---

### Task 4: Gỡ bridge `@ui-sdk`, policy, WebMCP, confirm, highlight + dọn test/E2E

**Files:**
- Delete source: `apps/web/src/agent/agent.ts`, `apps/web/src/agent/policy.ts`, `apps/web/src/agent/confirm.tsx`, `apps/web/src/agent/highlight.ts`, `apps/web/src/agent/register-webmcp.tsx`, `apps/web/src/agent/primitives/theme-control.tsx`, `project-filter-control.tsx`, `booking-control.tsx`, `booking-submit-control.tsx`, `site-nav-control.tsx`, `apps/web/src/components/theme-bridge.tsx`, `apps/web/src/components/site-nav-bridge.tsx`
- Modify: `apps/web/src/app/layout.tsx`, `apps/web/src/app/globals.css`, `apps/web/package.json`, `pnpm-lock.yaml`, `apps/web/src/components/theme-switch.tsx`, `apps/web/src/components/mode-switch.tsx`, `apps/web/src/components/agent/agent-welcome.tsx`, `apps/web/src/agent/README.md`, `apps/web/e2e/agent-chat.mock.spec.ts`, `apps/web/e2e/agent-chat.live.spec.ts`
- Delete test: `apps/web/tests/policy.test.ts`, `webmcp.test.tsx`, `theme-control.test.tsx`, `theme-bridge.test.tsx`, `project-filter-control.test.tsx`, `site-nav-control.test.tsx`, `site-nav-bridge.test.tsx`, `booking-control.test.tsx`, `booking-submit.test.tsx`, `confirm.test.tsx`, `highlight.test.ts`, `model-constraints.test.ts`, `agent-approval.test.tsx`, `agent-tool-call-order.test.ts`, `agent-trace.test.tsx`
- Update test: `apps/web/tests/tokens.test.ts`, `apps/web/tests/agent-welcome.test.tsx`, `apps/web/tests/meeting-url.test.ts`

**Interfaces:**
- Consumes: không còn gì từ Task 1–3 (đây là task dọn).
- Produces: không có import `@ui-sdk` nào trong repo; `ConfirmProvider` không còn trong `layout.tsx`; E2E hỏi nội dung thay vì điều khiển.

- [ ] **Step 1: Viết test failing cho phần dọn**

```ts
// apps/web/tests/tokens.test.ts
it('không còn selector highlight của agent', () => {
  const css = readFileSync('src/app/globals.css', 'utf8');
  expect(css).not.toContain('[data-agent-active]');
});
it('không còn dependency @ui-sdk', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  expect(pkg.dependencies?.['@ui-sdk/core']).toBeUndefined();
  expect(pkg.dependencies?.['@ui-sdk/react']).toBeUndefined();
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `pnpm --filter web test tokens`
Expected: FAIL — vẫn còn selector/dependency.

- [ ] **Step 3: Gỡ code**

Xóa file ở danh sách Delete. `layout.tsx`: bỏ import và `<ConfirmProvider>` (giữ children). `globals.css`: bỏ block `[data-agent-active]`. `package.json`: bỏ `@ui-sdk/core`, `@ui-sdk/react`; chạy `pnpm install --lockfile-only` từ gốc monorepo để cập nhật lockfile. `theme-switch.tsx`/`mode-switch.tsx` vẫn dùng `SPRING` riêng — không gộp (ngoài scope). `agent-welcome.tsx:44–45`: sửa thành "Hỏi mình về kinh nghiệm, dự án hay bài viết của Hồng Thái." (bỏ "hoặc nhờ mình điều hướng trang"). `agent/README.md`: thay mô tả bridge bằng mô tả ngắn 5 tool đọc + thẻ inline (giữ các rule deploy/credentials).

- [ ] **Step 4: Dọn test và E2E**

Xóa test theo danh sách. `agent-welcome.test.tsx`: assert text mới. `meeting-url.test.ts`: giữ nguyên logic meeting URL của form, bỏ assert link `/open meeting`. E2E mock: thay kịch bản `book_submit` bằng "hỏi dự án → có thẻ + 3 chip follow-up"; E2E live: thay prompt đặt lịch bằng "Show me his projects" (tiếng Việt: "Dự án nổi bật nhất?") và assert có thẻ. Không xóa E2E folder.

- [ ] **Step 5: Toàn bộ kiểm chứng**

Run: `pnpm turbo run lint typecheck test build` từ `C:\Users\admin\portfolio\portfolio`.
Expected: PASS, không còn import `@ui-sdk` (`grep -r "@ui-sdk" apps/web/src` trống).
Run E2E mock: `pnpm --filter web test:e2e` (script có sẵn trong `apps/web/package.json:13`, chạy `e2e/agent-chat.mock.spec.ts`). Không chạy `test:e2e:live` trong CI vì cần key mạng.

- [ ] **Step 6: Commit + final review input**

```bash
git add portfolio/apps/web portfolio/pnpm-lock.yaml
git commit -m "chore(web): remove agent UI-control bridge and legacy tests"
```
Sau commit này: chạy final whole-branch review theo `references/final-review.md`, phạm vi `fb603b7..HEAD` (cả 4 commit của plan), trên model mạnh nhất. Không merge/push khi chưa có lệnh từ người dùng.
