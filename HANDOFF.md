# Bàn giao dự án — portfolio `phamhongthai.cv`

Cập nhật 12/12/2026. File này dành cho agent hoặc người mới tiếp tay: đọc xong là biết trạng thái, cách chạy, cách deploy và những gì **không được làm lại**.

## 1. Trạng thái production (đã kiểm chứng)

- Website: https://www.phamhongthai.cv (`phamhongthai.cv` → 308 sang `www`).
- `/`, `/experience`, `/blog`, `/projects/[slug]`, `/book`, `/how-it-works` → 200.
- `/api/availability?date=YYYY-MM-DD` trả slot 19:00–23:00 giờ VN (Asia/Ho_Chi_Minh).
- CDN: https://cdn.phamhongthai.cv/blog/hello-world/cover.png → 200 image/png.
- GitHub: https://github.com/thaipham-coder/portfolio, branch `main`, **object format SHA-256**.
- Vercel project: `hongthai/portfolio`, Root Directory `portfolio/apps/web`, Node 26.
- Cal.com event type: `Portfolio chat`, ID `8252731`, 30 phút, mỗi ngày 19:00–23:00.
- Notion database blog: workflow sync mỗi 30 phút đẩy `blog/posts.json` + ảnh lên R2 (CDN), web đọc lúc runtime rồi gọi revalidate.

## 2. Cấu trúc

```
<repo root>/
├── .github/workflows/       # ci.yml, deploy.yml, sync-blog.yml, release.yml
├── HANDOFF.md               # file này
└── portfolio/               # gốc pnpm workspaces
    ├── apps/web/            # Next.js 16.5.1 (do pnpm create next-app sinh)
    ├── packages/{ui,blog,scheduling}/
    ├── config/packages.json
    ├── scripts/upload-r2.ts
    └── docs/branch-protection.md
```

## 3. Lệnh thường dùng

Chạy từ `C:\Users\admin\portfolio\portfolio` (gốc monorepo):

```powershell
pnpm install --frozen-lockfile
pnpm --filter web dev                       # http://localhost:3000
pnpm turbo run lint typecheck test build    # đúng lệnh CI chạy
```

`prebuild` của `apps/web` tự build các workspace dependency (`pnpm --filter "web^..." build`) trước `next build` — **đừng xóa**, nếu không Vercel fresh clone báo `Can't resolve @thaipham-coder/ui`.

## 4. Luồng CI/CD chuẩn

1. `git push origin main`.
2. Workflow **CI** (`ci.yml`, job `check`) chạy: `actions/checkout@v6` (bắt buộc vì repo SHA-256; v4 fail), pnpm 9, **Node 26**, `pnpm install --frozen-lockfile`, `pnpm turbo run lint typecheck test build`.
3. CI xanh → workflow **Deploy** (`deploy.yml`) chạy qua `workflow_run` (`conclusion == success`, `event == push`) → `npx vercel deploy --prod --cwd apps/web`.
4. Deploy cần: GitHub Secret `VERCEL_TOKEN`; GitHub **Variables** `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`; Vercel Project env vars `CALCOM_API_KEY`, `CALCOM_EVENT_TYPE_ID`, `REVALIDATE_SECRET`.
5. Vercel Git auto-deploy production **đã tắt** (11/12/2026): Project Settings → Build and Deployment → Ignored Build Step = **Don’t build anything**. CLI deploy trong `deploy.yml` không bị ảnh hưởng.

**Đã kiểm chứng (11/12/2026):** CI `success` và Deploy `success` tại commit `af38776`; `https://www.phamhongthai.cv/how-it-works` trả 200.

## 5. Cấu hình / credentials (không dán vào code hay chat)

| Nơi | Giá trị |
|---|---|
| GitHub Secrets | `VERCEL_TOKEN`, `NOTION_TOKEN`, `NOTION_DATABASE_ID`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `CALCOM_API_KEY`, `CALCOM_EVENT_TYPE_ID`, `REVALIDATE_SECRET` |
| GitHub Variables | `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` |
| Vercel Project → Environment Variables (Production) | `CALCOM_API_KEY`, `CALCOM_EVENT_TYPE_ID`, `REVALIDATE_SECRET` |
| Local `.env` ở gốc monorepo (đã gitignore) | `R2_*`, `R2_BUCKET=phamhongthai-assets` dùng cho `scripts/upload-r2.ts` và `scripts/sync-blog-r2.ts` |
| Vercel Blob (ảnh site) | store `portfolio-assets` (public, region `hkg1`) → `https://688o8ykoeywjb4eh.public.blob.vercel-storage.com/images/v1`; base URL trong `apps/web/src/data/assets.ts`; upload bằng Vercel CLI (`.env.local` gốc repo có `BLOB_READ_WRITE_TOKEN`) |
| Cal.com API | `cal-api-version: 2026-06-12`; endpoints `GET /v2/slots?format=range`, `POST /v2/bookings` |

## 6. Quyết định đã chốt — KHÔNG làm lại

- **Đã publish.** Tag `v0.1.0` đã push; workflow `release.yml` publish 3 package `@thaipham-coder/{ui,blog,scheduling}@0.1.0` lên **GitHub Packages** (liên kết repo `portfolio`). Theo https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry : scope trùng account GitHub, registry `https://npm.pkg.github.com`, `publishConfig`, `GITHUB_TOKEN` + `packages: write`. Không dùng npmjs.org/`NPM_TOKEN`. Website vẫn **không hiển thị** lệnh `pnpm dlx`.
- Không hiển thị **email/phone** trên website; liên hệ qua Cal.com.
- Giờ làm việc: **mỗi ngày 19:00–23:00**, slot 30p, buffer 15p — phải khớp giữa `apps/web/src/config/availability.ts` và Cal.com.
- Domain DNS vẫn ở Cloudflare; không chuyển nameserver sang Vercel; bản ghi để **DNS only** lúc cấp SSL.
- Repo SHA-256: clone bằng `git clone`, không `git init` mặc định; mọi workflow dùng `actions/checkout@v6`.
- Next.js 16.5.1: `apps/web/AGENTS.md` được `next dev` tạo lại tự động — đừng xóa. Đọc guide trong `node_modules/next/dist/docs/` trước khi sửa API Next.

## 7. Công việc đang mở

- Đã xử lý xong lỗi Deploy: Vercel CLI tự nối Root Directory `portfolio/apps/web` vào `working-directory`, gây path nhân đôi. Workflow giờ chạy `vercel deploy` từ **repo root** (`${{ github.workspace }}`) → CI + Deploy đều `success` tại `af38776`.
- **Đã xong:** publish GitHub Packages `v0.1.0` (Release success); branch protection `main` với required check `check` (xác nhận trong Edit rule).
- **Đã xong:** Notion database `Blogs` đã ở chế độ "Anyone on the web with link" (view lọc `Status = Published`); link public đã đưa vào `/how-it-works` (`Xem blog trên Notion`). Không còn việc mở bắt buộc.

## 8. Kiểm tra sau mỗi thay đổi

```powershell
cd C:\Users\admin\portfolio\portfolio
pnpm turbo run lint typecheck test build
git -C C:\Users\admin\portfolio status --short
curl.exe -I https://www.phamhongthai.cv/how-it-works
curl.exe "https://www.phamhongthai.cv/api/availability?date=2026-12-12"
curl.exe -I https://cdn.phamhongthai.cv/blog/hello-world/cover.png
```

## 9. UI package & agent bridge

Phát triển trên nhánh `feature/sections-consolidation`. Không đổi deploy/credentials ở mục 4–5.

**Spec nguồn chân lý cho UI:** `docs/superpowers/specs/2026-12-14-shell-ui-refinement-design.md` (+ plan `docs/superpowers/plans/2026-12-14-shell-ui-refinement.md`). Spec tinh chỉnh này **override** spec dual-mode cũ `docs/superpowers/specs/2026-12-14-dual-mode-agent-shell-design.md` ở phần header/console và các quyết định UI cũ ở mục 6/9; các quyết định khác của spec cũ (mode là view state, children mounted-hidden, session trong memory, palette tạm) vẫn giữ. Các ràng buộc deploy/credentials/DNS/không hiển thị email-phone vẫn giữ nguyên.

- **Shell hai chế độ trên shadcn Sidebar:** desktop **không có header**; nav, social (GitHub/Notion) và theme nằm ở sidebar (`Sidebar` của shadcn trong `packages/ui`), thu gọn/mở bằng rail hoặc `Ctrl/Cmd+B`. Header chỉ còn bản mobile `md:hidden` (trigger mở drawer, tên, `ThemeToggle`, `ModeSwitch`); `Sidebar` tự dựng sheet mobile (không còn `MobileDrawer` tự viết), `Escape` đóng. Bề mặt chuột (link/button/input/Select) được phép. `/` mở mặc định ở chế độ **Agent**; `ModeSwitch` "Agent"/"Trang" ở sidebar là cách chuyển chính (`/go ...` cũng chuyển sang Trang rồi cuộn tới section), ngoài ra nút "Chat với agent" ở footer chuyển từ Trang sang Agent (và focus ô nhập). `AppShell` (`apps/web/src/components/app-shell.tsx`) bọc `children` trong `AgentConsoleProvider` + `SidebarProvider`; `SiteFooter` mảnh chỉ hiển thị ở chế độ Trang (vẫn mount, hidden + inert ở chế độ Agent). Mode là **view state** cục bộ, không phải route: mặc định `agent` khi mở `/`, đổi bằng `ModeSwitch` hoặc khi `/go ...` chuyển sang Trang; chuyển mode không đổi URL và reload trở về mặc định `agent`. Nội dung trang vẫn mount (hidden + inert) ở chế độ Agent để giữ state (draft đặt lịch, bộ lọc dự án, section đang mở) khi chuyển mode/section; SEO/ISR không còn là mục tiêu — nội dung phát hành qua `/llms.txt` và tool MCP `navigate_section`. Chỉ còn route `/`, `/api/*` và `/llms.txt`.
- **Một `AgentConsoleProvider`, một bề mặt agent inline:** `apps/web/src/components/agent/use-agent-console.tsx` giữ thread, sessions, `runCommand`, `handleToolCall`... `AgentConsole` chỉ render inline trong chế độ Agent (không còn `variant`, sheet, nút nổi hay `Ctrl/Cmd+Shift+A`). Một instance duy nhất ⇒ đổi chế độ không reset hội thoại.
- **Session lưu trong memory:** sidebar chế độ Agent có "New chat" + danh sách session (snapshot `messages` của thread, title lấy từ câu hỏi đầu), không xuống localStorage. Chọn/xóa session `stop()` stream trước rồi `setMessages(snapshot)`; `/clear` xóa thread hiện tại nhưng **không** tạo session mới. Nút **Stop** hiện khi agent đang trả lời.
- **`packages/ui` (shadcn monorepo):** dual exports — `"."` → `dist` cho consumer publish; `./components/*`, `./lib/*`, `./hooks/*`, `./globals.css` → source cho monorepo. `apps/web` import subpath source. Shell dùng các component shadcn trong package: `Sidebar` (+ `SidebarProvider`/`SidebarInset`/`useSidebar`), `Avatar`, `ToggleGroup`, `Skeleton` và token `--sidebar*` trong `globals.css`. Quy ước thêm component: `packages/ui/CONTRIBUTING.md`.
- **Dark mode / theme:** next-themes (attribute `class`), token `:root`/`.dark` trong `packages/ui/src/styles/globals.css`; `ThemeBridge` giữ surface cho agent; `ThemeSwitch` (3 lựa chọn Sáng/Tối/Hệ thống) ở sidebar, `ThemeToggle` (sun/moon) ở header mobile và nút nổi góc trên phải trên desktop. **Palette monochrome hiện tại là TẠM THỜI** (lấy theo repo mẫu tham khảo), không phải nhận diện vĩnh viễn: khi đổi nhận diện chỉ sửa block token `:root`/`.dark` trong `packages/ui/src/styles/globals.css`.
- **Agent console / WebMCP:** `apps/web/src/agent/` (policy → confirm → primitives, console parser, WebMCP registrar). Console hỗ trợ `/snapshot`, `/query`, `/go home|experience|blog|book|how-it-works`, `/go post|project <slug>`, `/open github|notion|meeting`, `/act theme|filter|book ...`, `/help`, `/clear`; `/open meeting` mở link cuộc họp của lần đặt lịch gần nhất và `/act book reset` xóa draft, slot cùng link đó. Console render theo pattern shadcn AI Elements: một thread `MessageScroller` với `Message`/`Bubble`, `PromptInput`, `Trace`/`CodeBlock`, `Confirmation Item` (pattern compose ở `apps/web/src/components/agent/`; `Card`/`Badge`/`Separator` dùng cho khung console và nhãn lệnh). `/clear` xóa cả thread: tin model (`setMessages([])`) lẫn log lệnh. `motion` (animation item, `MESSAGE_ANIMATIONS` ở `src/lib/message-animations.ts`) và `streamdown` (markdown reply) là dependency của `apps/web`; `packages/ui/src/styles/globals.css` có `@source` tới `streamdown/dist/*.js`. Điều hướng qua `SiteNavBridge` gọi `onNavigate` (cuộn tới section / mở chi tiết tại chỗ) và mở link ngoài ở tab mới; không dùng router. WebMCP (`document.modelContext`) là API draft: đăng ký 4 tool (act, query, snapshot, navigate_section) khi browser hỗ trợ và luôn từ chối bước cần confirm. Docs: `apps/web/src/agent/README.md`.
- **Ngoại lệ approval:** `AlertDialog` (`requestConfirmation` → `ConfirmProvider`) vẫn là gate duy nhất; `Item` "Chờ xác nhận" chỉ hiển thị trạng thái, **không có nút Approve/Deny** (tránh hai bề mặt duyệt cho cùng một hành động). Hướng nâng cấp nếu sau này bỏ `AlertDialog` cho path model: `addToolApprovalResponse` + `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses`, bật `needsApproval` trên tool.
- **Agent console một bề mặt:** chế độ Agent render inline (chat-first, starter prompts, dot-grid); chế độ Trang không còn console thứ hai (không sheet, không nút nổi, không `Ctrl/Cmd+Shift+A`) — footer có "Chat với agent" để chuyển sang Agent và focus ô nhập. Mỗi lệnh hiện Trace line hoạt động (`collecting`, `preparing`, `rendering`, `done`, `error`) trong cùng thread với hội thoại model. Ô nhập nhận lệnh `/...` chạy cục bộ hoặc câu hỏi gửi model. Tool đã chạy có card tóm tắt (`tool-card.tsx`) + follow-up chips (`follow-ups.ts`); reply theo nhịp thinking tối thiểu ~600ms (`use-thinking-pace.ts`, tôn trọng reduced motion).
- **Model bridge:** `apps/web/src/agent/model/` (`provider.ts`, `tools.ts`, `tool-activity.ts`) + `POST /api/agent-chat`; 8 tool `snapshot|query|go|open|theme|filter|book|book_submit` map về đúng lệnh console qua `toConsoleCommand`, `book_submit` vẫn qua hộp thoại xác nhận. Env server-side `AGENT_MODEL_PROVIDER` (model id do Sandbase phục vụ) và `SANDBASE_API_KEY`; chưa set thì console vẫn chạy chế độ gõ tay. **Provider:** Sandbase OpenAI-compatible (`@ai-sdk/openai-compatible`, `https://api.sandbase.ai/v1`); cần set `SANDBASE_API_KEY` + `AGENT_MODEL_PROVIDER` và gate `/api/agent-chat` ở tầng deployment trước khi bật key.
- **Test riêng:** `pnpm --filter @thaipham-coder/ui test`, `pnpm --filter web test`; full vẫn là `pnpm turbo run lint typecheck test build`.
