# Ảnh của site qua Vercel Blob

- **Ngày:** 2026-12-18
- **Trạng thái:** chờ duyệt
- **Phạm vi:** `apps/web` + tài liệu vận hành; không đổi luồng blog (R2) và không đổi agent/tools.

## 1. Mục đích và lý do

Ảnh của site (avatar, mã QR Zalo, logo công ty, chứng chỉ PDF + ảnh preview) hiện nằm trong
`apps/web/public/images` (~6,8 MB) và được tham chiếu bằng chuỗi cứng trong code. Việc này:

- làm repo/deployment nặng,
- khiến đổi ảnh phải sửa code,
- và mỗi lần xem ảnh đều phải revalidate với CDN (`Cache-Control: public, max-age=0,
  must-revalidate`, đã kiểm tra trên live site).

Chuyển các file này sang **Vercel Blob public** để: repo gọn, ảnh được CDN + trình duyệt cache
dài, và băng thông tính theo **Blob Data Transfer** (theo docs Vercel: rẻ hơn Fast Data Transfer
~3 lần). Đổi ảnh vẫn chấp nhận **deploy lại** (người dùng đã chốt) nên không cần cơ chế cập nhật
nóng lúc chạy.

## 2. Mục tiêu / ngoài phạm vi

**Mục tiêu**
- 36 file trong `public/images` được phục vụ từ một Blob store public; xoá khỏi repo.
- Runtime không gọi Function, không fetch manifest, không dùng `next/image` (tránh phí Image
  Optimization).
- Tài nguyên Vercel ở mức tối thiểu: cache dài, blob bất biến (immutable), chỉ tốn operation khi
  upload và khi CDN cache MISS lần đầu.

**Ngoài phạm vi**
- Cập nhật ảnh không cần deploy (hướng B đã bị loại).
- Nén/đổi định dạng ảnh (có thể làm đợt sau; avatar PNG 141 KB là ứng viên lớn nhất).
- Ảnh blog (đã ở R2) và mọi thay đổi với agent/tools/`profile.ts`.

## 3. Hướng đã cân nhắc

| Hướng | Mô tả | Đánh đổi |
|---|---|---|
| **A (chọn)** | Blob public + URL cố định (có version) trong code; upload bằng CLI; đổi ảnh = upload path mới + bump version + deploy | Đơn giản nhất, runtime bằng 0; đổi ảnh cần deploy (đã chấp nhận) |
| B | Manifest JSON trên Blob, fetch lúc chạy + `revalidateTag` như blog | Không cần deploy khi đổi ảnh, nhưng thêm function invocation + remote cache cho mỗi lần render |
| C | Giữ `public/`, chỉ nén ảnh | Không thêm service nào, nhưng vẫn `max-age=0` và Fast Data Transfer đắt hơn |

Chọn **A** vì đáp ứng đúng yêu cầu "tối thiểu tài nguyên" với ràng buộc đã chấp nhận deploy lại.

## 4. Thiết kế

### 4.1 Blob store
- Loại: **public**, tên đề xuất `portfolio-assets`, region **hkg1** (cùng region function;
  fallback region gần nhất nếu hkg1 không khả dụng).
- Tạo bằng `vercel blob create-store portfolio-assets --access public --region hkg1 --yes`
  (CLI trên máy đã đăng nhập `thaipham-coder`). Người dùng không cần cung cấp token; nếu muốn,
  người dùng có thể tạo store trong dashboard thay vì để agent chạy CLI.
- Store sau khi tạo có URL dạng `https://<store-id>.public.blob.vercel-storage.com`.

### 4.2 Quy ước pathname (bất biến)
- Mirror cấu trúc hiện tại dưới prefix version: `images/v1/<đường dẫn tương đối>`,
  ví dụ `images/v1/avatar.png`, `images/v1/certificates/previews/KP4AZP64BPC2.jpg`.
- Upload bằng `vercel blob put <file> --pathname images/v1/... --access public
  --cache-control-max-age 31536000 --no-multipart` (file nhỏ).
- Khi cần đổi ảnh: upload toàn bộ bộ ảnh sang `images/v2/...` (vòng lặp, 36 advanced op) và bump
  hằng số version trong code → deploy. Không bao giờ overwrite pathname cũ, tránh cache trình
  duyệt giữ bản cũ tới 1 tháng.
- Không upload qua Function: CLI upload từ máy local không tính Fast Data Transfer.

### 4.3 Code
- Module mới `apps/web/src/data/assets.ts`:
  ```ts
  /** Blob public store của site (ảnh bất biến, có version). */
  export const BLOB_ASSETS_BASE =
    'https://<store-id>.public.blob.vercel-storage.com/images/v1';

  export function asset(path: string): string {
    return `${BLOB_ASSETS_BASE}/${path}`;
  }
  ```
- `apps/web/src/data/site.ts`: `avatar: asset('avatar.png')`,
  `zaloQr.src: asset('zalo-qr.jpg')`, `pdf: asset('certificates/....pdf')`,
  `preview: asset('certificates/previews/....jpg')`.
- `apps/web/src/components/sample/page/experience.tsx`: logo → `asset('logos/d2dhome.png')`,
  `asset('logos/beyours.png')`.
- Xoá `apps/web/public/images/**` (36 file).
- `apps/web/next.config.ts`: không đổi (không dùng `next/image`).
- `apps/web/tests/site-data.test.ts`: thay assertion `avatar.startsWith('/images/')` bằng kiểm tra
  URL Blob (https + hostname blob + không rỗng); thêm assertion mọi `pdf`/`preview` là URL tuyệt
  đối.

### 4.4 Tài liệu vận hành
- Cập nhật `HANDOFF.md` + `portfolio/README.md`: tên store, URL, quy trình đổi ảnh (upload v2 +
  bump version + deploy), và lệnh upload mẫu.

## 5. Tài nguyên Vercel dự kiến

- **Storage:** 6,8 MB ≈ 0,007 GB-month.
- **Advanced operations:** 36 lần upload (một lần); mỗi lần đổi ảnh thêm 36.
- **Simple operations:** chỉ khi CDN cache MISS; cache HIT không tính.
- **Data transfer:** Blob Data Transfer (rẻ hơn Fast Data Transfer ~3 lần) thay cho băng thông
  tĩnh hiện tại; cache trình duyệt dài nên lượt xem lại gần như không tốn.

## 6. Rủi ro

| Rủi ro | Xử lý |
|---|---|
| Overwrite blob bị cache trình duyệt giữ bản cũ | Không overwrite; dùng version prefix mới |
| Store region không đổi được sau khi tạo | Chọn hkg1 ngay từ đầu |
| URL blob có thể bị search engine index | Chấp nhận (nội dung vốn công khai); có thể đặt `robots.txt` trong store nếu cần |
| Quên bump version khi đổi ảnh | Tài liệu hoá quy trình; test chỉ kiểm tra URL hợp lệ |

## 7. Việc cần người dùng

- Duyệt design doc này.
- Không cần cung cấp token hay tạo store: CLI đã đăng nhập sẵn trên máy; agent sẽ tạo store
  public và upload trong lúc triển khai (nếu người dùng muốn tự tạo trong dashboard thì nói).
- Deploy khi ảnh đổi là do người dùng chủ động (như đã thống nhất).
