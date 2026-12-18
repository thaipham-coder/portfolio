/**
 * Ảnh của site nằm trên Blob store public của Vercel, mỗi bộ ảnh là bất biến
 * dưới một prefix version. Khi đổi ảnh: upload bộ mới dưới `images/v2/...`
 * rồi bump `BLOB_ASSETS_VERSION` và deploy lại.
 */
export const BLOB_STORE_BASE = 'https://688o8ykoeywjb4eh.public.blob.vercel-storage.com';
export const BLOB_ASSETS_VERSION = 'v1';
export const BLOB_ASSETS_BASE = `${BLOB_STORE_BASE}/images/${BLOB_ASSETS_VERSION}`;

export function asset(path: string): string {
  return `${BLOB_ASSETS_BASE}/${path}`;
}
