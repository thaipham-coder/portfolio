# Thiết kế: Agent-first dual-mode shell cho portfolio

Ngày: 2026-12-14. Trạng thái: **chờ phê duyệt** (chưa viết code).

Repo mẫu tham khảo: `C:\Users\hongthai\AppData\Local\Temp\opencode\www.aayanmishra.com` (clone từ `Aayan-Mishra/www.aayanmishra.com`, chỉ để học). Không copy code hay dữ liệu của repo đó vào dự án; chỉ học ngôn ngữ thị giác và cơ chế agent.

## 1. Ý định và lý do

Người dùng đã tìm được "hướng đi cho giao diện" từ repo mẫu và muốn áp vào portfolio `phamhongthai.cv` đang chạy production. Ba yêu cầu mới, được xác nhận trong hội thoại 14/12/2026:

1. **Mở lại header và footer** (đã bị bỏ theo `HANDOFF.md` mục 9).
2. Đổi từ **agent-only sang agent-first**: agent là bề mặt mặc định khi vào trang, nhưng các bề mặt thao tác bằng chuột được phép trở lại.
3. **Màu tạm thời lấy theo repo mẫu** (thang trung tính trắng/đen, không màu thương hiệu).

Người dùng sau đó chọn rõ **phương án B**: dựng app-shell hai chế độ kiểu repo mẫu, không phải phương án A (nhúng console vào khung trang cũ).

Đây là thay đổi có chủ đích, **override** các quyết định cũ trong `HANDOFF.md` mục 6 và 9 ("không còn header/footer", "không còn link/button/input thao tác bằng chuột"). Ghi rõ trong tài liệu để agent sau không "sửa lại" theo quyết định cũ.

## 2. Mục tiêu, không mục tiêu, anti-goal

### Mục tiêu
- Trang mở ra ở **chế độ Agent** (chat-first), có sidebar trái, vùng nội dung phải, chuyển mượt sang chế độ **Trang** (regular) bằng `layoutId` pill như repo mẫu.
- Header và footer có mặt lại; agent vẫn là bề mặt mặc định.
- Đạt "chất" thị giác của repo mẫu: palette monochrome, dot-grid mờ, transition blur/scale giữa hai chế độ, session list, card kết quả tool, follow-up chips, nhịp "thinking" khi trả lời.
- Giữ nguyên kiến trúc: monorepo pnpm + Turborepo, Next.js App Router, các route thật (`/`, `/experience`, `/blog`, `/blog/[slug]`, `/projects/[slug]`, `/book`, `/how-it-works`, `/api/*`), packages/ui/blog/scheduling, CI/CD, Cal.com, Notion, R2, GitHub Packages.

### Không mục tiêu (đợt này)
- Không copy cấu trúc dữ liệu, nội dung, resume, blog search BM25, Stallion/Odyssey, Gradio, "end conversation", saved answers hay rate limit của repo mẫu.
- Không đổi protocol: vẫn dùng AI SDK (`useChat`, `streamText`, `onToolCall`) + OpenRouter. Không chuyển sang NDJSON kiểu repo mẫu.
- Không đổi provider/model, credentials, domain, DNS, Vercel, workflow `.github/workflows/*`, hay luồng publish package.
- Không làm màu monochrome thành nhận diện vĩnh viễn — đây là đổi tạm, phải dễ thay lại sau.

### Anti-goal (sẽ coi là làm sai)
- Hai instance console với state thread riêng biệt (một inline, một sheet) → hội thoại bị đôi.
- Giữ nguyên "không có bề mặt chuột" của agent-only trong khi đã chuyển sang agent-first.
- Phá ISR/SSR của blog và route chi tiết để đổi lấy animation.
- Đụng vào `@ui-sdk/core` / `@ui-sdk/react` beta ngoài việc dùng API hiện có (đọc `.d.ts` trước khi dùng option mới).

## 3. Bối cảnh hiện tại (đã đọc)

- `apps/web/src/app/layout.tsx`: `ThemeProvider > ConfirmProvider > Container(children)` + `SiteNavBridge`, `ThemeBridge`, `WebMcpRegistrar`, `AgentConsole` (sheet).
- `apps/web/src/components/agent-console.tsx`: 'use client', `useChat` từ `@ai-sdk/react`, `defaultOpen`, state `thread` + `value`, `Ctrl/Cmd+Shift+A`, parser `/...`, `runCommand`, `handleToolCall` gọi `addToolOutput`, render qua `ChatView`/`AgentPromptInput`.
- `apps/web/src/components/agent/{chat-view,prompt-input,tool-line,reasoning-line,task-line,markdown}.tsx`: compose từ AI Elements; `Trace`, `Item`, `MessageScroller`.
- `apps/web/src/agent/`: `agent.ts`, `policy.ts`, `confirm.tsx`, `console-parser.ts`, `activity.ts`, `model/*`, `primitives/*`, `register-webmcp.tsx`.
- `packages/ui/src/styles/globals.css`: token shadcn hiện tại có `--primary: #059669` (xanh lá), `--ring`, `--destructive`; `@custom-variant dark (&:is(.dark *))`.
- `apps/web/package.json`: có `motion@^15`, `ai@7`, `@ai-sdk/react`, `next-themes`, `streamdown`. `lucide-react` chỉ là dependency của `packages/ui` (chưa có ở `apps/web`).
- `src/lib/navigation.ts`: `NAV_ITEMS`, `NAV_ALIASES`, `resolveDestination`, `externalUrl`.
- Repo mẫu (để học): `components/app-shell.tsx`, `components/sidebar.tsx`, `components/chat/chat-view.tsx`, `components/classic/classic-view.tsx`, `components/ui/mark.tsx`, `lib/use-chat.ts`, `app/api/chat/route.ts`, `lib/server/tools.ts`, `app/globals.css`.

## 4. Ràng buộc

- Chạy lệnh từ `C:\Users\hongthai\portfolio\portfolio`; kiểm tra bằng `pnpm turbo run lint typecheck test build`.
- Repo Git **SHA-256**: clone bằng `git clone`, workflow dùng `actions/checkout@v6`; Node 26, pnpm 9 (`--frozen-lockfile`).
- `apps/web/AGENTS.md` được `next dev` tạo lại; đọc guide trong `node_modules/next/dist/docs/` nếu chạm API Next.
- `@ui-sdk/core`/`@ui-sdk/react` pinned `0.1.0-beta.25`, phải cùng version.
- Không commit `.env`, secret, token. Không đụng cấu hình deploy theo `HANDOFF.md` mục 4–5.
- Nếu thêm dependency trực tiếp cho `apps/web`, phải cập nhật `pnpm-lock.yaml` để CI `--frozen-lockfile` vẫn xanh.

## 5. Các phương án đã cân nhắc

| | Cách | Đổi lại | Chọn? |
|---|---|---|---|
| A | Giữ route/layout cũ, `/` thành landing agent-first nhúng console; mở header/footer; đổi màu | Rủi ro thấp, nhưng không có shell sidebar hai chế độ | Không |
| B | `AppShell` client-side bọc root: sidebar trái + mode switch + hai view; mặc định Agent; header/footer mở lại | Gần repo mẫu nhất, nhưng phải xử lý cẩn thận URL/SSR/ISR của các route thật | **Có** |
| C | Giữ pages nguyên + lớp agent phủ toàn màn bật/tắt từ header | Hai hệ điều hướng chồng nhau, dễ rối | Không |

Người dùng chọn **B**. Phần còn lại của tài liệu mô tả B.

## 6. Thiết kế chi tiết

### 6.1 AppShell và hai chế độ

- Thêm `apps/web/src/components/app-shell.tsx` (`"use client"`) bọc `{children}` trong `app/layout.tsx`, nằm trong `ThemeProvider`/`ConfirmProvider`. Các bridge (`SiteNavBridge`, `ThemeBridge`, `WebMcpRegistrar`) tiếp tục mount ở root, **không** đưa vào view con để tránh mount lại khi đổi chế độ.
- State: `mode: 'agent' | 'page'` (mặc định suy từ pathname: `/` → `agent`, mọi route khác → `page`), `collapsed`, `mobileOpen`. Chế độ là **view state**, không phải route — giữ đúng cảm giác chuyển tức thì của repo mẫu và giữ nguyên route thật để SEO/ISR.
- Chuyển chế độ: `AnimatePresence mode="wait"` + `motion.div` với blur/scale ~0.3s, tôn trọng `useReducedMotion`. Pill chuyển động dùng `layoutId="mode-pill"` (và `layoutId="rail-pill"` cho rail). Nhãn nút: **"Agent" / "Trang"** (quyết định của tôi; có thể đổi khi duyệt).
- `ModeSwitch` hiện ở mọi route: người dùng có thể bật Agent ở bất kỳ route nào, **URL không đổi**. Pathname chỉ quyết định mode mặc định lúc mở/reload và khi điều hướng; không chặn chuyển tay.
- Nội dung trang (`children`) **vẫn mount** khi ở chế độ Agent, chỉ bị ẩn (`hidden` + `inert`, giữ scroll position): giữ HTML đầu tiên cho SEO/ISR và giữ primitive mounted để `snapshot`/`query`/`filter`/`book`/highlight hoạt động trong lúc chat. Chỉ view Agent được hiển thị; transition blur/scale áp cho view, không unmount children.
- Sidebar desktop `motion.aside` animate width 64 ↔ 272 spring; collapsed → `SidebarRail`; mobile → drawer trượt từ trái + overlay; `Ctrl/Cmd+B` toggle, `Escape` đóng drawer.
- Khi điều hướng (qua header, sidebar, `/go`, `/go post`, `/go project`), shell đặt `mode` theo pathname: `/` → `agent`, route khác → `page`. Reload suy lại từ pathname (không lưu mode vào localStorage).
- Trong chế độ `page`, mục "On this page" của sidebar dùng `scrollIntoView` tới các section trong `children` (danh sách section là dữ liệu tĩnh mới, ví dụ `about`, `projects`). Hiện chỉ `/` có dữ liệu section; route chưa có thì **ẩn** mục này (không placeholder rỗng). Trong chế độ `agent`, sidebar hiện danh sách session.

### 6.2 Header và footer

- **Header**: thanh trên cùng, luôn visible ở cả hai chế độ; chứa logo/tên, các link từ `NAV_ITEMS`, `ThemeToggle`, và `ModeSwitch` (bản mobile). Dùng component trong `packages/ui`; không tự tạo link thô.
- **Footer**: đặt ở cuối vùng scroll của **chế độ Trang**. Nội dung (call của tôi): các link `NAV_ITEMS`, external links (GitHub, Notion), CTA đặt lịch (`/book`), dòng copyright. **Không email/phone** (giữ ràng buộc `HANDOFF.md` mục 6). Chế độ Agent không có footer — luồng chat là vùng scroll riêng.
- `Container` giữ `pb-24` ở **chế độ Trang** vì nút nổi "Agent" vẫn còn (mở sheet); ở chế độ Agent không có footer/nút nổi nên không cần padding đáy đó. Padding chuyển vào shell theo từng chế độ.

### 6.3 Một console, hai bề mặt ( quan trọng )

- Không tạo thêm instance `AgentConsole`. Refactor nhẹ: tách state (`thread`, `value`, `open`, refs, `runCommand`, `syncMessages`, `handleToolCall`) thành một hook/provider dùng chung, ví dụ `apps/web/src/components/agent/use-agent-console.ts` (hoặc giữ nguyên trong `AgentConsole` nhưng render một instance duy nhất trong `AppShell`).
- `AgentConsole` nhận `variant: 'inline' | 'sheet'`:
  - `mode='agent'` → render **inline** trong vùng nội dung chính (chat-first, căn giữa, có starter prompts + dot-grid).
  - `mode='page'` → vẫn mount, nhưng hiển thị dạng **sheet phải** sau nút nổi "Agent" / `Ctrl/Cmd+Shift+A`.
- Một instance ⇒ state thread không bị reset khi đổi chế độ. `AlertDialog` của `ConfirmProvider` vẫn là gate duyệt duy nhất; policy (`allow|confirm|deny`) giữ nguyên; WebMCP vẫn từ chối bước `confirm`.

### 6.4 Sidebar session (agent mode)

- Sidebar hiện "New chat" + danh sách session thật (`title` lấy từ câu hỏi đầu, tối đa ~42 ký tự), chọn/xóa session, icon trạng thái. State lưu **trong memory**, không xuống localStorage (quyết định của tôi; repo mẫu cũng dùng `useState`).
- **Ngữ nghĩa session (call của tôi):**
  - Một `useChat` instance duy nhất. Session = snapshot `messages` của thread; session được tạo khi gửi tin đầu tiên (không tạo ở "New chat").
  - Chọn session khác: `stop()` stream đang chạy, rồi `setMessages(snapshot)`. Xóa session đang active: `stop()` rồi về trạng thái trống.
  - `/clear` xóa thread hiện tại (messages + log lệnh như hiện nay), **không** tạo session mới; thread lệnh tay thuần vẫn nằm trong session đó.
  - Thêm nút **Stop** khi agent đang trả lời (agent mode); trạng thái `stopped` của Mark dùng cho nó.
- "Recent" hiển thị text trống khi chưa có session — không dùng placeholder giả.

### 6.5 Agent view: card, follow-up, nhịp

- Giữ `ChatView`/`AgentPromptInput`/`ToolLine` hiện tại; bổ sung:
  1. **ToolCard**: card Compact do **tool đã chạy** quyết định (học repo mẫu: card không phải do text quyết định). Map: `snapshot`/`query` → danh sách component tìm được; `go`/`open` → đích được mở; `theme` → giá trị mới; `filter` → tag; `book` → draft ngày/giờ; `book_submit` → trạng thái xác nhận. `ToolLine` vẫn giữ trace chi tiết dạng collapsible; card là tóm tắt thị giác.
  2. **Follow-up chips**: 2–3 gợi ý suy từ tool vừa chạy, đặt dưới reply assistant, click gửi lại vào cùng thread. Không hardcode câu hỏi vô ngữ cảnh.
  3. **Nhịp "thinking"**: giữ tối thiểu ~600ms trước khi hiện token đầu (tôn trọng `prefers-reduced-motion`); dùng lại `word-in` trong `src/lib/message-animations.ts`. Không đổi nội dung câu trả lời.
  4. **Starter prompts** trên màn hình chào: câu hỏi mẫu về dự án/kinh nghiệm/blog của chính `profile.ts` (không copy câu của repo mẫu).
- `Mark` (mascot): làm **phiên bản rút gọn** —SVG nhỏ với 4 trạng thái `idle`/`thinking`/`writing`/`stopped`, CSS/motion điều khiển; không dựng lại toàn bộ hệ pose 12-tham số của repo mẫu. Đây là quyết định của tôi; có thể nâng cấp sau.

### 6.6 Màu/theme (tạm thời)

Đổi token trong `packages/ui/src/styles/globals.css` sang thang monochrome của repo mẫu, giữ **tên token shadcn** để không sửa component:

- `:root`: `--background:#fafafa`, `--foreground:#0a0a0a`, `--surface:#ffffff`, `--muted:#f4f4f5`, `--muted-foreground:#71717a`, `--subtle:#a1a1aa`, `--border:#e4e4e7`, `--border-strong:#d4d4d8`, `--accent:#18181b`, `--accent-foreground:#fafafa`, `--dot:rgba(0,0,0,.07)`, `color-scheme:light`.
- `.dark`: `--background:#09090b`, `--foreground:#fafafa`, `--surface:#111113`, `--muted:#18181b`, `--muted-foreground:#a1a1aa`, `--subtle:#71717a`, `--border:#232326`, `--border-strong:#2e2e33`, `--accent:#fafafa`, `--accent-foreground:#09090b`, `--dot:rgba(255,255,255,.06)`, `color-scheme:dark`.
- Map token shadcn: `--primary`=`--foreground`, `--primary-foreground`=`--background`, `--card`/`--popover`=`--surface`, `--input`=`--border`, `--ring`=`--accent`; giữ `--destructive` nhưng trung tính hoá. Bổ sung `--color-surface`, `--color-subtle`, `--color-border-strong` vào `@theme inline`.
- Đổi `@custom-variant dark` từ `&:is(.dark *)` sang `&:where(.dark, .dark *)` để chính `html.dark` cũng được áp (next-themes đặt class trên `html`).
- Thêm utility `dot-grid`, `scroll-thin`, `word-in`, `text-shimmer` vào `globals.css` phía web (hoặc package nếu dùng chung).
- Font Geist Sans/Mono đã có ở cả hai nơi — không đổi.
- Cách ly mảng token trong một block có comment "tạm thời" để lần đổi nhận diện sau chỉ sửa một chỗ.

### 6.7 Icon và dependency

Dùng icon `lucide-react`. `apps/web` chưa có dependency trực tiếp; thêm `lucide-react@^1.91.0` vào `apps/web/package.json` (cùng version với `packages/ui`) và cập nhật `pnpm-lock.yaml`. Không thêm thư viện animation mới (`motion` đã có).

### 6.8 Sơ đồ files dự kiến

```
apps/web/src/
├── app/layout.tsx                     # bọc AppShell, giữ provider + bridge ở root
├── components/
│   ├── app-shell.tsx                  # MỚI: sidebar + mode + header/footer + view
│   ├── agent-console.tsx              # sửa: variant inline|sheet, dùng state chung
│   ├── agent/use-agent-console.ts     # MỚI: state thread dùng chung
│   ├── agent/tool-card.tsx            # MỚI: card theo tool
│   ├── agent/follow-ups.ts            # MỚI: gợi ý theo tool đã chạy
│   ├── agent/mark.tsx                 # MỚI: mascot rút gọn
│   ├── site-header.tsx                # MỚI: header mở lại
│   └── site-footer.tsx                # MỚI: footer mở lại
├── agent/{policy,console-parser,model/*,primitives/*}  # giữ nguyên
├── lib/{navigation,message-animations}.ts             # bổ sung section nav / chip
└── tests/                              # cập nhật + test mới
packages/ui/src/styles/globals.css      # token monochrome tạm
apps/web/package.json, pnpm-lock.yaml   # lucide-react
docs/superpowers/specs/…design.md       # file này
```

## 7. Test và kiểm chứng

- Giữ nguyên lệnh CI: `pnpm turbo run lint typecheck test build`.
- Cập nhật test cũ bị ảnh hưởng: `layout.test.ts`, `pages.test.tsx`, `agent-console.test.tsx`, `console-shortcut.test.tsx`, `site-nav-bridge.test.tsx`, `theme-bridge.test.tsx`, `tokens.test.ts`.
- Test mới (Vitest + Testing Library):
  - `app-shell.test.tsx`: mode mặc định theo pathname, chuyển Agent↔Trang, `Ctrl/Cmd+B`, drawer mobile, `/go` đặt mode page.
  - `agent-console-state.test.tsx`: đổi chế độ không reset thread; sheet vẫn mở bằng nút/phím tắt; chọn/xóa session và `/clear` dừng stream trước, không tạo session mới; nút Stop kết thúc lượt.
  - `app-shell-content.test.tsx`: ở chế độ Agent, `children` vẫn có trong DOM nhưng ẩn/inert; primitive vẫn query được.
  - `tool-card.test.tsx`: mỗi tool map đúng card; card đi theo tool chứ không theo text.
  - `follow-ups.test.ts`: chip suy từ tool.
  - `tokens.test.ts`: giá trị monochrome light/dark + `@custom-variant` mới.
- Kiểm chứng tay: `pnpm --filter web dev`, vào `/` thấy chế độ Agent, đổi sang Trang thấy header/footer + nội dung trang, `/blog` reload vẫn ở Trang, `Ctrl/Cmd+Shift+A` mở sheet trên Trang, `pnpm turbo run lint typecheck test build` xanh.

## 8. Việc để lại cho người lập kế hoạch (builder)

- Thứ tự task, chiến lược TDD, và cách chia commit — không chốt ở đây.
- Chi tiết implementation của `use-agent-console` (hook hay context) miễn đáp ứng "một instance, state không reset".
- Bố cục CSS cụ thể của từng card và khoảng cách dot-grid; cần giữ đúng token đã liệt kê.
- Cách lấy `title` session từ câu hỏi đầu và hành vi xóa session đang active.

## 9. Quyết định đã chốt trong thiết kế này (call của tôi, bạn có thể đính chính)

1. Nhãn chế độ: **Agent / Trang** (không dùng "Bloom / Regular" của repo mẫu).
2. Footer chỉ trong chế độ Trang; header ở cả hai chế độ.
3. Session lưu trong memory, không persistence.
4. Mascot `Mark` làm rút gọn 4 trạng thái, không copy hệ pose đầy đủ.
5. Mode là view state suy từ pathname, không phải route; route thật và ISR được giữ nguyên.
6. Thêm `lucide-react` vào `apps/web` (cùng version `packages/ui`) + cập nhật lockfile.
7. Nhịp thinking tối thiểu ~600ms, tôn trọng `prefers-reduced-motion`.
8. Không đưa saved-answers/rate-limit/end-conversation của repo mẫu vào đợt này; `/api/agent-chat` vẫn phải được gate ở deployment trước khi bật key (theo `src/agent/README.md` mục Model bridge).
9. Sau builder check (14/12): chốt thêm ngữ nghĩa session, việc giữ `children` mounted-hidden ở chế độ Agent, Agent mode bật được ở mọi route, "On this page" ẩn ở route chưa có section, nội dung footer, và việc giữ `pb-24` ở chế độ Trang vì nút nổi Agent vẫn còn.
