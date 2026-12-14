# Portfolio `phamhongthai.cv`

Portfolio Next.js cho nhà tuyển dụng: UI kit, blog và lịch đặt chỗ đều là artifact chạy thử được. Monorepo pnpm + Turborepo gồm 3 workspace (`@thaipham-coder/ui`, `@thaipham-coder/blog`, `@thaipham-coder/scheduling`) và app Next.js tự tiêu thụ chúng. Khi publish thì dùng **GitHub Packages**, không phải npmjs.org.

## Tài liệu

- Thiết kế: `C:\Users\hongthai\.opencode\plan\2026-12-11-portfolio-design.md`
- Kế hoạch triển khai: `C:\Users\hongthai\.opencode\plan\2026-12-11-portfolio-implementation-plan.md` — xem mục **"Việc của bạn"** cho các việc ngoài code (tài khoản, secret, domain...).
- Nội dung thật từ CV: `C:\Users\hongthai\.opencode\plan\2026-12-11-portfolio-content.md`
- Shell agent-first hai chế độ: [spec](../docs/superpowers/specs/2026-12-14-dual-mode-agent-shell-design.md) · [plan](../docs/superpowers/plans/2026-12-14-dual-mode-agent-shell.md)
- Branch protection & Vercel setup: [`docs/branch-protection.md`](docs/branch-protection.md)
- README của app Next.js: [`apps/web/README.md`](apps/web/README.md)

## Cấu trúc

```
portfolio/                     # gốc monorepo (mọi lệnh pnpm chạy tại đây)
├── apps/web/                  # Next.js 16 App Router: /, /experience, /projects/[slug],
│                              #   /blog, /blog/[slug], /book, /how-it-works, /api/*
│   └── src/components/        # app-shell.tsx (shell hai chế độ Agent/Trang), sidebar.tsx,
│       │                      #   site-header.tsx, site-footer.tsx, mode-switch.tsx, theme-toggle.tsx
│       └── agent/             # use-agent-console.tsx (một AgentConsoleProvider cho cả hai
│                              #   bề mặt inline/sheet), tool-card.tsx, follow-ups.ts,
│                              #   agent-welcome.tsx, starter-prompts.ts, use-thinking-pace.ts, mark.tsx
├── packages/
│   ├── ui/                    # component + theme + CLI demo
│   ├── blog/                  # types, Notion client, sync, CLI init
│   └── scheduling/            # slots/timezone, Cal.com client, .ics, CLI demo
├── content/blog/              # JSON do sync từ Notion sinh ra (commit vào repo)
├── config/packages.json       # scope + tên 3 package (nguồn chân lý)
├── scripts/upload-r2.ts       # upload asset lên Cloudflare R2
└── docs/branch-protection.md
.github/workflows/             # CI/CD ở repo root (job dùng working-directory: portfolio)
```

> **Palette monochrome là tạm thời** (theo repo mẫu tham khảo, không phải nhận diện thương hiệu). Token nằm trong một block có comment "tạm thời" ở `packages/ui/src/styles/globals.css`; đổi nhận diện sau này chỉ sửa block đó.

## Yêu cầu

- Node.js 26 (đồng bộ cả CI, sync và release).
- pnpm 9 (`corepack enable && corepack prepare pnpm@9.15.9 --activate`).

## Cài đặt & chạy

```bash
pnpm install
pnpm --filter web dev          # http://localhost:3000
```

`pnpm --filter web dev` tự chạy `predev` để build các package workspace mà web phụ thuộc (`pnpm --filter "web^..." build`) trước khi mở Next.js: `exports` của các package trỏ vào `dist/` (đã gitignore) nên fresh clone chưa resolve được `@thaipham-coder/*`. Muốn build riêng từ gốc monorepo: `pnpm --filter "./packages/*" build`.

Kiểm tra chất lượng (đúng lệnh CI chạy):

```bash
pnpm turbo run lint typecheck test build
```

> **Đã publish `v0.1.0` lên GitHub Packages.** Ba workspace (`ui`, `blog`, `scheduling`) cũng dùng nội bộ để app build. Website không hiển thị lệnh `pnpm dlx` hay thông tin package. Luồng publish theo [GitHub Packages npm registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry): scope `@thaipham-coder`, registry `https://npm.pkg.github.com`, `GITHUB_TOKEN` + `packages: write`. Để publish version mới: tăng `version` trong 3 package.json rồi push tag `v...`.

## Biến môi trường

Copy `portfolio/.env.example` thành `apps/web/.env.local` (web app tự nạp) hoặc `.env` ở gốc monorepo cho các script, rồi điền giá trị. Script **không tự đọc** `.env`: nạp bằng `node --env-file=.env ...` (Node ≥ 20.6) hoặc export biến trong shell trước khi chạy. **Không commit giá trị thật** — `.env` và `.env.*` đã bị `.gitignore` chặn, chỉ `.env.example` được track.

| Biến | Dùng ở đâu |
|---|---|
| `NOTION_TOKEN`, `NOTION_DATABASE_ID` | Sync blog (`packages/blog`), workflow `sync-blog.yml` |
| `CALCOM_API_KEY`, `CALCOM_EVENT_TYPE_ID` | `/api/availability`, `/api/book` (Cal.com) |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | `scripts/upload-r2.ts` |
| `REVALIDATE_SECRET` | `POST /api/revalidate` (ISR on demand) |
| `VERCEL_TOKEN` | Deploy workflow (Vercel CLI) |

## Blog, asset & đặt lịch

- **Blog (Notion):** Notion database là nguồn chân lý. Sync thủ công từ gốc monorepo: `node --env-file=.env packages/blog/bin/sync.ts` sinh `content/blog/*.json` (hoặc `pnpm --filter @thaipham-coder/blog sync` nếu đã export biến môi trường). Workflow `sync-blog.yml` chạy mỗi 30 phút và mở PR với nội dung đã sync. App đọc JSON lúc build, cache `hours` (`cacheComponents`), có thể làm mới on-demand qua `POST /api/revalidate` (header `x-revalidate-secret`).
- **Asset (Cloudflare R2):** `node --env-file=.env scripts/upload-r2.ts <slug> <file>` upload lên bucket `phamhongthai-assets`, phục vụ công khai qua `https://cdn.phamhongthai.cv` (đã cấu hình trong `apps/web/next.config.ts`).
- **Đặt lịch (Cal.com):** `/book` gọi `/api/availability` và `/api/book`; Cal.com là nguồn chân lý cho slot trống và xử lý booking thật, sau đó trả file `.ics`.

## CI/CD & hạ tầng

Luồng deploy chuẩn (chỉ chạy sau khi CI xanh):

1. `git push origin main` → workflow **CI** (`ci.yml`, job `check`): checkout **v6** (repo SHA-256), pnpm 9, Node **26**, `pnpm install --frozen-lockfile`, rồi `pnpm turbo run lint typecheck test build`.
2. CI thành công → workflow **Deploy** (`deploy.yml`) chạy qua `workflow_run` với điều kiện `conclusion == 'success'` và `event == 'push'` → `npx vercel deploy --prod --cwd apps/web`.
3. Deploy cần GitHub **Variables** `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` và **Secret** `VERCEL_TOKEN`.
4. Vercel Git auto-deploy production **đã tắt**: Settings → Build and Deployment → Ignored Build Step = **Don’t build anything** (CLI deploy trong `deploy.yml` không bị ảnh hưởng).
5. `sync-blog.yml`: cron 30 phút + chạy tay → PR nội dung blog.
6. `release.yml`: tag `v*` → publish 3 package lên **GitHub Packages** (`packages: write`, `NODE_AUTH_TOKEN: GITHUB_TOKEN`, `publishConfig.registry`). **Chưa kích hoạt** — chưa tạo tag.

- **DNS vẫn ở Cloudflare** cho `phamhongthai.cv` (nameserver Cloudflare); không chuyển nameserver sang Vercel. Vercel chỉ nhận domain qua bản ghi DNS.
- Không hiển thị email/phone trên website; liên hệ qua Cal.com.

## Kiểm tra production (Task 14)

Kiểm tra thật ngày **2026-12-11** (PowerShell trên Windows). Chú giải: ✅ đạt · ⏳ chờ việc bên ngoài · ❌ lỗi.

| Kiểm tra | Lệnh | Kết quả thật | Trạng thái |
|---|---|---|---|
| DNS apex | `curl.exe -I https://phamhongthai.cv` | `HTTP/1.1 308` → `Location: https://www.phamhongthai.cv/` (`Server: Vercel`) | ✅ |
| DNS www | `curl.exe -I https://www.phamhongthai.cv` | `HTTP/1.1 200` | ✅ |
| R2 custom domain | `curl.exe -I https://cdn.phamhongthai.cv/blog/hello-world/cover.png` | `HTTP/1.1 200`, `image/png`, 70 bytes | ✅ |
| Prod `/how-it-works` | `curl.exe -I https://www.phamhongthai.cv/how-it-works` | `HTTP/1.1 200`; HTML có "1. Workspace code", không có `pnpm dlx` | ✅ |
| Prod `/book` | `curl.exe -I https://www.phamhongthai.cv/book` | `HTTP/1.1 200` | ✅ |
| `/book` → `/api/availability` | `curl.exe "https://www.phamhongthai.cv/api/availability?date=2026-12-12"` | 8 slot `12:00Z–16:00Z` = 19:00–23:00 giờ VN | ✅ |

Ghi chú:

- Chưa publish: không tạo tag `v*`, website không hiển thị lệnh `pnpm dlx`. Không dùng npmjs.org/`NPM_TOKEN` — luồng publish là GitHub Packages.
- Bản ghi DNS cần giữ chế độ **DNS only** nếu đổi nameserver/proxy sau này — kiểm tra trong dashboard Cloudflare.
- Khi thay đổi code, chạy local `pnpm turbo run lint typecheck test build` rồi push `main`; đợi CI xanh rồi Deploy mới là luồng chuẩn.
