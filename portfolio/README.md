# Portfolio `phamhongthai.cv`

Portfolio Next.js cho nhà tuyển dụng: UI kit, blog và lịch đặt chỗ đều là artifact chạy thử được. Monorepo pnpm + Turborepo gồm 3 workspace (`@thaipham-coder/ui`, `@thaipham-coder/blog`, `@thaipham-coder/scheduling`) và app Next.js tự tiêu thụ chúng. Khi publish thì dùng **GitHub Packages**, không phải npmjs.org.

Giao diện chính thức (từ 2026-12-18): một trang `/` theo bố cục repo mẫu, dựng bằng component shadcn trong `packages/ui`, nội dung thật tiếng Việt; hai chế độ **Trợ lý** / **Trang**; 16 chứng chỉ IBM có PDF gốc + ảnh preview, Zalo mở QR trong dialog; không hiển thị email/phone.

## Tài liệu

- Thiết kế: `C:\Users\admin\.opencode\plan\2026-12-11-portfolio-design.md`
- Kế hoạch triển khai: `C:\Users\admin\.opencode\plan\2026-12-11-portfolio-implementation-plan.md` — xem mục **"Việc của bạn"** cho các việc ngoài code (tài khoản, secret, domain...).
- Nội dung thật từ CV: `C:\Users\admin\.opencode\plan\2026-12-11-portfolio-content.md`
- Shell agent-first hai chế độ: [spec](../docs/superpowers/specs/2026-12-14-dual-mode-agent-shell-design.md) · [plan](../docs/superpowers/plans/2026-12-14-dual-mode-agent-shell.md)
- Giao diện mẫu & nội dung thật (giao diện chính thức): [spec mẫu](../docs/superpowers/specs/2026-12-17-sample-presentation-design.md) · [spec nội dung thật](../docs/superpowers/specs/2026-12-17-real-content-design.md) · [plan nội dung thật](../docs/superpowers/plans/2026-12-17-real-content.md)
- Branch protection & Vercel setup: [`docs/branch-protection.md`](docs/branch-protection.md)
- README của app Next.js: [`apps/web/README.md`](apps/web/README.md)

## Cấu trúc

```
portfolio/                     # gốc monorepo (mọi lệnh pnpm chạy tại đây)
├── apps/web/                  # Next.js 16 App Router: /, /api/*, /llms.txt
│   ├── src/components/        # app-shell.tsx → sample/app-shell.tsx: một giao diện chính thức,
│   │   │                      #   hai chế độ Trợ lý / Trang, một AgentConsoleProvider
│   │   ├── sample/            #   sidebar, mode-switch, page-view, page/{hero,experience,projects,
│   │   │                      #   blog,research,education,skills,contact}, agent/{console,welcome,
│   │   │                      #   composer,turn}, booking-sheet, motion, brand-icons
│   │   ├── agent/             # use-agent-console.tsx, tool-widget.tsx, follow-ups.ts, mark.tsx,
│   │   │                      #   markdown.tsx, reasoning-line.tsx, tool-line.tsx, activity-summary.ts,
│   │   │                      #   starter-prompts.ts, use-thinking-pace.ts, types.ts
│   │   └── presentational/    # post-list, project-cards, experience-list, booking-summary
├── packages/
│   ├── ui/                    # component + theme + CLI demo (shadcn/Base UI)
│   ├── blog/                  # types, Notion client, sync, CLI init
│   └── scheduling/            # slots/timezone, Cal.com client, .ics, CLI demo
├── config/packages.json       # scope + tên 3 package (nguồn chân lý)
├── scripts/upload-r2.ts       # upload asset lên Cloudflare R2
└── docs/branch-protection.md
.github/workflows/             # CI/CD ở repo root (job dùng working-directory: portfolio)
```

> **Palette monochrome là tạm thời** (theo repo mẫu tham khảo, không phải nhận diện thương hiệu). Token nằm ở block `:root`/`.dark` trong `packages/ui/src/styles/globals.css`; đổi nhận diện sau này chỉ sửa block đó.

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
| `NOTION_TOKEN`, `NOTION_DATABASE_ID` | `scripts/sync-blog-r2.ts`, workflow `sync-blog.yml` |
| `CALCOM_API_KEY`, `CALCOM_EVENT_TYPE_ID` | `/api/availability`, `/api/book` (Cal.com) |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | `scripts/upload-r2.ts`, `scripts/sync-blog-r2.ts` |
| `REVALIDATE_SECRET` | `POST /api/revalidate` (ISR on demand) |
| `VERCEL_TOKEN` | Deploy workflow (Vercel CLI) |

## Blog, asset & đặt lịch

- **Blog (Notion → R2):** Notion database là nguồn chân lý. Workflow `sync-blog.yml` chạy mỗi 30 phút: `node scripts/sync-blog-r2.ts` lấy các bài Published (kèm block) từ Notion, mirror ảnh lên Cloudflare R2 và publish `blog/posts.json`, rồi gọi `POST /api/revalidate` (header `x-revalidate-secret`). Web đọc `blog/posts.json` từ CDN lúc runtime qua Vercel Runtime Cache (`use cache: remote`) — nội dung blog không còn commit vào repo. Chạy tay từ gốc monorepo: `node --env-file=.env scripts/sync-blog-r2.ts`.
- **Asset (Cloudflare R2):** `node --env-file=.env scripts/upload-r2.ts <slug> <file>` upload lên bucket `phamhongthai-assets`, phục vụ công khai qua `https://cdn.phamhongthai.cv` (đã cấu hình trong `apps/web/next.config.ts`).
- **Ảnh của site (Vercel Blob):** avatar, QR Zalo, logo công ty và 16 chứng chỉ (PDF + preview) nằm trong Blob store public `portfolio-assets` (region `hkg1`), prefix `images/v1/**`; base URL ở `apps/web/src/data/assets.ts`. Blob là bất biến: đổi ảnh = upload bộ mới dưới `images/v2/**` bằng `vercel blob put <file> --pathname images/v2/<path> --access public --cache-control-max-age 31536000`, bump `BLOB_ASSETS_VERSION`, rồi deploy. Không dùng `next/image` cho các asset này (tránh phí Image Optimization).
- **Đặt lịch (Cal.com):** `/book` gọi `/api/availability` và `/api/book`; Cal.com là nguồn chân lý cho slot trống và xử lý booking thật, sau đó trả file `.ics`.

## CI/CD & hạ tầng

Luồng deploy chuẩn (chỉ chạy sau khi CI xanh):

1. `git push origin main` → workflow **CI** (`ci.yml`, job `check`): checkout **v6** (repo SHA-256), pnpm 9, Node **26**, `pnpm install --frozen-lockfile`, rồi `pnpm turbo run lint typecheck test build`.
2. CI thành công → workflow **Deploy** (`deploy.yml`) chạy qua `workflow_run` với điều kiện `conclusion == 'success'` và `event == 'push'` → `npx vercel deploy --prod --cwd apps/web`.
3. Deploy cần GitHub **Variables** `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` và **Secret** `VERCEL_TOKEN`.
4. Vercel Git auto-deploy production **đã tắt**: Settings → Build and Deployment → Ignored Build Step = **Don’t build anything** (CLI deploy trong `deploy.yml` không bị ảnh hưởng).
5. `sync-blog.yml`: cron 30 phút + chạy tay → publish `blog/posts.json` + ảnh lên R2 → gọi `/api/revalidate`.
6. `release.yml`: tag `v*` → publish 3 package lên **GitHub Packages** (`packages: write`, `NODE_AUTH_TOKEN: GITHUB_TOKEN`, `publishConfig.registry`). **Đã kích hoạt** — tag `v0.1.0` đã publish.

- **DNS vẫn ở Cloudflare** cho `phamhongthai.cv` (nameserver Cloudflare); không chuyển nameserver sang Vercel. Vercel chỉ nhận domain qua bản ghi DNS.
- Không hiển thị email/phone trên website; liên hệ qua Zalo (QR trong dialog) hoặc đặt lịch qua Cal.com.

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

- Bảng trên kiểm tra ngày 2026-12-11, trước khi gộp section (15/12: bỏ các route riêng `/experience`, `/blog`, `/blog/[slug]`, `/projects/[slug]`, `/book`, `/how-it-works`) và thay giao diện (17–18/12). Hiện chỉ còn `/`, `/api/*`, `/llms.txt` — cần kiểm tra lại production sau khi deploy.
- **Đã publish** `v0.1.0` lên GitHub Packages (tag `v0.1.0`); website không hiển thị lệnh `pnpm dlx`. Không dùng npmjs.org/`NPM_TOKEN` — luồng publish là GitHub Packages.
- Bản ghi DNS cần giữ chế độ **DNS only** nếu đổi nameserver/proxy sau này — kiểm tra trong dashboard Cloudflare.
- Khi thay đổi code, chạy local `pnpm turbo run lint typecheck test build` rồi push `main`; đợi CI xanh rồi Deploy mới là luồng chuẩn.
