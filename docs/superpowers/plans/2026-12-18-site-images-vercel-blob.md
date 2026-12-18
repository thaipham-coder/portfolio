# Site Images on Vercel Blob Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the 36 site image/PDF files from `apps/web/public/images` into a public Vercel Blob store and reference them by immutable versioned URLs, so the repo is slimmer and assets are served with long CDN/browser caching at the cheaper Blob Data Transfer rate.

**Architecture:** A public Blob store (`portfolio-assets`, region `hkg1`) holds every file under `images/v1/<same relative path>`, uploaded from the local machine with the already-authenticated Vercel CLI. `src/data/assets.ts` exposes `BLOB_ASSETS_BASE` and `asset(path)`; `site.ts` and `experience.tsx` build their URLs from it. Nothing is fetched at runtime, no Function is involved, and `next/image` is not used.

**Tech Stack:** Next.js 16 (App Router) in a pnpm monorepo, Vercel CLI for Blob operations, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-18-site-images-vercel-blob-design.md`

## Global Constraints

- Do not change the agent's model, tools, system prompt, or `apps/web/src/data/profile.ts` content.
- Keep UI strings Vietnamese (except "Coming soon").
- Images are immutable: never overwrite an existing Blob pathname; a changed image gets a new version prefix and the code constant is bumped.
- Do not use `next/image` for these assets (avoids Vercel Image Optimization charges).
- No Vercel Function may be involved in upload or delivery of these assets.
- Run commands from the git root `C:\Users\admin\portfolio`; the pnpm workspace root is `C:\Users\admin\portfolio\portfolio`.
- Do not push, deploy, or open a PR until the owner asks.
- Local `main` is behind `origin/main` by 1 commit: run `git pull --ff-only origin main` before starting.

## Review Focus

- A leftover `/images/*` reference (src, CSS, metadata, docs) after the public files are deleted → broken asset at runtime; Task 3 greps and the full gate catches imports.
- `site-data.test.ts` reads the filesystem through `existsSync(public/...)` → fails once files move; Task 2 rewrites it.
- Certificate PDF links become absolute Blob URLs: `href` must stay exactly `cert.pdf` and open inline; `sample-education.test.tsx` pins the href equality.
- Re-uploading an image under the same pathname serves stale bytes (CDN up to 60 s, browser up to 1 month) → version prefix scheme; documented in Task 4.
- The QR `<img>` depends on `SITE.zaloQr.width/height` staying numbers while `src` becomes a URL → Task 2 keeps the object shape.

---

### Task 1: Create the public Blob store and upload the assets

**Files:** none in the repo (operational).

**Interfaces:**
- Produces: `BLOB_STORE_BASE` (e.g. `https://<store-id>.public.blob.vercel-storage.com`) used by Task 2 as part of `BLOB_ASSETS_BASE`.

- [ ] **Step 1: Pull latest main**

Run: `git pull --ff-only origin main`
Expected: fast-forward to `e021b84` (or later), clean tree.

- [ ] **Step 2: Create the store**

Run from `C:\Users\admin\portfolio`:
`npx --yes vercel@latest blob create-store portfolio-assets --access public --region hkg1 --yes`
Expected: store created and connected to `hongthai/portfolio` (all environments). If `hkg1` is rejected, use `sin1`.

- [ ] **Step 3: Upload all 36 files preserving paths**

Run from `C:\Users\admin\portfolio`:
```powershell
$src = "portfolio/apps/web/public/images"
$root = (Resolve-Path $src).Path
Get-ChildItem -Recurse -File $src | ForEach-Object {
  $rel = $_.FullName.Substring($root.Length + 1) -replace '\\', '/'
  npx --yes vercel@latest blob put $_.FullName --pathname "images/v1/$rel" --access public --cache-control-max-age 31536000 --no-multipart
}
```
Expected: each file prints its URL `https://<store-id>.public.blob.vercel-storage.com/images/v1/<rel>`. Record the part before `/images/v1/` as `BLOB_STORE_BASE`. Re-running the loop fails on every existing file because overwrite is disabled by default, which is the intended immutability guard.

- [ ] **Step 4: Verify the store contents and headers**

Run: `npx --yes vercel@latest blob list` → expected 36 blobs under `images/v1/`.
Run: `curl.exe -s -I "<BLOB_STORE_BASE>/images/v1/avatar.png"` → expected `200`, `Cache-Control: public, max-age=31536000`, `Content-Type: image/png`.
Run: `curl.exe -s -I "<BLOB_STORE_BASE>/images/v1/certificates/previews/KP4AZP64BPC2.jpg"` → expected `200`, `image/jpeg`.
Run: `curl.exe -s -I "<BLOB_STORE_BASE>/images/v1/certificates/KP4AZP64BPC2.pdf"` → expected `200`, `application/pdf`.

No commit (nothing in the repo changed).

---

### Task 2: `assets.ts`, Blob URLs in `site.ts`, and the data test

**Files:**
- Create: `portfolio/apps/web/src/data/assets.ts`
- Modify: `portfolio/apps/web/src/data/site.ts`
- Test: `portfolio/apps/web/tests/site-data.test.ts`

**Interfaces:**
- Consumes: `BLOB_STORE_BASE` from Task 1.
- Produces: `BLOB_ASSETS_BASE: string` and `asset(path: string): string` from `@/data/assets`; `SITE.avatar: string`, `SITE.zaloQr: { src: string; width: number; height: number }`, and `CERTIFICATIONS[n].pdf/preview: string` remain strings and are now absolute URLs.

- [ ] **Step 1: Write the failing test**

In `portfolio/apps/web/tests/site-data.test.ts`: remove the `existsSync`/`join` imports, add `CERTIFICATIONS` to the site import and `BLOB_ASSETS_BASE` from `@/data/assets`, then replace the avatar test body with:
```ts
it('avatar, QR và chứng chỉ trỏ Blob store bất biến', () => {
  expect(BLOB_ASSETS_BASE).toMatch(
    /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/images\/v1$/,
  );
  expect(SITE.avatar).toBe(`${BLOB_ASSETS_BASE}/avatar.png`);
  expect(SITE.zaloQr.src).toBe(`${BLOB_ASSETS_BASE}/zalo-qr.jpg`);
  expect(typeof SITE.zaloQr.width).toBe('number');
  for (const cert of CERTIFICATIONS) {
    expect(cert.pdf.startsWith(`${BLOB_ASSETS_BASE}/certificates/`)).toBe(true);
    expect(cert.preview.startsWith(`${BLOB_ASSETS_BASE}/certificates/previews/`)).toBe(true);
  }
  expect(SITE.socials.map((s) => s.icon)).toEqual(['github', 'x', 'linkedin', 'facebook']);
  expect(SITE.roles.length).toBeGreaterThan(1);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm --filter web test -- tests/site-data.test.ts`
Expected: FAIL — cannot resolve `@/data/assets`.

- [ ] **Step 3: Create `portfolio/apps/web/src/data/assets.ts`**

```ts
/**
 * Ảnh của site nằm trên Blob store public của Vercel, mỗi bộ ảnh là bất biến
 * dưới một prefix version. Khi đổi ảnh: upload bộ mới dưới `images/v2/...`
 * rồi bump `BLOB_ASSETS_VERSION` và deploy lại.
 */
export const BLOB_STORE_BASE = 'https://<store-id>.public.blob.vercel-storage.com';
export const BLOB_ASSETS_VERSION = 'v1';
export const BLOB_ASSETS_BASE = `${BLOB_STORE_BASE}/images/${BLOB_ASSETS_VERSION}`;

export function asset(path: string): string {
  return `${BLOB_ASSETS_BASE}/${path}`;
}
```
Replace `<store-id>` with the value recorded in Task 1.

- [ ] **Step 4: Point `site.ts` at `asset()`**

Add `import { asset } from './assets';` and replace every literal under `src/data/site.ts`:
- `avatar: '/images/avatar.png'` → `avatar: asset('avatar.png')`
- `zaloQr: { src: '/images/zalo-qr.jpg', width: 840, height: 1280 }` → `zaloQr: { src: asset('zalo-qr.jpg'), width: 840, height: 1280 }`
- every `pdf: '/images/certificates/<id>.pdf'` → `pdf: asset('certificates/<id>.pdf')`
- every `preview: '/images/certificates/previews/<id>.jpg'` → `preview: asset('certificates/previews/<id>.jpg')`

- [ ] **Step 5: Run the tests to verify they pass**

Run: `pnpm --filter web test -- tests/site-data.test.ts tests/sample-education.test.tsx tests/sample-contact.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add portfolio/apps/web/src/data/assets.ts portfolio/apps/web/src/data/site.ts portfolio/apps/web/tests/site-data.test.ts
git commit -m "feat(web): serve site images from Vercel Blob"
```

---

### Task 3: Company logos, delete the local images, full gate

**Files:**
- Modify: `portfolio/apps/web/src/components/sample/page/experience.tsx`
- Delete: `portfolio/apps/web/public/images/**` (36 files)

**Interfaces:**
- Consumes: `asset(path)` from `@/data/assets` (Task 2).
- Produces: no `/images/*` references remain in the repo.

- [ ] **Step 1: Update the logo map**

In `experience.tsx`, import `{ asset } from '@/data/assets'` and change the `LOGO` map to `D2DHOME: asset('logos/d2dhome.png')`, `BFI: asset('logos/beyours.png')`. Keep the map's type annotation unchanged.

- [ ] **Step 2: Check no reference is left**

Run: `rg -n --hidden -g "!node_modules" -g "!.git" -g "!.turbo" "/images/" portfolio/apps/web`
Expected: no matches in `src`, `tests`, `e2e`. Matches in `docs`/`HANDOFF` are fine and get updated in Task 4.

- [ ] **Step 3: Delete the local files**

Run: `git rm -r portfolio/apps/web/public/images`
Expected: 36 files staged as deleted.

- [ ] **Step 4: Run the full gate**

Run: `pnpm turbo run lint typecheck test build --force` from `C:\Users\admin\portfolio\portfolio`.
Expected: 13/13 tasks successful, 0 cached; web tests all pass; build succeeds.

- [ ] **Step 5: Commit**

```bash
git add portfolio/apps/web/src/components/sample/page/experience.tsx portfolio/apps/web/public/images
git commit -m "feat(web): use Blob URLs for company logos and drop local images"
```

---

### Task 4: Document the Blob store operations

**Files:**
- Modify: `HANDOFF.md`
- Modify: `portfolio/README.md`

**Interfaces:**
- Consumes: store name, `BLOB_STORE_BASE`, version scheme from Tasks 1–2.

- [ ] **Step 1: Update the storage notes**

In `HANDOFF.md` (storage row) and `portfolio/README.md` (images section): state that site images live in the public Vercel Blob store `portfolio-assets` under `images/v<version>/...`, that `apps/web/src/data/assets.ts` holds the base URL, and the change procedure: upload the whole set under the next version (same PowerShell loop with `images/v2`), bump `BLOB_ASSETS_VERSION`, deploy. Mention that pathnames are never overwritten and `next/image` is intentionally not used.

- [ ] **Step 2: Commit**

```bash
git add HANDOFF.md portfolio/README.md
git commit -m "docs: describe the Vercel Blob site image workflow"
```
