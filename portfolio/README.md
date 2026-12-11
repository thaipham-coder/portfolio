# Portfolio `phamhongthai.cv`

Portfolio Next.js cho nhà tuyển dụng: UI kit, blog và lịch đặt chỗ đều là artifact chạy thử được. Monorepo pnpm + Turborepo gồm 3 package publish lên npm (`@hongthaidotdev/ui`, `@hongthaidotdev/blog`, `@hongthaidotdev/scheduling`) và app Next.js tự tiêu thụ chúng.

## Tài liệu

- Thiết kế: `C:\Users\hongthai\.opencode\plan\2026-12-11-portfolio-design.md`
- Kế hoạch triển khai: `C:\Users\hongthai\.opencode\plan\2026-12-11-portfolio-implementation-plan.md` — xem mục **"Việc của bạn"** cho các việc ngoài code (tài khoản, secret, domain...).
- Nội dung thật từ CV: `C:\Users\hongthai\.opencode\plan\2026-12-11-portfolio-content.md`
- Branch protection & Vercel setup: [`docs/branch-protection.md`](docs/branch-protection.md)
- README của app Next.js: [`apps/web/README.md`](apps/web/README.md)

## Cấu trúc

```
portfolio/                     # gốc monorepo (mọi lệnh pnpm chạy tại đây)
├── apps/web/                  # Next.js 16 App Router: /, /experience, /projects/[slug],
│                              #   /blog, /blog/[slug], /book, /how-it-works, /api/*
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

## Yêu cầu

- Node.js 24 (đồng bộ cả CI, sync và release — vitest 5 yêu cầu Node ≥ 22.12).
- pnpm 9 (`corepack enable && corepack prepare pnpm@9.15.9 --activate`).

## Cài đặt & chạy

```bash
pnpm install
pnpm --filter web dev          # http://localhost:3000
```

`pnpm --filter web dev` tự chạy `predev` để build các package workspace mà web phụ thuộc (`pnpm --filter "web^..." build`) trước khi mở Next.js: `exports` của các package trỏ vào `dist/` (đã gitignore) nên fresh clone chưa resolve được `@hongthaidotdev/*`. Muốn build riêng từ gốc monorepo: `pnpm --filter "./packages/*" build`.

Kiểm tra chất lượng (đúng lệnh CI chạy):

```bash
pnpm turbo run lint typecheck test build
```

Chạy thử từng package qua CLI (sau khi publish):

```bash
pnpm dlx @hongthaidotdev/ui demo
pnpm dlx @hongthaidotdev/blog init
pnpm dlx @hongthaidotdev/scheduling demo
```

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

- **Blog (Notion):** Notion database là nguồn chân lý. Sync thủ công từ gốc monorepo: `node --env-file=.env packages/blog/bin/sync.ts` sinh `content/blog/*.json` (hoặc `pnpm --filter @hongthaidotdev/blog sync` nếu đã export biến môi trường). Workflow `sync-blog.yml` chạy mỗi 30 phút và mở PR với nội dung đã sync. App đọc JSON lúc build, cache `hours` (`cacheComponents`), có thể làm mới on-demand qua `POST /api/revalidate` (header `x-revalidate-secret`).
- **Asset (Cloudflare R2):** `node --env-file=.env scripts/upload-r2.ts <slug> <file>` upload lên bucket `phamhongthai-assets`, phục vụ công khai qua `https://cdn.phamhongthai.cv` (đã cấu hình trong `apps/web/next.config.ts`).
- **Đặt lịch (Cal.com):** `/book` gọi `/api/availability` và `/api/book`; Cal.com là nguồn chân lý cho slot trống và xử lý booking thật, sau đó trả file `.ics`.

## CI/CD & hạ tầng

- `ci.yml`: push `main` / pull request → `pnpm turbo run lint typecheck test build`.
- `deploy.yml`: chỉ chạy sau khi CI trên `main` xanh → `vercel deploy --prod`.
- `sync-blog.yml`: cron 30 phút + chạy tay → PR nội dung blog.
- `release.yml`: tag `v*` → publish 3 package lên npm.
- **DNS vẫn ở Cloudflare** cho `phamhongthai.cv` (nameserver Cloudflare); không chuyển nameserver sang Vercel. Vercel chỉ nhận domain qua bản ghi DNS.
- Không hiển thị email/phone trên website; liên hệ qua Cal.com.

## Kiểm tra production (Task 14)

Kiểm tra thật ngày **2026-12-11** (PowerShell trên Windows). Chú giải: ✅ đạt · ⏳ chờ việc bên ngoài · ❌ lỗi.

| Kiểm tra | Lệnh | Kết quả thật | Trạng thái |
|---|---|---|---|
| DNS apex | `nslookup phamhongthai.cv` | Timeout với resolver nội bộ; hỏi `1.1.1.1`/authoritative: `Name: phamhongthai.cv` nhưng **không có A/AAAA**, chỉ SOA từ `anahi.ns.cloudflare.com`. Domain vẫn do Cloudflare quản lý DNS. | ⏳ chờ trỏ về Vercel |
| DNS www | `nslookup www.phamhongthai.cv` | `*** can't find www.phamhongthai.cv: Non-existent domain` | ⏳ chờ tạo CNAME |
| R2 custom domain | `curl.exe -I https://cdn.phamhongthai.cv/blog/hello-world/cover.png` | `HTTP/1.1 404 Not Found` (`Server: cloudflare`) — domain phân giải và phục vụ qua Cloudflare, nhưng chưa có asset tại key này | ⏳ chờ upload asset để xác nhận 200 public read |
| Prod `/how-it-works` | `curl.exe -I https://phamhongthai.cv/how-it-works` | `curl: (6) Could not resolve host: phamhongthai.cv` | ⏳ chờ deploy |
| Prod `/book` | `curl.exe -I https://phamhongthai.cv/book` | `curl: (6) Could not resolve host: phamhongthai.cv` | ⏳ chờ deploy |
| `/book` → `/api/availability` | mở `/book` sau deploy | Chưa kiểm tra được vì site chưa truy cập được | ⏳ chờ deploy |

Ghi chú:

- Bản ghi DNS phải ở chế độ **DNS only** lúc Vercel cấp SSL (sau đó mới cân nhắc proxy). Không thể xác nhận proxy/DNS-only từ ngoài — kiểm tra trong dashboard Cloudflare.
- Khi các việc trên xong, chạy lại đúng các lệnh trong bảng và đổi ⏳ thành ✅. Mục "Việc của bạn" trong kế hoạch là danh sách gốc các việc cần làm.
