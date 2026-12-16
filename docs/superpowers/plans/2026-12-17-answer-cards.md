# Answer Cards Agent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the portfolio agent's UI-control tools with read-only data tools: the agent answers in 1–2 sentences and shows a UI card rendered from presentational components, plus follow-up chips.

**Architecture:** Keep the two-mode shell, sessions and booking form from `main` unchanged. The 8 control tools become 5 read tools that return structured objects; `useChat` feeds those outputs to `ToolWidget`, which renders presentational components after the text in `ChatView`; follow-ups are derived from the last tool that ran. Remove the entire `@ui-sdk` bridge, policy, WebMCP, confirm dialog and highlight machinery.

**Tech Stack:** pnpm monorepo, Next.js 16.5.1, React 19.3.1, `ai@7.1.5`, Zod, shadcn (`@thaipham-coder/ui`), Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-17-answer-cards-design.md` (read alongside this plan; the spec is the authority. It is written in Vietnamese, but every binding value is copied into this plan's Global Constraints and Interfaces — no translation is needed to implement).

**Paths:** Paths in **Files** are relative to the monorepo root `C:\Users\admin\portfolio\portfolio`. Git commands run from the repo root `C:\Users\admin\portfolio`, so prefix paths with `portfolio/` in `git add`.

## Global Constraints

- Run from `C:\Users\admin\portfolio\portfolio`; gate every task with `pnpm turbo run lint typecheck test build`.
- Next 16.5.1 / React 19.3.1; `ai@7.1.5` requires Node >= 22. Do not upgrade versions.
- Do not change CI/CD, credentials, DNS, palette/tokens, routes, the two-mode shell, sessions, `/api/availability`, or `/api/book`.
- No email or phone on the site; booking only through Cal.com; never submit a booking from chat.
- Do not add auth/rate-limiting in app code; do not add saved-answers, safety policy or BM25 blog search; do not edit the old spec/plan/HANDOFF files.
- Exact tool names: `get_profile`, `get_experience`, `get_projects`, `search_blog`, `get_availability`. `get_availability`'s `date` is `z.string().regex(/^\d{4}-\d{2}-\d{2}$/)`.
- Today's date in the prompt: `new Date().toISOString().slice(0, 10)`.
- Exact slot error string: `Không tải được khung giờ trống. Vui lòng thử lại.` (currently at `booking-section.tsx:90`).
- Remove `@ui-sdk/core` and `@ui-sdk/react` entirely from source, `package.json` and the lockfile.

## Review Focus

| Input / condition | Expected behavior | Test pinned at |
|---|---|---|
| User asks to change theme, filter projects, scroll the page, open a link or book a slot | Agent declines briefly, tells the user to use the on-page controls; no tool call, no claim of having done it | Task 1 `tests/system-prompt.test.ts` |
| A tool returns a structured object | That same object is both the fact source for the next model turn and the props of the card; output is never a bare ack | Task 1 `tests/model-tools.test.ts`, Task 3 `tests/tool-widget.test.tsx` |
| Card placement in the answer | Card comes **after** the text, never before; only the last tool with a card renders one | Task 3 `tests/tool-widget.test.tsx` |
| `get_availability` with a missing/invalid date or a Cal.com failure | Returns `{ date, slots: [], error }` with the exact string above; agent says slots could not be loaded, never invents slots | Task 1 `tests/model-tools.test.ts`, Task 3 `tests/tool-widget.test.tsx` |
| The booking card's button is clicked | Only calls `onOpenBooking` to show the form on the Trang page; never calls `/api/book` | Task 3 `tests/tool-widget.test.tsx` |

## Execution control (subagent-driven)

- Per task: one implementer subagent (it must not spawn subagents) → record BASE with `git rev-parse HEAD` → review package → one task reviewer (spec compliance + code quality) → fix loop if needed → append to ledger. Never run implementers in parallel.
- Use a separate worktree via `using-git-worktrees`; keep `progress.md` in this plan's workspace; run the final whole-branch review after Task 4.
- Record every ruling/ambiguity in the ledger as `Ruling: ... — ... — ...`. Stop only for: destructive operations, security-sensitive actions, side effects outside the worktree (merge/push/publish), or a plan with no viable path left.

---

## File Structure (locked)

| File | Responsibility |
|---|---|
| `apps/web/src/agent/model/tools.ts` | Declare the 5 read tools; **delete** `toConsoleCommand` |
| `apps/web/src/agent/model/read-tools.ts` (new) | `runReadTool(name, input, deps)` pure function returning `ReadToolOutput` |
| `apps/web/src/agent/model/system-prompt.ts` | New `buildSystemPrompt()` |
| `apps/web/src/app/api/agent-chat/route.ts` | Drop `toolApproval`; keep `maxDuration = 60` |
| `apps/web/src/components/agent/use-agent-console.tsx` | Run read tools instead of `runCommand`; accept `profile/posts/onOpenBooking`; trim `HELP` |
| `apps/web/src/components/agent/console-parser.ts` | Only `/help`, `/clear` |
| `apps/web/src/components/agent/types.ts` | Remove `AgentLike`, remove `addToolApprovalResponse`; keep `ChatPartLike` |
| `apps/web/src/components/app-shell.tsx` | Pass `profile`, `posts`, `onOpenBooking={() => navigate('book')}`; drop `SiteNavBridge` |
| `apps/web/src/components/agent-console.tsx` | Pass `onOpenBooking` down to `ChatView` |
| `apps/web/src/lib/llms-txt.ts` | Drop the sentence mentioning MCP `navigate_section` |
| `apps/web/src/components/presentational/{experience-list,post-list,project-cards,booking-summary}.tsx` (new) | Pure markup with props |
| `apps/web/src/components/agent/tool-widget.tsx` (new, replaces `tool-card.tsx`) | `widgetForOutput` + `ToolWidget` |
| `apps/web/src/components/agent/chat-view.tsx` | Render the widget after the `parts.map(...)` loop |
| `apps/web/src/components/agent/follow-ups.ts` | Map for the 5 read tools |

---

### Task 1: Swap control tools for read-only data tools (model + client + console)

**Files:**
- Create: `apps/web/src/agent/model/read-tools.ts`
- Modify: `apps/web/src/agent/model/tools.ts`, `apps/web/src/agent/model/system-prompt.ts`, `apps/web/src/app/api/agent-chat/route.ts`, `apps/web/src/components/agent/use-agent-console.tsx`, `apps/web/src/components/agent/console-parser.ts`, `apps/web/src/components/agent/types.ts`, `apps/web/src/components/app-shell.tsx`, `apps/web/src/components/agent-console.tsx`, `apps/web/src/lib/llms-txt.ts`
- Test: rewrite `apps/web/tests/model-tools.test.ts`, `apps/web/tests/system-prompt.test.ts`, `apps/web/tests/agent-chat-route.test.ts`, `apps/web/tests/console-parser.test.ts`, `apps/web/tests/agent-console-state.test.tsx`, `apps/web/tests/agent-sessions.test.tsx`, `apps/web/tests/agent-console.test.tsx`; update `apps/web/tests/app-shell.test.tsx`, `apps/web/tests/pages.test.tsx`, `apps/web/tests/llms-txt.test.ts`

**Interfaces:**
- Consumes: `Profile`/`Project` from `apps/web/src/data/profile.ts`; `Post` from `@thaipham-coder/blog`; `Slot` from `@thaipham-coder/scheduling`; `availability` from `apps/web/src/config/availability.ts`.
- Produces:
  - `agentTools` — exactly the 5 names from Global Constraints; `get_projects` input `{ slugs?: string[] }`, `search_blog` input `{ query: string }`, `get_availability` input `{ date: string }`; no tool has an `execute`.
  - `runReadTool(name: string, input: unknown, deps: { profile: Profile; posts: Post[]; fetchSlots?: (date: string) => Promise<{ slots: Slot[]; error?: string }> }): Promise<ReadToolOutput>` where
    `ReadToolOutput = { kind: 'profile'; name; role; bio; location; education; quote } | { kind: 'experience'; experiences: Experience[]; education: string } | { kind: 'projects'; items: Project[] } | { kind: 'blog'; items: Post[] } | { kind: 'availability'; date; slots: Slot[]; timezone; error?: string } | { kind: 'error'; message: string }`.
  - `AgentConsoleProvider({ chat?, profile, posts, onOpenBooking, children })`; `AgentConsoleStore` gains `onOpenBooking: () => void`.
  - `buildSystemPrompt(): string`; `parseConsoleCommand` returns only `help | clear | error`.

- [ ] **Step 1: Write the failing tool-contract tests**

```ts
// apps/web/tests/model-tools.test.ts
it('declares exactly 5 read tools, no control tools', () => {
  expect(Object.keys(agentTools)).toEqual([
    'get_profile', 'get_experience', 'get_projects', 'search_blog', 'get_availability',
  ]);
});
it('get_availability requires a YYYY-MM-DD date', () => {
  const parsed = agentTools.get_availability.inputSchema.safeParse({ date: '15-12-2026' });
  expect(parsed.success).toBe(false);
});
it('runReadTool returns an object for both the model and the card', async () => {
  const out = await runReadTool('get_projects', { slugs: ['alpha'] }, { profile, posts });
  expect(out).toMatchObject({ kind: 'projects', items: [{ slug: 'alpha' }] });
});
it('get_availability returns the exact error string on Cal.com failure', async () => {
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

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm --filter web test model-tools`
Expected: FAIL — `runReadTool` does not exist / tool keys are the old ones.

- [ ] **Step 3: Implement the tool contract**

In `apps/web/src/agent/model/tools.ts`: replace `agentTools` with the 5 tools from Global Constraints; delete `BOOK_ACTIONS`, `field`, `toConsoleCommand`. No tool has `execute`. In `read-tools.ts`: implement `runReadTool` — `get_profile` picks the text fields from `profile`; `get_experience` picks `profile.experiences` + `profile.education`; `get_projects` filters `profile.projects` by `slugs` (no slugs = all; unknown slugs are dropped); `search_blog` filters `posts` by lowercase substring over `title`/`excerpt`/`tags`; `get_availability` calls `fetchSlots` (default: `fetch('/api/availability?date=...')` then `json().slots`, catch → the exact error string). Unknown input returns `{ kind: 'error', message }`. Never put credentials in output.

- [ ] **Step 4: Write the failing prompt/route/console tests**

```ts
// apps/web/tests/system-prompt.test.ts
it('injects today and teaches refusal of UI control', () => {
  const prompt = buildSystemPrompt();
  expect(prompt).toContain(new Date().toISOString().slice(0, 10));
  expect(prompt).toContain('get_availability');
  expect(prompt).toMatch(/không (thay đổi|điều khiển)|tự thao tác/);
});
// apps/web/tests/agent-chat-route.test.ts
it('has no toolApproval for book_submit', async () => {
  const source = await readFile('src/app/api/agent-chat/route.ts', 'utf8');
  expect(source).not.toContain('toolApproval');
  expect(source).toContain('maxDuration = 60');
});
// apps/web/tests/console-parser.test.ts
it('only accepts /help and /clear', () => {
  expect(parseConsoleCommand('/go blog').kind).toBe('error');
  expect(parseConsoleCommand('/act theme dark').kind).toBe('error');
  expect(parseConsoleCommand('/help').kind).toBe('help');
  expect(parseConsoleCommand('/clear').kind).toBe('clear');
});
```

- [ ] **Step 5: Implement prompt, route and console core**

`buildSystemPrompt()`: include `today`, `toolNames = Object.keys(agentTools).join(', ')`, the first sentence of `profile.bio`; rules — call a tool before stating facts, 1–2 short Vietnamese sentences, **bold** proper names, no headings/lists/emojis, **never mention the card**, say there is no information when data is missing, and briefly refuse requests to control the UI by pointing the user to the on-page controls. Drop the `SECTIONS` import and `availability.workdays`. `route.ts`: delete the `toolApproval` block; keep everything else. `console-parser.ts`: keep `fail`, `tail`, `parseConsoleCommand` with two cases plus default error. `types.ts`: remove `AgentLike` and `addToolApprovalResponse`; keep `ChatPartLike` (still has `output`).

`use-agent-console.tsx`: `handleReadToolCall({ toolCall, profile, posts, addToolOutput })` calls `runReadTool(toolCall.toolName, toolCall.input, { profile, posts, fetchSlots: ... })` then `addToolOutput({ tool, toolCallId, output })`; failures use `state: 'output-error'`. Delete entirely: the `snapshot/query/act` branches of `runParsedCommand`, `getAgent`, `requestConfirmation`, `highlightAgentTarget`, `CONFIRM`, `toConsoleCommand`, the `agent` prop, the `addToolApprovalResponse` ref + `approvalHandled`, `toolCallDisposition`, `holdsForApprovedToolRun`, and the `CONFIRM` import. `HELP` keeps only `/help` and `/clear`; `sendAutomaticallyWhen` uses only `lastAssistantMessageIsCompleteWithToolCalls`. `onOpenBooking` is not needed in the handler — it only goes into the store for Task 3. `AgentConsoleProvider` accepts `profile`, `posts`, `onOpenBooking` and exposes `onOpenBooking` in the store. `app-shell.tsx`: pass those three props, remove the `SiteNavBridge` import/render and `detailExists`. `agent-console.tsx`: read `onOpenBooking` from the store and pass it to `ChatView`. `llms-txt.ts`: remove the sentence "Agent có thể điều hướng section bằng tool MCP `navigate_section`.".

- [ ] **Step 6: Run Task 1 tests and confirm they pass**

Run: `pnpm --filter web test model-tools system-prompt agent-chat-route console-parser agent-console agent-sessions agent-console-state app-shell pages llms-txt`
Expected: PASS — old `/go`, `/act`, `book_submit` tests have been rewritten to the new contract.

- [ ] **Step 7: Full check + commit**

Run: `pnpm turbo run lint typecheck test build` from the monorepo root.
Then:
```bash
git add portfolio/apps/web/src portfolio/apps/web/tests portfolio/apps/web/e2e
git commit -m "feat(web): swap agent control tools for read-only data tools"
```

---

### Task 2: Extract presentational components from page state

**Files:**
- Create: `apps/web/src/components/presentational/experience-list.tsx`, `post-list.tsx`, `project-cards.tsx`, `booking-summary.tsx`
- Modify: `apps/web/src/components/content-view.tsx`, `apps/web/src/components/blog-section.tsx`, `apps/web/src/components/projects-section.tsx`, `apps/web/src/components/booking-section.tsx`
- Test: rewrite `apps/web/tests/content-view.test.tsx`, `apps/web/tests/blog-section.test.tsx`, `apps/web/tests/projects-section.test.tsx`, `apps/web/tests/booking-form.test.tsx`; update `apps/web/tests/booking-control.test.tsx`

**Interfaces:**
- Consumes: `Experience`, `Project`, `Profile` from `@/data/profile`; `Post` from `@thaipham-coder/blog`; `Slot` from `@thaipham-coder/scheduling`.
- Produces (pure components, no fetch/effect/bridge):
  - `ExperienceList({ experiences: Experience[]; education: string }): JSX.Element`
  - `PostList({ posts: Post[]; expandedKey?: string | null; onExpand?: (key: string | null) => void }): JSX.Element`
  - `ProjectCards({ projects: Project[]; expandedSlug?: string | null; onExpand?: (slug: string | null) => void }): JSX.Element`
  - `BookingSummary({ date: string; slots: Slot[]; timezone: string; error?: string; slotsLoading?: boolean; onOpenBooking?: () => void }): JSX.Element` — **no submit**, never calls `/api/book`; its button (if any) only calls `onOpenBooking`. `error` and `slotsLoading` render the loading/error lines exactly as `BookingForm.tsx:207–212` does.

- [ ] **Step 1: Write the failing component tests**

```tsx
// apps/web/tests/content-view.test.tsx
it('ExperienceList renders all experience and education without a bridge', () => {
  render(<ExperienceList experiences={profile.experiences} education={profile.education} />);
  for (const item of profile.experiences) {
    expect(screen.getByText(item.company)).toBeTruthy();
    expect(screen.getByText(item.role)).toBeTruthy();
  }
  expect(screen.getByText(profile.education)).toBeTruthy();
});
// apps/web/tests/booking-form.test.tsx
it('BookingSummary never calls /api/book', () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  render(<BookingSummary date="2026-12-17" slots={[slot]} timezone="Asia/Ho_Chi_Minh" />);
  expect(fetchSpy).not.toHaveBeenCalledWith('/api/book', expect.anything());
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm --filter web test content-view booking-form`
Expected: FAIL — the components do not exist.

- [ ] **Step 3: Extract the markup**

Create the four presentational files by copying the markup from: `content-view.tsx:92–121` (`ExperienceList`), `blog-section.tsx:40–100` (`PostList`), the card list in `projects-section.tsx` (`ProjectCards`), and `BookingForm.tsx:171–200` + `:147–169` (`BookingSummary` — drop `handleSubmit`/`submitting`/`confirmation`, keep the `<dl>`, slot list and error line). Do not import primitives, `getAgent` or `requestConfirmation`. Reuse the same classes/tags so the look is unchanged.

- [ ] **Step 4: Consume the components on the page**

`content-view.tsx`: replace the experience `<ol>` + education block with `<ExperienceList .../>`, keeping `<section id="experience">` and `SectionHeading`. `blog-section.tsx`: keep the `<section>` wrapper and heading, call `<PostList posts={posts} expandedKey={expandedKey} onExpand={onExpand}/>`. `projects-section.tsx`: keep the filter UI (still wrapped in `ProjectFilterAgentControl` until Task 4), call `<ProjectCards .../>` and point `onExpand` at it. `booking-section.tsx`: keep draft/slots/fetch/reset/`formKey` and the `BookingAgentControl` wrapper (until Task 4); only change the props `BookingForm` receives. In `BookingForm.tsx`, replace the `<dl>` + slot list (`BookingForm.tsx:172–253`) with `<BookingSummary date={value.date} slots={slots} timezone={availability.timezone} slotsLoading={slotsLoading} error={slotsError ?? undefined} />`; `handleSubmit`, `submitting`, `confirmation` and the submit button stay in `BookingForm`. Do not delete `/api/book`.

- [ ] **Step 5: Run tests, full check and commit**

Run: `pnpm --filter web test content-view blog-section projects-section booking-form booking-control`
Expected: PASS.
Run: `pnpm turbo run lint typecheck test build`.
```bash
git add portfolio/apps/web/src portfolio/apps/web/tests
git commit -m "refactor(web): extract presentational portfolio components"
```

---

### Task 3: Inline answer cards + follow-ups

**Files:**
- Create: `apps/web/src/components/agent/tool-widget.tsx`
- Delete: `apps/web/src/components/agent/tool-card.tsx`
- Modify: `apps/web/src/components/agent/chat-view.tsx`, `apps/web/src/components/agent-console.tsx`, `apps/web/src/components/agent/follow-ups.ts`
- Test: create `apps/web/tests/tool-widget.test.tsx`; rewrite `apps/web/tests/follow-ups.test.ts`; delete `apps/web/tests/tool-card.test.tsx`

**Interfaces:**
- Consumes: `ReadToolOutput` (Task 1), `ExperienceList`/`PostList`/`ProjectCards`/`BookingSummary` (Task 2), `onOpenBooking` from the store (Task 1).
- Produces:
  - `widgetForOutput(output: unknown): { kind: 'experience' | 'projects' | 'blog' | 'availability' } | undefined` — accepts `output.kind` from `ReadToolOutput`; `profile`/`error` → `undefined`.
  - `ToolWidget({ output, onOpenBooking }: { output: unknown; onOpenBooking?: () => void }): JSX.Element | null` — switches on `kind`, passing `experiences/education`, `items`, `items`, and `{date, slots, timezone, error, onOpenBooking}` respectively; validates fields before rendering (foreign object → `null`).
  - `followUpsFor(toolNames: readonly string[]): readonly string[]` — map for exactly 5 tools; at most 3, unique, chosen from the **last** tool with a mapping.

- [ ] **Step 1: Write the failing widget tests**

```tsx
// apps/web/tests/tool-widget.test.tsx
it('renders a card from output without profile/posts props', () => {
  render(<ToolWidget output={{ kind: 'projects', items: [project] }} />);
  expect(screen.getByText(project.title)).toBeTruthy();
});
it('renders no card for get_profile', () => {
  const { container } = render(<ToolWidget output={{ kind: 'profile', name: 'X' }} />);
  expect(container.firstChild).toBeNull();
});
it('booking card only calls onOpenBooking, never /api/book', () => {
  const onOpenBooking = vi.fn();
  const fetchSpy = vi.spyOn(globalThis, 'fetch');
  render(<ToolWidget output={{ kind: 'availability', date: '2026-12-17', slots: [slot], timezone: 'Asia/Ho_Chi_Minh' }} onOpenBooking={onOpenBooking} />);
  fireEvent.click(screen.getByRole('button', { name: /mở form đặt lịch/i }));
  expect(onOpenBooking).toHaveBeenCalledTimes(1);
  expect(fetchSpy).not.toHaveBeenCalledWith('/api/book', expect.anything());
});
it('widgetForOutput accepts the slot error output', () => {
  expect(widgetForOutput({ kind: 'availability', date: '2026-12-17', slots: [], timezone: 'UTC', error: 'Không tải được khung giờ trống. Vui lòng thử lại.' })?.kind).toBe('availability');
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm --filter web test tool-widget`
Expected: FAIL — the module does not exist.

- [ ] **Step 3: Implement the widget and follow-ups**

`widgetForOutput` returns `undefined` for `profile`/`error` and for malformed objects. `ToolWidget` renders the matching component; for `availability` it passes `error` to `BookingSummary` and `onOpenBooking` to the button. `follow-ups.ts`:
```ts
const BY_TOOL = {
  get_profile: ['Dự án nổi bật nhất?', 'Kinh nghiệm của bạn?', 'Có bài blog nào mới?'],
  get_experience: ['Dự án nổi bật nhất?', 'Có bài blog nào mới?', 'Cách đặt lịch?'],
  get_projects: ['Kinh nghiệm của bạn?', 'Có bài blog nào mới?', 'Cách đặt lịch?'],
  search_blog: ['Dự án nổi bật nhất?', 'Kinh nghiệm của bạn?', 'Cách đặt lịch?'],
  get_availability: ['Xem lịch trống ngày mai?', 'Dự án nổi bật nhất?', 'Cách đặt lịch?'],
} as const;
```
Keep the existing `followUpsFor` logic: `reverse().find(map)`, unique, `slice(0, 3)`.

- [ ] **Step 4: Render the widget after the text**

In `ChatTurn` (`chat-view.tsx:73`), drop the `ToolCard` import and the `<ToolCard>` in the tool-part branch. After the `message.parts.map(...)` loop and **before** the follow-up block, find the last part with a widget and render its own output:
```ts
const widgetPart = [...message.parts].reverse().find(
  (part) => part.type.startsWith('tool-') && part.state === 'output-available' && widgetForOutput(part.output) !== undefined,
);
```
Render `{widgetPart ? <ToolWidget output={widgetPart.output} onOpenBooking={onOpenBooking} /> : null}`. `ChatView` accepts `onOpenBooking?: () => void`; `ThreadTurn` and `ChatTurn` pass it down. `AgentConsole` passes `onOpenBooking` from the store. Only render for assistant messages, never for user messages.

- [ ] **Step 5: Write the failing placement test**

```tsx
it('renders the card after the text and before follow-ups', () => {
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

- [ ] **Step 6: Run tests, full check and commit**

Run: `pnpm --filter web test tool-widget follow-ups chat-view agent-console`
Expected: PASS.
Run: `pnpm turbo run lint typecheck test build`.
```bash
git add portfolio/apps/web/src portfolio/apps/web/tests
git commit -m "feat(web): render answer cards inline with follow-up chips"
```

---

### Task 4: Remove the `@ui-sdk` bridge, policy, WebMCP, confirm and highlight, plus stale tests/E2E

**Files:**
- Delete source: `apps/web/src/agent/agent.ts`, `apps/web/src/agent/policy.ts`, `apps/web/src/agent/confirm.tsx`, `apps/web/src/agent/highlight.ts`, `apps/web/src/agent/register-webmcp.tsx`, `apps/web/src/agent/primitives/theme-control.tsx`, `project-filter-control.tsx`, `booking-control.tsx`, `booking-submit-control.tsx`, `site-nav-control.tsx`, `apps/web/src/components/theme-bridge.tsx`, `apps/web/src/components/site-nav-bridge.tsx`
- Modify: `apps/web/src/app/layout.tsx`, `apps/web/src/app/globals.css`, `apps/web/package.json`, `pnpm-lock.yaml`, `apps/web/src/components/theme-switch.tsx`, `apps/web/src/components/mode-switch.tsx`, `apps/web/src/components/agent/agent-welcome.tsx`, `apps/web/src/agent/README.md`, `apps/web/e2e/agent-chat.mock.spec.ts`, `apps/web/e2e/agent-chat.live.spec.ts`
- Delete tests: `apps/web/tests/policy.test.ts`, `webmcp.test.tsx`, `theme-control.test.tsx`, `theme-bridge.test.tsx`, `project-filter-control.test.tsx`, `site-nav-control.test.tsx`, `site-nav-bridge.test.tsx`, `booking-control.test.tsx`, `booking-submit.test.tsx`, `confirm.test.tsx`, `highlight.test.ts`, `model-constraints.test.ts`, `agent-approval.test.tsx`, `agent-tool-call-order.test.ts`, `agent-trace.test.tsx`
- Update tests: `apps/web/tests/tokens.test.ts`, `apps/web/tests/agent-welcome.test.tsx`, `apps/web/tests/meeting-url.test.ts`

**Interfaces:**
- Consumes: nothing from Tasks 1–3 (this is the cleanup task).
- Produces: no `@ui-sdk` import anywhere in the repo; `ConfirmProvider` gone from `layout.tsx`; E2E asks content questions instead of driving controls.

- [ ] **Step 1: Write the failing cleanup tests**

```ts
// apps/web/tests/tokens.test.ts
it('has no agent highlight selector', () => {
  const css = readFileSync('src/app/globals.css', 'utf8');
  expect(css).not.toContain('[data-agent-active]');
});
it('has no @ui-sdk dependencies', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  expect(pkg.dependencies?.['@ui-sdk/core']).toBeUndefined();
  expect(pkg.dependencies?.['@ui-sdk/react']).toBeUndefined();
});
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm --filter web test tokens`
Expected: FAIL — the selector and dependencies are still present.

- [ ] **Step 3: Remove the code**

Delete the listed files. `layout.tsx`: drop the import and `<ConfirmProvider>` (keep children). `globals.css`: drop the `[data-agent-active]` block. `package.json`: drop `@ui-sdk/core` and `@ui-sdk/react`; run `pnpm install --lockfile-only` from the monorepo root to update the lockfile. `theme-switch.tsx`/`mode-switch.tsx` keep their own `SPRING` constants — do not merge them (out of scope). `agent-welcome.tsx:44–45`: change to "Hỏi mình về kinh nghiệm, dự án hay bài viết của Hồng Thái." (drop "hoặc nhờ mình điều hướng trang"). `agent/README.md`: replace the bridge description with a short description of the 5 read tools and inline cards (keep the deploy/credential rules).

- [ ] **Step 4: Clean up tests and E2E**

Delete the listed test files. `agent-welcome.test.tsx`: assert the new text. `meeting-url.test.ts`: keep the form's meeting-URL logic, drop the assertion about the `/open meeting` link. E2E mock: replace the `book_submit` scenario with "ask about projects → card + 3 follow-up chips". E2E live: replace the booking prompt with "Show me his projects" (Vietnamese: "Dự án nổi bật nhất?") and assert a card appears. Keep the E2E folder.

- [ ] **Step 5: Full verification**

Run: `pnpm turbo run lint typecheck test build` from `C:\Users\admin\portfolio\portfolio`.
Expected: PASS, and `grep -r "@ui-sdk" apps/web/src` is empty.
Run the mock E2E: `pnpm --filter web test:e2e` (the script exists at `apps/web/package.json:13` and runs `e2e/agent-chat.mock.spec.ts`). Do not run `test:e2e:live` in CI — it needs a networked model key.

- [ ] **Step 6: Commit and hand off to final review**

```bash
git add portfolio/apps/web portfolio/pnpm-lock.yaml
git commit -m "chore(web): remove agent UI-control bridge and legacy tests"
```
After this commit, run the final whole-branch review per `references/final-review.md` over `fb603b7..HEAD` (all four plan commits), on the most capable model. Do not merge or push without an explicit instruction from the human partner.
