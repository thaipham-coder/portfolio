# Thiết kế: Blog & ảnh blog qua Cloudflare R2 + CDN

Ngày: 2026-12-18 · Trạng thái: **chờ phê duyệt** · Xuất phát từ `main` @ `eb0014a`

## 1. Bối cảnh và vấn đề đã xác minh

Chủ site viết blog trên Notion và muốn việc đó **không làm thay đổi mã nguồn website**, cũng **không cần deploy lại** để bài mới xuất hiện. Kiểm tra hiện trạng cho thấy điều đó chưa đúng:

1. `sync-blog.yml` (cron 30 phút) gọi `fetchPublishedPosts()` (`packages/blog/src/notion.ts`) rồi `writePosts()` (`packages/blog/src/sync.ts`) ghi `portfolio/content/blog/*.json` vào repo và mở PR `blog-sync` → bài mới vẫn tạo commit/PR trong repo.
2. `apps/web/src/lib/posts.ts:17` đọc trực tiếp các file JSON đó từ đĩa lúc build; `app/page.tsx` gọi `getAllPosts()`. Build xác nhận `┌ ○ /` là **Static, prerendered at build** — muốn bài mới lên phải merge PR rồi build/deploy lại.
3. `POST /api/revalidate` tồn tại nhưng gọi `revalidatePath("/blog")`; route `/blog` đã bị xoá từ commit `fef7810` (hiện chỉ còn `/`, `/api/*`, `/llms.txt`), và không workflow nào gọi endpoint này. Đường “làm mới không deploy” vì thế không có tác dụng.
4. Ảnh blog: `Cover` của Notion chỉ được chép thành `coverR2Url` vào JSON; upload lên R2 là **thủ công** (`scripts/upload-r2.ts`); `post-list.tsx` hiện chỉ render chữ. `hello-world.json` có `coverR2Url: null` dù object `blog/hello-world/cover.png` trên CDN vẫn trả `200`.

Agent không bị ảnh hưởng bởi việc đổi nguồn dữ liệu: `getAllPosts()` chỉ được dùng ở `app/page.tsx` và `app/llms.txt/route.ts`; agent nhận `posts: Post[]` qua props (`components/agent/use-agent-console.tsx`) và tools đọc từ dependency đó (`agent/model/read-tools.ts`). Không đổi model/tools/system prompt/dữ liệu profile.

## 2. Định nghĩa “xong” của chủ site

Sau khi viết/xuất bản một bài trên Notion:

- Repo website **không** thay đổi (không JSON, không PR tự động của nội dung).
- Không cần `git push` hay deploy lại để bài xuất hiện.
- Bài mới (và ảnh bìa nếu có) xuất hiện trên website trong vòng khoảng 30 phút (chu kỳ sync hiện có), hoặc ngay sau khi `revalidate` chạy.
- Chỉ deploy khi đổi mã nguồn Website.

## 3. Mục tiêu / Không phải mục tiêu / Anti-goals

**Mục tiêu**

- Notion là nguồn chân lý duy nhất cho nội dung blog; R2/CDN là nơi phát hành nội dung + ảnh.
- Website đọc danh sách bài từ CDN lúc chạy, có cache ngắn và làm mới theo yêu cầu.
- Ảnh bìa blog upload lên R2, phục vụ qua `cdn.phamhongthai.cv`, và hiển thị lại trong section Blog.
- `pnpm turbo run lint typecheck test build` xanh; test phủ luồng fetch/cache/revalidate/ảnh.
- Cập nhật README/HANDOFF/spec cho đúng luồng mới.

**Không phải mục tiêu**

- Không đụng ảnh của site (avatar, logo, chứng chỉ, QR) — sẽ làm riêng bằng **Vercel Blob** ở đợt sau.
- Không đụng deploy workflow, credentials/DNS/Vercel, GitHub Packages.
- Không đổi agent (model/tools/prompt/session) hay dữ liệu profile.
- Không thêm dependency (`@aws-sdk/client-s3` đã có sẵn ở root).
- Không tạo PR trong đợt thiết kế/triển khai này khi chưa có lệnh của chủ site.

**Anti-goals**

- Vẫn ghi nội dung vào repo hoặc mở PR `blog-sync`.
- Vẫn cần redeploy để thấy bài mới.
- Giữ `revalidatePath("/blog")` khi route đó không tồn tại.
- Hiển thị ảnh từ URL tạm của Notion (hết hạn) thay vì CDN.
- Render email/phone; mọi chuỗi UI tiếng Việt.

## 4. Ràng buộc và quyết định đã chốt

- Chủ site đã chọn phương án **A** (Notion → R2 → web đọc CDN lúc chạy), xem §5.
- Giữ `Post` type (`packages/blog/src/types.ts`) nguyên dạng, kể cả field `coverR2Url`.
- Cache Components đã bật (`cacheComponents: true`, `partialPrefetching: true` trong `next.config.ts`) → dùng `'use cache'` + `cacheTag`/`cacheLife`, không tự làm cache trong component client.
- Bucket R2 `phamhongthai-assets` và custom domain `cdn.phamhongthai.cv` đã có; `next.config.ts` đã cho phép hostname CDN; GitHub Secrets có `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `REVALIDATE_SECRET`.
- Repo đang ở `main`, chưa push 38 commit so với `origin/main` — việc push/deploy là quyết định riêng, không thuộc design này.

## 5. Phương án đã cân nhắc

| | Cách | Được | Mất |
|---|---|---|---|
| **A** | **Notion → R2 (`posts.json` + ảnh) → web fetch CDN lúc chạy, cache ngắn + revalidate** | Đúng định nghĩa “xong”; tái dùng R2/CDN có sẵn; ảnh và nội dung cùng một nguồn; agent không đổi | `/` không còn prerender tĩnh cứng; web phụ thuộc CDN lúc chạy; cần secrets trong workflow và mock fetch trong test |
| B | Web gọi thẳng Notion API lúc chạy | Không có bước sync nội dung | Cần token runtime, chịu rate limit/độ trễ; ảnh vẫn phải mirror sang R2 → hai luồng; không dùng CDN cho nội dung |
| C | Giữ sync về repo + tự deploy/revalidate | Ít đổi nhất | Vẫn ghi JSON vào repo và mở PR → vi phạm mục tiêu của chủ site |

Chọn **A**. B và C lần lượt vi phạm “không đụng mã nguồn” hoặc tạo thêm gánh nặng runtime không cần thiết.

## 6. Thiết kế

### 6.1 Luồng dữ liệu mới

```
Notion (Published posts + Cover)
        │  sync-blog.yml — cron 30 phút / workflow_dispatch
        ▼
scripts/sync-blog-r2.ts  (orchestrator: gọi packages/blog + scripts/upload-r2.ts)
        │  fetchPublishedPosts() → Post[] → gán coverR2Url → serialize posts.json
        ▼
R2 bucket phamhongthai-assets
  ├── blog/posts.json                 (danh sách bài, thay content/blog/*.json)
  └── blog/<slug>/cover.<ext>         (ảnh bìa, nếu Notion có)
        │  CDN: https://cdn.phamhongthai.cv/...
        ▼
apps/web/src/lib/posts.ts  (async, 'use cache: remote' + cacheTag('posts'))
        ├── app/page.tsx → AppShell → SampleBlogSection → PostList
        ├── app/llms.txt/route.ts → buildLlmsTxt
        └── POST /api/revalidate → revalidateTag('posts', { expire: 0 }) sau upload
```

### 6.1.1 Cách viết bài trên Notion (làm rõ)

Database Notion `Blogs` là nơi soạn: **mỗi hàng = một bài**, các cột là property — **không thêm cột mới cho mỗi bài**. Đã kiểm tra bằng ảnh chụp app Notion desktop ngày 18/12: database đang có 1 hàng `Hello World` (`Slug = hello-world`, `Status = Published`, `Tags = Tùy thích`, `PublishedAt = 11/12/2026`) và các cột nhìn thấy `Title`, `Slug`, `Status`, `Tags`, `PublishedAt`, `Excerpt` (cột `Cover` nằm ngoài vùng nhìn, vẫn do code đọc). Property code đang đọc (`packages/blog/src/notion.ts`):

| Property | Loại | Ý nghĩa |
|---|---|---|
| `Title` | title | Tiêu đề |
| `Slug` | rich_text | Slug, dùng làm tên key/tránh trùng |
| `Status` | select/status | Chỉ `Published` mới lên web |
| `Tags` | multi_select | Nhãn |
| `PublishedAt` | date | Ngày đăng, dùng sort |
| `Excerpt` | rich_text | Mô tả ngắn |
| `Cover` | url hoặc files | Ảnh bìa; orchestrator mirror sang R2 |

**Nội dung bài nằm ở thân page (Notion blocks), không phải một cột.** Hiện `mapPageToPost()` gán `blocks: []` — bài mới từ Notion sẽ chỉ có tiêu đề/excerpt, **không có nội dung** (file `hello-world.json` hiện có blocks là do seed tay). Đây là lỗi phải sửa trong đợt này: `fetchPublishedPosts()` nhận option `includeBlocks` (workflow truyền `true`), dùng `page.id` để gọi `GET /v1/blocks/{id}/children` có phân trang, chuyển block có `rich_text` thành `{ type: <block.type>, text: <plain_text> }` — khớp `postBlockText()` ở `apps/web/src/lib/post-blocks.ts`; riêng block `image` thành `{ type: 'image', src, alt: <caption> }` để bài có ảnh trong thân (xem mẫu §11). `Post` type không đổi. Block không có text/ảnh (divider, video…) được bỏ qua.

Thiếu `Title`/`Slug` → bỏ bài đó và log cảnh báo, không làm hỏng `posts.json`. Với luồng mới, người dùng chỉ cần **tạo một hàng mới**, điền property, viết nội dung trong page và set `Status = Published`; không sửa code, không deploy.

### 6.2 Nội dung và ảnh trên R2

- File phát hành duy nhất: `blog/posts.json`, chứa mảng `Post[]` có cùng shape với `packages/blog/src/types.ts` (`slug`, `title`, `status`, `tags`, `publishedAt`, `excerpt`, `coverR2Url`, `blocks`). Ghi một file duy nhất giúp phát hành nguyên tử; không cần nhiều file + index.
- **Quyết định chỗ đặt glue (call của mình):** orchestrator là file mới `scripts/sync-blog-r2.ts` ở gốc monorepo — nơi duy nhất ghép `fetchPublishedPosts()`/`serializePosts()` từ `@thaipham-coder/blog` với helper upload của `scripts/upload-r2.ts`. `packages/blog` vẫn thuần (không import S3/credentials); việc rewrite `coverR2Url` nằm ở orchestrator, không đưa vào `notion.ts` (kẻo kéo secret vào test của package). Workflow chạy `node scripts/sync-blog-r2.ts` với env Notion + R2.
- `packages/blog`: giữ `fetchPublishedPosts()` và `sanitizeSlug()`; thêm hàm `serializePosts()` trả chuỗi JSON (dùng chung cho file và test). Giữ `writePosts()` nếu vẫn có chỗ dùng; nếu không còn, xoá kèm test theo nguyên tắc không dead code.
- `scripts/upload-r2.ts`: mở rộng `buildR2Key()` để nhận các key cố định nằm trong `blog/` (`blog/posts.json`, `blog/<slug>/cover.<ext>`), vẫn chặn path traversal (`sanitizeSlug`, `basename`). Helper upload nhận thêm `Cache-Control` theo từng object. Cập nhật `upload-r2.test.ts`.
- **Cache-Control trên R2 (call của mình):** `posts.json` upload với `Cache-Control: no-cache` để Cloudflare revalidate mỗi lần đọc (kiểm tra thực tế object hiện tại trả `cf-cache-status: DYNAMIC`); ảnh bìa upload với `Cache-Control: public, max-age=300` để vẫn có giới hạn cũ khi bị ghi đè. Không cần purge Cloudflare; `revalidateTag('posts')` chỉ lo cache của Next.
- Ảnh bìa: đọc từ property `Cover` của Notion (`notion.ts:readCover` hỗ trợ `url` lẫn `files`). Mọi URL `https://` **không** phải của `cdn.phamhongthai.cv` (file Notion lẫn external như Unsplash) đều được tải và mirror vào `blog/<slug>/cover.<ext>`, rồi `coverR2Url = https://cdn.phamhongthai.cv/blog/<slug>/cover.<ext>`; URL đã thuộc CDN này thì giữ nguyên. Từ chối URL không phải https hoặc ảnh quá lớn (ngưỡng cụ thể để builder chọn, đề xuất 10 MB). Nếu tải/upload lỗi → log cảnh báo, để `coverR2Url = null` nhưng **vẫn phát hành bài**; cron sau thử lại (upload idempotent). Ảnh trong thân bài (block `image`) đi theo cùng cơ chế: orchestrator tải `src`, upload vào `blog/<slug>/<filename>.<ext>` và ghi đè `src` thành URL CDN; rules https/kích thước/lỗi giữ nguyên như ảnh bìa.
- Workflow `sync-blog.yml`: bỏ bước `peter-evans/create-pull-request` và `add-paths`; thay bằng bước chạy orchestrator upload R2 (dùng secrets sẵn có). Sau upload, gọi `POST ${SITE_URL}/api/revalidate` với header `x-revalidate-secret: ${{ secrets.REVALIDATE_SECRET }}`. `SITE_URL` mặc định `https://www.phamhongthai.cv`, có thể override bằng GitHub Variable `vars.SITE_URL` (call của mình — không bắt buộc tạo biến mới); nếu thiếu secret thì log cảnh báo và vẫn hoàn tất sync (cache ngắn là fallback).
- `content/blog/*.json` bị xoá khỏi repo; fixture test nếu cần thì chuyển vào thư mục fixture của test. Không tạo file nội dung mới trong repo từ workflow.

### 6.3 Web đọc dữ liệu

- `apps/web/src/lib/posts.ts`: `getAllPosts()` trở thành `async`, dùng **`'use cache: remote'`** (không phải `'use cache'` thường), `cacheTag('posts')`, `cacheLife({ stale: 60, revalidate: 60, expire: 3600 })`; fetch `process.env.BLOG_CONTENT_URL ?? 'https://cdn.phamhongthai.cv/blog/posts.json'` — **đọc env theo tên** để cache key tồn tại qua deploy (điều kiện của Vercel: Next 16.5+, Turbopack, code không đọc `process.env` động). Shape tối thiểu (call của mình): **mọi lỗi fetch** (mạng, `403` từ egress của GitHub Actions, `404` object chưa publish, `5xx`) → `console.warn` + `[]` để build/prerender luôn xanh; chỉ JSON không phải mảng thì throw rõ ràng; mỗi entry có `slug` và `title` là string không rỗng, entry hỏng thì `console.warn` và bỏ. Sau đó lọc `status === 'Published'`, sort `publishedAt` mới nhất trước. `getPostBySlug()` trở thành async wrapper (hiện chưa có chỗ dùng; builder có thể xoá nếu `rg` xác nhận không ai import).
- **Vì sao chọn `use cache: remote` trên Vercel (đã đọc docs Next 16.5 + Vercel 18/12):** `'use cache'` thường lưu **in-memory, ephemeral theo instance** → hit rate thấp trên serverless; `fetch` với `next.revalidate/tags` là Data Cache cũ, Vercel đang gộp vào Runtime Cache và khuyến cáo không dùng cho code Cache Components mới. `'use cache: remote'` map tới **Vercel Runtime Cache** (regional, chia sẻ giữa function, tự động có sẵn — không cần custom `cacheHandlers`), và với Next 16.5.1 + Turbopack + env đọc theo tên thì entry **sống qua deploy**. `cacheLife` ở trên giữ bài vào được static shell (stale ≥ 30s, expire ≥ 5m) nhưng fallback tối đa 1 phút nếu chưa kịp revalidate.
- `app/page.tsx` và `app/llms.txt/route.ts`: `await getAllPosts()`. `/` và `/llms.txt` từ `○ Static` chuyển sang ISR/dynamic theo cache scope — hệ quả tất yếu, được chấp nhận. Phần còn lại của shell/agent giữ nguyên.
- `app/api/revalidate/route.ts`: giữ kiểm tra `REVALIDATE_SECRET` bằng `timingSafeEqual`; thay `revalidatePath("/blog")` bằng **`revalidateTag('posts', { expire: 0 })`** (single-arg đã deprecated; `updateTag` chỉ dùng trong Server Action, không dùng được ở Route Handler) để request sau upload **không nhận bản cũ**, kèm `revalidatePath('/')` và `revalidatePath('/llms.txt')` vì trên Vercel **Runtime Cache và ISR là hai lớp riêng**. Cập nhật comment. Trả `{ revalidated: true }` như cũ, `401` khi sai secret. Mỗi lần sync chỉ gọi một lần — thấp hơn nhiều giới hạn 50 lần/giây của Hobby.

### 6.4 Giao diện Blog

- `components/presentational/post-list.tsx`: khi `post.coverR2Url` có giá trị, render ảnh bìa bằng `<img>` thường (đã có tiền lệ dùng `<img>` trong `sample/page/education.tsx`), `loading="lazy"`, `alt` tiếng Việt có tên bài, CSS `aspect-video object-cover rounded-xl`; khi `null` thì không render khung ảnh (không placeholder/gãy ảnh). Phần chữ (tiêu đề, ngày, excerpt, tags, blocks mở rộng) giữ nguyên.
- Ảnh trong thân bài: bổ sung `postBlockImage(block)` ở `apps/web/src/lib/post-blocks.ts` trả `{ src, alt } | null`; `PostList` khi gặp block dạng `image` render `<img>` (lazy, `alt` từ caption, class tương tự ảnh bìa). `postBlockText()` vẫn trả caption cho consumer cũ (agent/llms.txt), không phá vỡ hành vi hiện tại.
- Không dùng `next/image` ở đợt này (repo hiện không import nó); `remotePatterns` trong `next.config.ts` giữ nguyên để dùng sau.

### 6.5 Test, dọn dẹp và tài liệu

- `tests/posts.test.ts`: đổi từ mock `node:fs` sang mock `global.fetch`, kiểm tra URL mặc định/có env, lọc Published, sort, `[]` + warn cho mọi lỗi fetch/HTTP (404, 403, 500, network), và vẫn throw khi JSON không phải mảng.
- `tests/llms-txt.test.ts`: chuyển sang async do `getAllPosts()` async.
- Test mới: `api/revalidate` gọi `revalidateTag('posts', { expire: 0 })` + `revalidatePath` và từ chối sai secret; `posts.json` fetch có `use cache: remote`/`cacheTag` (mock Next cache) và trả bài theo shape; `PostList` có ảnh khi `coverR2Url` và không có `<img>` khi null; serialize `posts.json` ở `packages/blog`; key R2 + `Cache-Control` ở `scripts/upload-r2.test.ts`; `fetchPublishedPosts({ includeBlocks: true })` chuyển Notion blocks thành `blocks` của `Post`; orchestrator mirror ảnh external/Notion thành URL CDN và gán `coverR2Url`.
- Xoá `content/blog/hello-world.json` và mọi import/dead code còn lại; cập nhật `portfolio/README.md`, `HANDOFF.md`, spec `2026-12-15-sections-consolidation-design.md` (phần mô tả “đồng bộ về JSON trong repo”) cho đúng luồng R2.
- Kiểm chứng: full gate `pnpm turbo run lint typecheck test build`; local không cần secret R2 vì test mock fetch; nghiệm thu tay (cần chủ site): tạo một bài Published + Cover trên Notion, đợi ≤30 phút, thấy bài và ảnh trên trang `/` mà **không có deploy nào**, và `/llms.txt` có bài mới.

## 7. Rủi ro và cách xử lý

| Rủi ro | Xử lý |
|---|---|
| CDN/R2 cache trả bài cũ | `posts.json` upload với `Cache-Control: no-cache` (Cloudflare revalidate); Vercel Runtime Cache dùng `use cache: remote` + `cacheLife({ stale: 60, revalidate: 60, expire: 3600 })` + `revalidateTag('posts', { expire: 0 })`; ISR của `/` và `/llms.txt` làm mới bằng `revalidatePath`; ảnh có `max-age=300` |
| Thiếu/sai R2 secrets trong Actions | Dùng GitHub Secrets hiện có; workflow log rõ lỗi, không tạo PR im lặng |
| Notion rate limit / Cover tải lỗi | Sync vẫn phát hành text; ảnh thử lại ở cron sau; log cảnh báo |
| `/` mất prerender tĩnh | Chấp nhận; phần tĩnh còn lại vẫn qua shell, `/llms.txt` vẫn phục vụ agent |
| Không còn lịch sử nội dung trong git | Notion là nguồn chân lý theo yêu cầu; không lưu bản sao trong repo |
| CDN chặn egress CI (403) / object chưa có (404) / lỗi mạng lúc prerender | Mọi lỗi fetch → `console.warn` + `[]`, build vẫn xanh (đã sửa 18/12: CI từng fail với 403); sau sync publish + revalidate bài xuất hiện |
| Thay đổi shape `posts.json` làm web hỏng | Validate tối thiểu trong `lib/posts.ts`; test fixture shape |
| Notion thiếu property hoặc không đọc được blocks | Bỏ bài lỗi + log; test mock phân trang blocks; nghiệm thu với một bài thật có nội dung |

## 8. Việc để builder tự quyết

- Ngưỡng kích thước ảnh bìa tối đa khi mirror (đề xuất 10 MB).
- Tên file ảnh bìa cụ thể (`cover.jpg`/`cover.png` theo content-type) và cách lấy extension từ response.
- Có giữ `getPostBySlug()` async dù chưa ai dùng hay xoá (quy tắc: `rg` trước, xoá nếu không còn import).
- Chi tiết class Tailwind/alt text của ảnh bìa và vị trí fixture test.
- Giữ hay xoá `writePosts()` trong `packages/blog` sau khi không còn sync về repo.

Sau khi chủ site phê duyệt thiết kế này, bước tiếp theo là plan triển khai (`writing-plans`), rồi mới viết code theo plan.

## 10. Tài liệu caching đã đọc khi chốt (2026-12-18)

- Next 16.5.1 (docs cài đặt trong `apps/web/node_modules/next/dist/docs/`): `app/getting-started/caching.md` (mục “Where cached content is stored”), `app/api-reference/directives/use-cache-remote.md` (mục “Persistence across deploys”), `app/api-reference/functions/cacheLife.md` (bảng preset + “Prerendering behavior”), `app/api-reference/functions/revalidateTag.md` (chữ ký 2 tham số, `expire: 0`), `app/api-reference/config/next-config-js/cacheHandlers.md` (distributed tags).
- Vercel: [Runtime Cache](https://vercel.com/docs/runtime-cache) — bảng “Next.js 16 and above”, `use cache: remote`, điều kiện sống qua deploy (Next 16.5 + Turbopack + env đọc theo tên), Runtime Cache và ISR là hai lớp riêng, giới hạn purge; [Data Cache](https://vercel.com/docs/runtime-cache/data-cache) — revalidation lan tới mọi region trong ~300 ms, đang gộp vào Runtime Cache; [CDN Cache](https://vercel.com/docs/caching/cdn-cache).
- Kết luận áp dụng: dùng `'use cache: remote'` + `cacheTag` + `cacheLife` tùy biến, `revalidateTag('posts', { expire: 0 })` kèm `revalidatePath`, không custom cache handler, không dùng `fetch`/`next.revalidate` kiểu cũ.

## 11. Mẫu bài “Hello World” hoàn chỉnh (fixture + nghiệm thu)

Mẫu này mô tả một bài đầy đủ: property trên Notion + thân page có chữ và ảnh. Plan sẽ dùng nó làm fixture test và mẫu nghiệm thu tay. **Chưa ghi vào Notion** — chỉ là nội dung mẫu để duyệt.

### 11.1 Property của hàng trong database `Blogs`

| Property | Giá trị mẫu |
|---|---|
| `Title` | `Xin chào thế giới` |
| `Slug` | `hello-world` |
| `Status` | `Published` |
| `Tags` | `blog`, `gioi-thieu`, `nextjs` |
| `PublishedAt` | `2026-12-18` |
| `Excerpt` | `Bài mở đầu của blog: cách mình viết trên Notion và phát hành lên web mà không cần deploy lại.` |
| `Cover` | `https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80` (sẽ được mirror sang `blog/hello-world/cover.jpg`) |

### 11.2 Thân page (Notion blocks)

1. `heading_2`: **Chào mừng bạn đến với blog**
2. `paragraph`: `Đây là bài đầu tiên. Mình viết trực tiếp trên Notion; hệ thống sẽ đồng bộ nội dung và ảnh xuống website trong vài phút.`
3. `quote`: `Không sửa code, không tạo PR, không deploy lại — đó là tiêu chí của luồng blog mới.`
4. `image`: src ảnh Unsplash ở trên, caption `Minh hoạ: bàn làm việc với code — ảnh trong thân bài cũng được đưa lên CDN.`
5. `heading_2`: **Bài đi qua những bước nào?**
6. `bulleted_list_item`: "Notion → fetchPublishedPosts() (kể cả blocks)."
7. `bulleted_list_item`: "Orchestrator mirror ảnh lên R2, ghi blog/posts.json."
8. `bulleted_list_item`: "Web fetch CDN, cache bằng use cache: remote; revalidateTag làm mới sau mỗi sync."
9. `paragraph`: `Bạn đọc đến đây là luồng đã chạy xong. Hẹn gặp ở bài sau.`

### 11.3 Kết quả `blog/posts.json` sau sync (rút gọn)

```json
{
  "slug": "hello-world",
  "title": "Xin chào thế giới",
  "status": "Published",
  "tags": ["blog", "gioi-thieu", "nextjs"],
  "publishedAt": "2026-12-18T00:00:00.000Z",
  "excerpt": "Bài mở đầu của blog: cách mình viết trên Notion và phát hành lên web mà không cần deploy lại.",
  "coverR2Url": "https://cdn.phamhongthai.cv/blog/hello-world/cover.jpg",
  "blocks": [
    { "type": "heading_2", "text": "Chào mừng bạn đến với blog" },
    { "type": "paragraph", "text": "Đây là bài đầu tiên..." },
    { "type": "quote", "text": "Không sửa code, không tạo PR..." },
    { "type": "image", "src": "https://cdn.phamhongthai.cv/blog/hello-world/hello-world-1.jpg", "alt": "Minh hoạ: bàn làm việc với code" },
    { "type": "heading_2", "text": "Bài đi qua những bước nào?" },
    { "type": "bulleted_list_item", "text": "Notion → fetchPublishedPosts() (kể cả blocks)." },
    { "type": "paragraph", "text": "Hẹn gặp ở bài sau." }
  ]
}
```

Ghi chú: `src` của ảnh trong `blocks` và `coverR2Url` đều đã là URL CDN; `postBlockText()` vẫn đọc được `text` của mọi block, `postBlockImage()` chỉ xử lý block `image`. Mẫu này là cơ sở để test serializer, mirror ảnh và render bài.
