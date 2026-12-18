# Real Content on the Sample Surfaces — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay nội dung mẫu bằng nội dung thật của chủ site, chuyển toàn bộ giao diện sang tiếng Việt, bỏ cờ tạm để bề mặt này thành giao diện chính thức, rồi dọn bề mặt cũ không còn dùng.

**Architecture:** Bề mặt `apps/web/src/components/sample/**` chuyển từ `data/sample/*` sang dữ liệu thật (`data/profile.ts`, posts, và `data/site.ts` cho dữ liệu chỉ trình bày). Sau khi nội dung thật xong: xoá module nội dung mẫu + cờ, rồi xoá các component/test cũ không còn import. Agent (model/tools/dữ liệu `profile.ts`) không đổi.

**Tech Stack:** Next.js 16, React 19, Tailwind 4, shadcn (`@thaipham-coder/ui`, Base UI), motion, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-17-real-content-design.md`

## Global Constraints

- Không thêm dependency; UI primitive chỉ từ `@thaipham-coder/ui`.
- Không thêm field trình bày vào `data/profile.ts` (type `Profile`/`Experience`/`Project` được tools đọc) — dữ liệu trình bày nằm ở `data/site.ts`.
- Không render email/phone (`mailto:`/`tel:`) ở bất kỳ đâu.
- Agent không đổi: model, tools, system prompt, dữ liệu.
- Mọi chuỗi UI/aria còn hiển thị của bề mặt giữ lại sang tiếng Việt; riêng "Coming soon" giữ nguyên.
- Nhãn chế độ: **Trợ lý** / **Trang**.
- Mỗi task commit riêng; lệnh chạy từ `C:\Users\admin\portfolio\portfolio`.

## Review Focus

- Tắt bỏ cờ: không còn bề mặt thứ hai, `AppShell` chỉ có một nhánh.
- Nội dung thật không lẫn nội dung mẫu (không còn import `@/data/sample`).
- Blog vẫn đọc được và mở rộng được.
- Đặt lịch từ agent và từ card Liên hệ đều mở Sheet.
- Hover card skill mở được khi chip nằm trong nhóm có BlurFade.
- Không còn `mailto:` trong source lẫn DOM.

---

### Task 1: Dữ liệu trình bày và asset thật

**Files:**
- Create: `apps/web/src/data/site.ts`
- Create: `apps/web/public/images/avatar.png`, `apps/web/public/images/logos/d2dhome.*`, `apps/web/public/images/logos/beyours.*`
- Test: `apps/web/tests/site-data.test.ts`

**Interfaces:**
- Produces:
  - `SITE: { firstName: string; avatar: string; roles: readonly string[]; socials: readonly { label: string; href: string; icon: 'github' | 'x' | 'linkedin' | 'facebook' }[] }`
  - `EXPERIENCE_BADGES: Readonly<Record<string, string>>` (company → nhãn loại)
  - `SITE_SECTIONS: readonly { id: SiteSectionId; label: string; icon: LucideIcon }[]` với `SiteSectionId = 'about' | 'experience' | 'projects' | 'blog' | 'research' | 'education' | 'skills' | 'contact'`
  - `SKILL_GROUPS: readonly { group: string; skills: readonly string[] }[]`
  - `SKILL_INFO: Record<string, { what: string; uses: string; href: string; linkLabel: string }>`

- [ ] **Step 1: Tải asset**

Run (từ `C:\Users\admin\portfolio\portfolio`):

```powershell
New-Item -ItemType Directory -Force -Path apps\web\public\images\logos | Out-Null
Invoke-WebRequest -Uri "https://github.com/thaipham-coder.png" -OutFile apps\web\public\images\avatar.png
Invoke-WebRequest -Uri "https://d2dhome.vn/favicon.ico" -OutFile apps\web\public\images\logos\d2dhome.ico -ErrorAction SilentlyContinue
Invoke-WebRequest -Uri "https://beyours.vn/favicon.ico" -OutFile apps\web\public\images\logos\beyours.ico -ErrorAction SilentlyContinue
Get-ChildItem apps\web\public\images | Select-Object Name, Length
```

Nếu favicon lỗi: thử `https://d2dhome.vn/favicon.png`, `https://beyours.vn/favicon.png`; vẫn lỗi thì xoá file hỏng và để `Avatar` chữ viết tắt fallback (ghi lại trong commit).

- [ ] **Step 2: Viết test thất bại**

Create `apps/web/tests/site-data.test.ts`:

```ts
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE, SITE_SECTIONS, SKILL_GROUPS, SKILL_INFO } from '@/data/site';

describe('dữ liệu trình bày', () => {
  it('có 8 section tiếng Việt đúng thứ tự', () => {
    expect(SITE_SECTIONS.map((s) => s.id)).toEqual([
      'about', 'experience', 'projects', 'blog', 'research', 'education', 'skills', 'contact',
    ]);
    expect(SITE_SECTIONS[0].label).toBe('Giới thiệu');
  });

  it('avatar và socials trỏ nguồn thật, không email', () => {
    expect(SITE.avatar.startsWith('/images/')).toBe(true);
    expect(existsSync(join(process.cwd(), 'public', SITE.avatar))).toBe(true);
    expect(SITE.socials.map((s) => s.icon)).toEqual(['github', 'x', 'linkedin', 'facebook']);
    expect(SITE.roles.length).toBeGreaterThan(1);
  });

  it('mọi skill có nhóm đều có mô tả hover', () => {
    for (const group of SKILL_GROUPS) {
      for (const skill of group.skills) expect(SKILL_INFO[skill]).toBeTruthy();
    }
  });
});
```

- [ ] **Step 3: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/site-data.test.ts`
Expected: FAIL — module `@/data/site` chưa tồn tại.

- [ ] **Step 4: Viết `site.ts`**

- `SITE`: firstName `'Thái'`; avatar `'/images/avatar.png'`; roles nháp `['Phát triển web', 'SEO & hiệu suất', 'AI & LLM', 'Vận hành hạ tầng']`; socials GitHub (`https://github.com/thaipham-coder`), X (`https://x.com/hongthai_dev`), LinkedIn (`https://www.linkedin.com/in/thaipham-coder`), Facebook (`https://web.facebook.com/dev.thaipham`).
- `EXPERIENCE_BADGES`: `{ D2DHOME: 'Toàn thời gian', Singita: 'Từ xa', BFI: 'Toàn thời gian' }`.
- `SITE_SECTIONS`: 8 mục ở Interfaces + icon lucide (User, Briefcase, FolderGit2, NotebookPen, FlaskConical, GraduationCap, Wrench, Mail).
- `SKILL_GROUPS` + `SKILL_INFO`: soạn từ kinh nghiệm thật, mô tả tiếng Việt ngắn ("what" + "uses" + link chính thức). Nhóm: Front-end, Nền tảng & framework, SEO & hiệu suất, Vận hành & hạ tầng, AI & nội dung, Công cụ & triển khai.

- [ ] **Step 5: Chạy test để chắc chắn pass**

Run: `pnpm --filter web test -- tests/site-data.test.ts`
Expected: PASS (3 test).

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/data/site.ts apps/web/tests/site-data.test.ts apps/web/public/images
git commit -m "feat(web): add real display data and brand assets"
```

---

### Task 2: Sidebar và hero dùng nội dung thật

**Files:**
- Modify: `apps/web/src/components/sample/sidebar.tsx`
- Modify: `apps/web/src/components/sample/page/hero.tsx`
- Modify: `apps/web/src/components/sample/page/section.tsx`
- Modify: `apps/web/tests/sample-sidebar.test.tsx`
- Modify: `apps/web/tests/sample-hero.test.tsx`

**Interfaces:**
- Consumes: `SITE`, `SITE_SECTIONS`, `SiteSectionId` (Task 1); `profile` (`@/data/profile`).
- Produces: `SampleSection` dùng `SiteSectionId`; `SampleSidebar` / `SampleHero` không còn prop kiểu `SampleSectionId`.

- [ ] **Step 1: Sửa test sang nội dung thật (đỏ trước)**

- `sample-hero.test.tsx`: hero hiện `Phạm Hồng Thái` ở `img alt`/heading "Chào, mình là Thái 👋"; bấm nút **"Hỏi trợ lý"** gọi `onAskAgent`; không có `mailto:`.
- `sample-sidebar.test.tsx`: identity `Phạm Hồng Thái`; danh sách theo `SITE_SECTIONS`; nhãn chế độ **Trợ lý** / **Trang**.

Run: `pnpm --filter web test -- tests/sample-hero.test.tsx tests/sample-sidebar.test.tsx`
Expected: FAIL (chuỗi cũ "Hi, I'm Aayan", "Aayan Mishra", "Agent").

- [ ] **Step 2: Sửa `hero.tsx`**

- Import `profile` từ `@/data/profile`, `SITE` từ `@/data/site`.
- h1 `TextReveal text={\`Chào, mình là ${SITE.firstName}\`}` + emoji 👋.
- Role line từ `SITE.roles`.
- Avatar `SITE.avatar`.
- Bio `profile.bio` (không markup term).
- CTA `Button` nhãn **Hỏi trợ lý** (icon `Mark`).
- Social icon từ `SITE.socials` (Facebook icon thêm vào `sample/brand-icons.tsx`).

- [ ] **Step 3: Sửa `sidebar.tsx`**

- Identity: `Avatar` `SITE.avatar` + tên `profile.name` + `RotatingRole` dùng `SITE.roles`.
- `SampleSectionList` map `SITE_SECTIONS`.
- Mode switch nhãn **Trợ lý** / **Trang** (icon Mark/LayoutGrid); rail dùng cùng nhãn.
- Agent mode: "Cuộc trò chuyện mới", "Lịch sử trò chuyện", "Chưa có hội thoại."
- Footer social từ `SITE.socials`.

- [ ] **Step 4: Sửa `section.tsx`**

Đổi prop `id: SampleSectionId` → `id: SiteSectionId`.

- [ ] **Step 5: Chạy test**

Run: `pnpm --filter web test -- tests/sample-hero.test.tsx tests/sample-sidebar.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/components/sample/sidebar.tsx apps/web/src/components/sample/page/hero.tsx apps/web/src/components/sample/page/section.tsx apps/web/src/components/sample/brand-icons.tsx apps/web/tests/sample-hero.test.tsx apps/web/tests/sample-sidebar.test.tsx
git commit -m "feat(web): show the real identity in the sample shell"
```

---

### Task 3: Experience thật (bỏ Events)

**Files:**
- Modify: `apps/web/src/components/sample/page/experience.tsx`
- Modify: `apps/web/tests/sample-experience.test.tsx`

**Interfaces:**
- Consumes: `profile.experiences`, `EXPERIENCE_BADGES` (Task 1), `Avatar` fallback.

- [ ] **Step 1: Viết test thất bại**

```tsx
it('hiện 3 công việc thật với nhãn loại và không còn Events', () => {
  render(<SampleExperienceSection />);
  expect(screen.getByText('Công việc')).toBeTruthy();
  for (const e of profile.experiences) expect(screen.getByText(e.company)).toBeTruthy();
  expect(screen.getByText('Toàn thời gian')).toBeTruthy();
  expect(screen.getByText('Từ xa')).toBeTruthy();
  expect(screen.queryByText('Events')).toBeNull();
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-experience.test.tsx` → FAIL.

- [ ] **Step 3: Sửa `experience.tsx`**

- Dùng `profile.experiences`; bỏ import `events`.
- Logo: D2DHOME `Avatar` ảnh `/images/logos/d2dhome.*` (nếu file có), BFI `/images/logos/beyours.*`, Singita fallback "S"; `AvatarFallback` chữ cái đầu công ty.
- `Badge` nhãn từ `EXPERIENCE_BADGES[e.company]`.
- Nhãn nhỏ "Công việc"; xoá khối Events.

- [ ] **Step 4: Chạy test**

Run: `pnpm --filter web test -- tests/sample-experience.test.tsx` → PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/sample/page/experience.tsx apps/web/tests/sample-experience.test.tsx
git commit -m "feat(web): show the real experience without events"
```

---

### Task 4: Projects thật + mở rộng body

**Files:**
- Modify: `apps/web/src/components/sample/page/projects.tsx`
- Modify: `apps/web/tests/sample-projects.test.tsx`

**Interfaces:**
- Consumes: `profile.projects`, `SITE.roles` không cần.
- Produces: card dự án có nút mở rộng body.

- [ ] **Step 1: Viết test thất bại**

```tsx
it('hiện dự án thật, fallback cover và mở rộng body', () => {
  render(<SampleProjectsSection onAskAgent={() => {}} />);
  const first = profile.projects[0];
  expect(screen.getByText(first.title)).toBeTruthy();
  fireEvent.click(screen.getAllByRole('button', { name: /Xem chi tiết/ })[0]);
  expect(screen.getByText(first.body)).toBeTruthy();
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-projects.test.tsx` → FAIL.

- [ ] **Step 3: Sửa `projects.tsx`**

- Dùng `profile.projects` (title/description/tags/body); bỏ period/links khi rỗng.
- Cover: luôn render fallback dot-grid + tên (không có field ảnh).
- Nút icon mở rộng (`ChevronDown`) toggle body; state trong card.
- Giữ carousel/autoplay/pause/reduced-motion; nhãn aria tiếng Việt ("Dự án trước", "Dự án sau").
- Test cũ dùng `projects[3]` đổi sang dữ liệu thật tương ứng (giữ test cửa sổ card).

- [ ] **Step 4: Chạy test**

Run: `pnpm --filter web test -- tests/sample-projects.test.tsx` → PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/sample/page/projects.tsx apps/web/tests/sample-projects.test.tsx
git commit -m "feat(web): show real projects with expandable details"
```

---

### Task 5: Blog section + page view

**Files:**
- Create: `apps/web/src/components/sample/page/blog.tsx`
- Modify: `apps/web/src/components/sample/page-view.tsx`
- Modify: `apps/web/tests/sample-page-view.test.tsx`

**Interfaces:**
- Consumes: `PostList` (`@/components/presentational/post-list`), `Post[]` từ `SamplePageView` props.
- Produces: `SampleBlogSection({ posts }: { posts: Post[] }): ReactNode`; `SamplePageView` nhận thêm `posts: Post[]` và `onOpenBooking: () => void`.

- [ ] **Step 1: Viết test thất bại**

Trong `sample-page-view.test.tsx`: render với 1 post fixture; assert id `blog` tồn tại, tiêu đề post hiển thị; assert `contact` có nút "Đặt lịch trò chuyện" gọi `onOpenBooking`.

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-page-view.test.tsx` → FAIL.

- [ ] **Step 3: Viết `blog.tsx`**

`SampleSection id="blog" index={3} title="Blog"` + `<PostList posts expandedKey onExpand />` với state cục bộ (`useState<string | null>`).

- [ ] **Step 4: Sửa `page-view.tsx`**

- Thêm `posts`, `onOpenBooking` vào props.
- Thứ tự: Hero, Experience, Projects, Blog, Research (placeholder), Education, Skills, Contact, Footer.

- [ ] **Step 5: Chạy test**

Run: `pnpm --filter web test -- tests/sample-page-view.test.tsx` → PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/components/sample/page/blog.tsx apps/web/src/components/sample/page-view.tsx apps/web/tests/sample-page-view.test.tsx
git commit -m "feat(web): add the blog section to the sample page"
```

---

### Task 6: Research placeholder, Education thật, Skills thật

**Files:**
- Modify: `apps/web/src/components/sample/page/research.tsx`
- Modify: `apps/web/src/components/sample/page/education.tsx`
- Modify: `apps/web/src/components/sample/page/skills.tsx`
- Delete: `apps/web/src/components/sample/page/reference-fan.tsx`
- Modify: `apps/web/tests/sample-education.test.tsx`, `apps/web/tests/sample-research-skills.test.tsx`

- [ ] **Step 1: Viết test thất bại**

- Research: `expect(screen.getByText('Coming soon')).toBeTruthy()` (section Nghiên cứu).
- Education: hiện `profile.education`; cột chứng chỉ "Coming soon"; không còn `Blurred previews`.
- Skills: chip theo `SKILL_GROUPS`; hover card dùng `SKILL_INFO`; không có "Used in my projects".

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-education.test.tsx tests/sample-research-skills.test.tsx` → FAIL.

- [ ] **Step 3: Sửa các component**

- `research.tsx`: bỏ publications, render ô dashed "Coming soon", tiêu đề "Nghiên cứu", index 4.
- `education.tsx`: cột Education = 1 mục từ `profile.education` (tách chuỗi bằng "—" để có title/org/period hoặc hiện nguyên chuỗi); cột Certificates = "Coming soon"; bỏ reference fan + import.
- `skills.tsx`: dùng `SKILL_GROUPS` + `SKILL_INFO`; nhãn hover "Kỹ năng"/"Dùng cho".
- Xoá `reference-fan.tsx`.

- [ ] **Step 4: Chạy test**

Run: `pnpm --filter web test -- tests/sample-education.test.tsx tests/sample-research-skills.test.tsx` → PASS.

- [ ] **Step 5: Commit**

```bash
git add -A apps/web/src/components/sample apps/web/tests/sample-education.test.tsx apps/web/tests/sample-research-skills.test.tsx
git commit -m "feat(web): real research placeholder, education and skills"
```

---

### Task 7: Contact + footer + booking

**Files:**
- Modify: `apps/web/src/components/sample/page/contact.tsx`
- Modify: `apps/web/tests/sample-contact.test.tsx`

**Interfaces:**
- Consumes: `profile` (location, timezone, quote), `SITE.socials`.
- Produces: `SampleContactSection({ onOpenBooking }: { onOpenBooking: () => void }): ReactNode`.

- [ ] **Step 1: Viết test thất bại**

```tsx
it('contact hiện địa điểm, quote, socials và nút đặt lịch; không mailto', () => {
  const onOpenBooking = vi.fn();
  render(<SampleContactSection onOpenBooking={onOpenBooking} />);
  expect(screen.getByText(/Quận 7/)).toBeTruthy();
  expect(screen.getByText(/Asia\/Ho_Chi_Minh/)).toBeTruthy();
  expect(screen.getByText(profile.quote)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Đặt lịch trò chuyện/ }));
  expect(onOpenBooking).toHaveBeenCalledOnce();
  expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-contact.test.tsx` → FAIL.

- [ ] **Step 3: Sửa `contact.tsx`**

- Socials từ `SITE.socials`; bỏ email/fan cũ.
- Thêm dòng địa điểm + timezone, blockquote quote.
- Nút "Đặt lịch trò chuyện" gọi `onOpenBooking`.
- Footer: © năm Phạm Hồng Thái + "Thích hỏi trực tiếp? Chat với trợ lý".

- [ ] **Step 4: Chạy test**

Run: `pnpm --filter web test -- tests/sample-contact.test.tsx` → PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/sample/page/contact.tsx apps/web/tests/sample-contact.test.tsx
git commit -m "feat(web): real contact card with booking and quote"
```

---

### Task 8: Nhãn tiếng Việt cho agent + chuỗi UI còn lại

**Files:**
- Modify: `apps/web/src/components/sample/agent/welcome.tsx`
- Modify: `apps/web/src/components/sample/agent/composer.tsx`
- Modify: `apps/web/src/components/sample/mode-switch.tsx`
- Modify: `apps/web/tests/sample-agent.test.tsx`

- [ ] **Step 1: Viết test thất bại**

`expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Xin chào, mình là trợ lý của Hồng Thái.')` và `expect(screen.getByText(/⌘B để mở\/đóng sidebar/)).toBeTruthy()`.

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-agent.test.tsx` → FAIL.

- [ ] **Step 3: Sửa chuỗi**

- Welcome heading: "Xin chào, mình là trợ lý của Hồng Thái."; kbd hint "Gõ / để nhập · ⌘B để mở/đóng sidebar".
- Composer placeholder tiếng Việt (giữ danh sách hiện có, bỏ câu về "/snapshot" nếu còn).
- Mode switch/rail: aria-label "Chế độ xem" giữ, nhãn **Trợ lý**/**Trang**.

- [ ] **Step 4: Chạy test**

Run: `pnpm --filter web test -- tests/sample-agent.test.tsx` → PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/sample/agent apps/web/src/components/sample/mode-switch.tsx apps/web/tests/sample-agent.test.tsx
git commit -m "feat(web): switch the agent surface copy to Vietnamese"
```

---

### Task 9: Bỏ nội dung mẫu và cờ

**Files:**
- Delete: `apps/web/src/data/sample/**`, `apps/web/public/sample/**`, `apps/web/src/config/temporary-sample.ts`, `apps/web/tests/sample-data.test.ts`
- Modify: `apps/web/src/components/app-shell.tsx`
- Modify: `apps/web/tests/sample-app-shell.test.tsx`, `apps/web/tests/app-shell.test.tsx`

- [ ] **Step 1: Xác nhận không còn nguồn dùng**

Run: `Get-ChildItem -Recurse -File apps\web\src, apps\web\tests | Select-String -Pattern "data/sample|temporary-sample|public/sample" | ForEach-Object { "$($_.Path):$($_.LineNumber): $($_.Line.Trim())" }`
Expected: chỉ còn trong `data/sample`, `config/temporary-sample.ts` và test sample-data (sắp xoá).

- [ ] **Step 2: Xoá và rút gọn `app-shell.tsx`**

- Xoá các file/dir trên (`git rm -r`).
- `AppShell` bỏ prop `presentation` và dispatch: luôn render bề mặt mới (`SampleAppShell`). Bỏ import cờ.

- [ ] **Step 3: Sửa test**

- Xoá test "presentation default giữ bề mặt cũ" trong `sample-app-shell.test.tsx`; các test còn lại chạy mặc định.
- Xoá `app-shell.test.tsx` (bề mặt cũ) cùng các test bề mặt cũ ở Task 10.

- [ ] **Step 4: Chạy test**

Run: `pnpm --filter web test -- tests/sample-app-shell.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A apps/web
git commit -m "feat(web): make the sample presentation the only interface"
```

---

### Task 10: Dọn bề mặt cũ

**Files:** các file không còn import (danh sách chốt tại thời điểm làm bằng `rg`), dự kiến:
- `apps/web/src/components/content-view.tsx`, `sidebar.tsx`, `site-header.tsx`, `site-footer.tsx`, `agent-console.tsx`, `mode-switch.tsx`, `projects-section.tsx`, `agent/chat-view.tsx`, `agent/agent-welcome.tsx`, `agent/prompt-input.tsx`, `presentational/*` không dùng, `lib/sections.ts`
- test tương ứng: `app-shell`, `content-view`, `pages`, `how-it-works`, `sidebar-rail`, `site-footer`, `mode-switch`, `projects-section`, `agent-welcome`, `agent-prompt-input`, `agent-console`, `agent-chat-width`, `agent-deferred-ui`, `agent-status-row`, `agent-scroll-to-bottom`, `sections`

- [ ] **Step 1: Lập danh sách thật**

Với mỗi file dự kiến, chạy `rg "<tên module>" apps/web/src apps/web/tests`; chỉ đưa vào danh sách xoá khi không còn chỗ nào import ngoài chính nó và test của nó.

- [ ] **Step 2: Chuyển `ShellMode`**

Chuyển type `ShellMode = 'agent' | 'page'` sang `sample/mode-switch.tsx` (hoặc file type riêng) trước khi xoá `mode-switch.tsx` cũ.

- [ ] **Step 3: Xoá từng nhóm và chạy gate sau mỗi nhóm**

Run sau mỗi nhóm:

`pnpm --filter web typecheck`
`pnpm --filter web test`

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore(web): remove the retired default shell"
```

---

### Task 11: Kiểm chứng toàn bộ

- [ ] **Step 1: Full gate**

Run: `pnpm turbo run lint typecheck test build`
Expected: 13/13 successful.

- [ ] **Step 2: Kiểm tra trong browser**

`pnpm --filter web dev` → `http://localhost:3000`:
- Hero, 8 section, blog mở rộng, skills hover card, contact + booking Sheet, footer.
- Trợ lý ↔ Trang, light/dark, mobile drawer, rail.
- `document.querySelector('a[href^="mailto:"]')` = null.

- [ ] **Step 3: Commit fix (nếu có)**

```bash
git add -A
git commit -m "fix(web): polish the real-content interface"
```
