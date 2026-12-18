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
apps/web/src/lib/posts.ts  (async, 'use cache' + cacheTag('posts'))
        ├── app/page.tsx → AppShell → SampleBlogSection → PostList
        ├── app/llms.txt/route.ts → buildLlmsTxt
        └── POST /api/revalidate → revalidateTag('posts') sau khi sync upload
```

### 6.2 Nội dung và ảnh trên R2

- File phát hành duy nhất: `blog/posts.json`, chứa mảng `Post[]` có cùng shape với `packages/blog/src/types.ts` (`slug`, `title`, `status`, `tags`, `publishedAt`, `excerpt`, `coverR2Url`, `blocks`). Ghi một file duy nhất giúp phát hành nguyên tử; không cần nhiều file + index.
- **Quyết định chỗ đặt glue (call của mình):** orchestrator là file mới `scripts/sync-blog-r2.ts` ở gốc monorepo — nơi duy nhất ghép `fetchPublishedPosts()`/`serializePosts()` từ `@thaipham-coder/blog` với helper upload của `scripts/upload-r2.ts`. `packages/blog` vẫn thuần (không import S3/credentials); việc rewrite `coverR2Url` nằm ở orchestrator, không đưa vào `notion.ts` (kẻo kéo secret vào test của package). Workflow chạy `node scripts/sync-blog-r2.ts` với env Notion + R2.
- `packages/blog`: giữ `fetchPublishedPosts()` và `sanitizeSlug()`; thêm hàm `serializePosts()` trả chuỗi JSON (dùng chung cho file và test). Giữ `writePosts()` nếu vẫn có chỗ dùng; nếu không còn, xoá kèm test theo nguyên tắc không dead code.
- `scripts/upload-r2.ts`: mở rộng `buildR2Key()` để nhận các key cố định nằm trong `blog/` (`blog/posts.json`, `blog/<slug>/cover.<ext>`), vẫn chặn path traversal (`sanitizeSlug`, `basename`). Helper upload nhận thêm `Cache-Control` theo từng object. Cập nhật `upload-r2.test.ts`.
- **Cache-Control trên R2 (call của mình):** `posts.json` upload với `Cache-Control: no-cache` để Cloudflare revalidate mỗi lần đọc (kiểm tra thực tế object hiện tại trả `cf-cache-status: DYNAMIC`); ảnh bìa upload với `Cache-Control: public, max-age=300` để vẫn có giới hạn cũ khi bị ghi đè. Không cần purge Cloudflare; `revalidateTag('posts')` chỉ lo cache của Next.
- Ảnh bìa: đọc từ property `Cover` của Notion (`notion.ts:readCover` hỗ trợ `url` lẫn `files`). Mọi URL `https://` **không** phải của `cdn.phamhongthai.cv` (file Notion lẫn external như Unsplash) đều được tải và mirror vào `blog/<slug>/cover.<ext>`, rồi `coverR2Url = https://cdn.phamhongthai.cv/blog/<slug>/cover.<ext>`; URL đã thuộc CDN này thì giữ nguyên. Từ chối URL không phải https hoặc ảnh quá lớn (ngưỡng cụ thể để builder chọn, đề xuất 10 MB). Nếu tải/upload lỗi → log cảnh báo, để `coverR2Url = null` nhưng **vẫn phát hành bài**; cron sau thử lại (upload idempotent).
- Workflow `sync-blog.yml`: bỏ bước `peter-evans/create-pull-request` và `add-paths`; thay bằng bước chạy orchestrator upload R2 (dùng secrets sẵn có). Sau upload, gọi `POST ${SITE_URL}/api/revalidate` với header `x-revalidate-secret: ${{ secrets.REVALIDATE_SECRET }}`. `SITE_URL` mặc định `https://www.phamhongthai.cv`, có thể override bằng GitHub Variable `vars.SITE_URL` (call của mình — không bắt buộc tạo biến mới); nếu thiếu secret thì log cảnh báo và vẫn hoàn tất sync (cache ngắn là fallback).
- `content/blog/*.json` bị xoá khỏi repo; fixture test nếu cần thì chuyển vào thư mục fixture của test. Không tạo file nội dung mới trong repo từ workflow.

### 6.3 Web đọc dữ liệu

- `apps/web/src/lib/posts.ts`: `getAllPosts()` trở thành `async`, có `'use cache'`, `cacheTag('posts')` và `cacheLife('minutes')`; fetch `process.env.BLOG_CONTENT_URL ?? 'https://cdn.phamhongthai.cv/blog/posts.json'`. Shape tối thiểu (call của mình): response phải OK, JSON phải là mảng, mỗi entry có `slug` và `title` là string không rỗng; nếu vi phạm mức payload thì throw lỗi rõ ràng (fail loudly), nếu chỉ một entry hỏng thì `console.warn` và bỏ entry đó. Sau đó lọc `status === 'Published'`, sort `publishedAt` mới nhất trước. `getPostBySlug()` trở thành async wrapper (hiện chưa có chỗ dùng; builder có thể xoá nếu `rg` xác nhận không ai import).
- `app/page.tsx` và `app/llms.txt/route.ts`: `await getAllPosts()`. `/` và `/llms.txt` từ `○ Static` chuyển sang ISR/dynamic theo cache scope — đây là hệ quả tất yếu và được chấp nhận. Phần còn lại của shell/agent giữ nguyên.
- `app/api/revalidate/route.ts`: giữ kiểm tra `REVALIDATE_SECRET` bằng `timingSafeEqual`; thay `revalidatePath("/blog")` bằng `revalidateTag('posts')`, kèm `revalidatePath('/')` và `revalidatePath('/llms.txt')` nếu cần để làm mới cache của route; cập nhật comment. Trả `{ revalidated: true }` như cũ, `401` khi sai secret.

### 6.4 Giao diện Blog

- `components/presentational/post-list.tsx`: khi `post.coverR2Url` có giá trị, render ảnh bìa bằng `<img>` thường (đã có tiền lệ dùng `<img>` trong `sample/page/education.tsx`), `loading="lazy"`, `alt` tiếng Việt có tên bài, CSS `aspect-video object-cover rounded-xl`; khi `null` thì không render khung ảnh (không placeholder/gãy ảnh). Phần chữ (tiêu đề, ngày, excerpt, tags, blocks mở rộng) giữ nguyên.
- Không dùng `next/image` ở đợt này (repo hiện không import nó); `remotePatterns` trong `next.config.ts` giữ nguyên để dùng sau.

### 6.5 Test, dọn dẹp và tài liệu

- `tests/posts.test.ts`: đổi từ mock `node:fs` sang mock `global.fetch`, kiểm tra URL mặc định/có env, lọc Published, sort, và ném lỗi khi CDN trả lỗi.
- `tests/llms-txt.test.ts`: chuyển sang async do `getAllPosts()` async.
- Test mới: `api/revalidate` gọi `revalidateTag('posts')` và từ chối sai secret; `PostList` có ảnh khi `coverR2Url` và không có `<img>` khi null; serialize `posts.json` ở `packages/blog`; key R2 + `Cache-Control` ở `scripts/upload-r2.test.ts`; orchestrator mirror ảnh external/Notion thành URL CDN và gán `coverR2Url` (mock fetch + upload).
- Xoá `content/blog/hello-world.json` và mọi import/dead code còn lại; cập nhật `portfolio/README.md`, `HANDOFF.md`, spec `2026-12-15-sections-consolidation-design.md` (phần mô tả “đồng bộ về JSON trong repo”) cho đúng luồng R2.
- Kiểm chứng: full gate `pnpm turbo run lint typecheck test build`; local không cần secret R2 vì test mock fetch; nghiệm thu tay (cần chủ site): tạo một bài Published + Cover trên Notion, đợi ≤30 phút, thấy bài và ảnh trên trang `/` mà **không có deploy nào**, và `/llms.txt` có bài mới.

## 7. Rủi ro và cách xử lý

| Rủi ro | Xử lý |
|---|---|
| CDN/R2 cache trả bài cũ | `posts.json` upload với `Cache-Control: no-cache` (Cloudflare revalidate); Next dùng `cacheLife('minutes')` + `revalidateTag('posts')` ngay sau upload; ảnh có `max-age=300` |
| Thiếu/sai R2 secrets trong Actions | Dùng GitHub Secrets hiện có; workflow log rõ lỗi, không tạo PR im lặng |
| Notion rate limit / Cover tải lỗi | Sync vẫn phát hành text; ảnh thử lại ở cron sau; log cảnh báo |
| `/` mất prerender tĩnh | Chấp nhận; phần tĩnh còn lại vẫn qua shell, `/llms.txt` vẫn phục vụ agent |
| Không còn lịch sử nội dung trong git | Notion là nguồn chân lý theo yêu cầu; không lưu bản sao trong repo |
| Thay đổi shape `posts.json` làm web hỏng | Validate tối thiểu trong `lib/posts.ts`; test fixture shape |

## 8. Việc để builder tự quyết

- Con số cụ thể của `cacheLife` trong nhóm “minutes” (vd. `stale: 60`, `revalidate: 60`, `expire: 300`) và có cần giữ `next: { revalidate }` trên `fetch` hay không.
- Ngưỡng kích thước ảnh bìa tối đa khi mirror (đề xuất 10 MB).
- Tên file ảnh bìa cụ thể (`cover.jpg`/`cover.png` theo content-type) và cách lấy extension từ response.
- Có giữ `getPostBySlug()` async dù chưa ai dùng hay xoá (quy tắc: `rg` trước, xoá nếu không còn import).
- Chi tiết class Tailwind/alt text của ảnh bìa và vị trí fixture test.
- Giữ hay xoá `writePosts()` trong `packages/blog` sau khi không còn sync về repo.

Sau khi chủ site phê duyệt thiết kế này, bước tiếp theo là plan triển khai (`writing-plans`), rồi mới viết code theo plan.
