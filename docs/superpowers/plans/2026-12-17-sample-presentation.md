# Sample Presentation on the shadcn Shell — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Làm cho website `portfolio` (phamhongthai.cv) trình bày giống repo mẫu `www.aayanmishra.com` ở cả chế độ Agent và Trang, dựng hoàn toàn bằng component shadcn, với nội dung trang tạm lấy từ repo mẫu và bật/tắt được bằng cờ.

**Architecture:** Bề mặt mới song song dưới `apps/web/src/components/sample/**` + dữ liệu mẫu tạm `apps/web/src/data/sample/**`; `AppShell` chọn bề mặt qua prop `presentation` mặc định theo cờ `TEMPORARY_SAMPLE`. Bề mặt cũ, nội dung thật và agent (model/tools/dữ liệu) không bị sửa; tắt cờ là trở lại nguyên trạng.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind CSS 4, shadcn/ui (`@thaipham-coder/ui`, Base UI), motion, Vitest + Testing Library (jsdom).

**Spec:** `docs/superpowers/specs/2026-12-17-sample-presentation-design.md`

## Global Constraints

- Không thêm dependency mới (không `simple-icons`, không `embla-carousel`…). UI primitive chỉ lấy từ `@thaipham-coder/ui`.
- Nhãn hai chế độ giữ **Agent** / **Trang**.
- Không render email/phone ở bất kỳ đâu (kể cả `mailto:`).
- Không đổi agent: model, tools, system prompt, dữ liệu `data/profile.ts` / `posts`.
- Không sửa/xoá nội dung thật hay component cũ; bề mặt cũ phải còn nguyên khi cờ tắt.
- Lệnh chạy từ `C:\Users\admin\portfolio\portfolio` (gốc pnpm workspace) trừ khi ghi khác.
- Mỗi task một commit `feat(web): …` / `test(web): …` theo style repo.
- Copy nội dung mẫu bằng tiếng Anh như repo mẫu; chữ UI mới của app bằng tiếng Việt.

## Review Focus

- Ảnh mẫu thiếu/hỏng (path `/sample/...`) → card phải fallback, section không vỡ.
- `prefers-reduced-motion` → carousel đứng yên, chuyển chế độ không blur.
- Cờ tắt (`presentation="default"`) → bề mặt cũ y nguyên.
- Booking từ agent trong chế độ mẫu (trang mẫu không có `#book`) → mở Sheet đặt lịch, không điều hướng hụt.
- CTA "Ask Bloom" → chỉ chuyển tab Agent, không focus ô nhập.

---

### Task 1: Dữ liệu và asset mẫu

**Files:**
- Create: `apps/web/src/data/sample/portfolio.ts`
- Create: `apps/web/src/data/sample/sections.ts`
- Create: `apps/web/public/sample/images/**` (asset copy)
- Test: `apps/web/tests/sample-data.test.ts`

**Interfaces:**
- Produces:
  - `type SampleSectionId = 'about' | 'experience' | 'projects' | 'research' | 'education' | 'skills' | 'contact'`
  - `SAMPLE_SECTIONS: readonly { id: SampleSectionId; label: string; icon: LucideIcon }[]`
  - `profile: { name: string; firstName: string; agent: string; handle: string; roles: readonly string[]; role: string; avatar: string; bio: string; links: { github: string; linkedin: string; x: string; huggingface: string } }`
  - `experience: SampleExperience[]`, `events: SampleEvent[]`, `projects: SampleProject[]`, `publications: SamplePublication[]`, `education: SampleEducation[]`, `educationGroups: { label: string; items: SampleEducation[] }[]`, `certificatePreviews: Record<string, { src: string; width: number; height: number }>`, `referenceCards: SampleReferenceCard[]`, `skills: Record<string, string[]>`

- [ ] **Step 1: Copy asset cần cho bố cục**

Run (từ `C:\Users\admin\portfolio\portfolio`):

```powershell
$src = 'C:\Users\admin\www.aayanmishra.com\public\images'
$dst = 'apps/web\public\sample\images'
New-Item -ItemType Directory -Force -Path "$dst\projects", "$dst\certificates", "$dst\references" | Out-Null
Copy-Item "$src\avatar.jpg", "$src\cohere.png", "$src\steam-explorers.webp", "$src\hometown-pharmacy.webp" $dst
Copy-Item "$src\projects\*.jpg" "$dst\projects"
Copy-Item "$src\certificates\*.webp" "$dst\certificates"
Copy-Item "$src\references\*.webp" "$dst\references"
```

Expected: `apps/web/public/sample/images` có avatar, 3 logo công ty, 8 ảnh dự án, 5 ảnh chứng chỉ, 3 reference card. Không copy video/PDF/blog.

- [ ] **Step 2: Viết test thất bại**

Create `apps/web/tests/sample-data.test.ts`:

```ts
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  certificatePreviews,
  experience,
  profile,
  projects,
  referenceCards,
} from '@/data/sample/portfolio';
import { SAMPLE_SECTIONS } from '@/data/sample/sections';

describe('dữ liệu mẫu', () => {
  it('có đủ 7 section và 8 dự án slug duy nhất', () => {
    expect(SAMPLE_SECTIONS.map((s) => s.id)).toEqual([
      'about',
      'experience',
      'projects',
      'research',
      'education',
      'skills',
      'contact',
    ]);
    expect(projects).toHaveLength(8);
    expect(new Set(projects.map((p) => p.slug)).size).toBe(8);
  });

  it('mọi ảnh cục bộ trỏ vào /sample và tồn tại trong public', () => {
    const paths = [
      profile.avatar,
      ...experience.map((e) => e.logo),
      ...projects.map((p) => p.image),
      ...Object.values(certificatePreviews).map((c) => c.src),
      ...referenceCards.map((c) => c.src),
    ];
    for (const path of paths) {
      expect(path.startsWith('/sample/')).toBe(true);
      expect(existsSync(join(process.cwd(), 'public', path))).toBe(true);
    }
  });

  it('không mang email/phone sang nội dung tạm', () => {
    expect(Object.keys(profile.links)).not.toContain('email');
    expect(JSON.stringify(profile)).not.toMatch(/mailto:|@\w+\.\w+/);
  });
});
```

- [ ] **Step 3: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-data.test.ts`
Expected: FAIL — không resolve được `@/data/sample/portfolio`.

- [ ] **Step 4: Viết `sections.ts`**

Create `apps/web/src/data/sample/sections.ts`:

```ts
import { Briefcase, FlaskConical, FolderGit2, GraduationCap, Mail, User, Wrench } from 'lucide-react';

export const SAMPLE_SECTIONS = [
  { id: 'about', label: 'About', icon: User },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'projects', label: 'Projects', icon: FolderGit2 },
  { id: 'research', label: 'Research', icon: FlaskConical },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'contact', label: 'Contact', icon: Mail },
] as const;

export type SampleSectionId = (typeof SAMPLE_SECTIONS)[number]['id'];
```

- [ ] **Step 5: Viết `portfolio.ts`**

Copy nội dung từ `C:\Users\admin\www.aayanmishra.com\lib\portfolio.ts` sang `apps/web/src/data/sample/portfolio.ts`, chỉ sửa:

1. Đổi mọi path ảnh sang `/sample/images/...` (ví dụ `/images/avatar.jpg` → `/sample/images/avatar.jpg`, `/images/projects/athena.jpg` → `/sample/images/projects/athena.jpg`).
2. `profile.links` chỉ giữ `github`, `linkedin`, `x`, `huggingface` — bỏ `resume`, `email`, `blog`.
3. Đổi tên type cho khỏi đụng type thật: `SampleExperience`, `SampleEvent`, `SampleProject`, `SamplePublication`, `SampleEducation`, `SampleReferenceCard` (export chúng).
4. Giữ nguyên field/giá trị còn lại (tên, bio kèm markup `[[id|label]]`, project, publication, certificate, reference, skills, educationGroups).

- [ ] **Step 6: Chạy test để chắc chắn pass**

Run: `pnpm --filter web test -- tests/sample-data.test.ts`
Expected: PASS (3 test).

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/data/sample apps/web/tests/sample-data.test.ts apps/web/public/sample
git commit -m "feat(web): add temporary sample content and assets"
```

---

### Task 2: Motion helper, section header và hero

**Files:**
- Create: `apps/web/src/components/sample/motion.tsx`
- Create: `apps/web/src/components/sample/page/section.tsx`
- Create: `apps/web/src/components/sample/page/hero.tsx`
- Test: `apps/web/tests/sample-hero.test.tsx`

**Interfaces:**
- Produces:
  - `ease: readonly [0.21, 0.47, 0.32, 0.98]`
  - `BlurFade({ children, className, delay, inView, duration }: { children: ReactNode; className?: string; delay?: number; inView?: boolean; duration?: number }): ReactNode`
  - `TextReveal({ text, className, delay }: { text: string; className?: string; delay?: number }): ReactNode`
  - `SampleSection({ id, index, title, children }: { id: SampleSectionId; index: number; title: string; children: ReactNode }): ReactNode`
  - `SampleHero({ onAskAgent }: { onAskAgent: () => void }): ReactNode`

- [ ] **Step 1: Viết test thất bại**

Create `apps/web/tests/sample-hero.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SampleHero } from '@/components/sample/page/hero';
import { SampleSection } from '@/components/sample/page/section';

afterEach(cleanup);

it('hero hiện tên, vai trò và bio đã bỏ markup term', () => {
  render(<SampleHero onAskAgent={() => {}} />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toContain("Hi, I'm Aayan");
  expect(screen.getByText(/Robotics/)).toBeTruthy();
  expect(screen.getByText(/Sydney, Australia/)).toBeTruthy();
  expect(screen.queryByText(/\[\[/)).toBeNull();
});

it('bấm Ask Bloom gọi onAskAgent, không phải anchor', () => {
  const onAskAgent = vi.fn();
  render(<SampleHero onAskAgent={onAskAgent} />);
  fireEvent.click(screen.getByRole('button', { name: /Ask Bloom/ }));
  expect(onAskAgent).toHaveBeenCalledOnce();
});

it('section đánh số 2 chữ số và render children', () => {
  render(
    <SampleSection id="experience" index={1} title="Experience & events">
      <p>nội dung section</p>
    </SampleSection>,
  );
  expect(document.getElementById('experience')).toBeTruthy();
  expect(screen.getByText('01')).toBeTruthy();
  expect(screen.getByText('Experience & events')).toBeTruthy();
  expect(screen.getByText('nội dung section')).toBeTruthy();
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-hero.test.tsx`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Viết `motion.tsx`**

Chép `BlurFade`, `TextReveal`, `ease` từ `components/ui/primitives.tsx` của mẫu (dòng 10–64), bỏ import theme/profile. Giữ đúng chữ ký ở Interfaces.

- [ ] **Step 4: Viết `page/section.tsx`**

Chép markup `Section` từ `components/classic/classic-view.tsx:27–54` của mẫu. Dùng `BlurFade`, `motion` cho đường kẻ. Không dùng `SectionHeading` cũ vì mẫu trình bày khác (số thứ tự + đường kẻ động).

- [ ] **Step 5: Viết `page/hero.tsx`**

Chép markup hero từ `classic-view.tsx:95–165` của mẫu:
- `TextReveal` cho `Hi, I'm {profile.firstName}` + emoji 👋 có animation xoay.
- Dòng vai trò: render `profile.roles` nối bằng dấu `·` (giữ `<wbr/>` sau mỗi dấu).
- Avatar `<img src={profile.avatar} alt={profile.name}>`.
- Bio: helper nội bộ `renderBio(text)` tách `[[id|label]]` → chỉ render `label` (không popover glossary).
- CTA: `Button` "Ask Bloom, my agent" (icon `Mark` của app) gọi `onAskAgent`.
- Social: `<a>` với `buttonVariants({ variant: 'ghost', size: 'icon' })` cho GitHub, X, LinkedIn, Hugging Face.
- Tạo luôn `sample/brand-icons.tsx`: `XIcon`, `LinkedinIcon`, `HuggingFaceIcon` (path chép từ `ui/primitives.tsx:209–228` của mẫu) và re-export `GithubIcon` từ `@/components/brand-icons`.
- Không render Resume, không email.

- [ ] **Step 6: Chạy test để chắc chắn pass**

Run: `pnpm --filter web test -- tests/sample-hero.test.tsx`
Expected: PASS (3 test).

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/components/sample apps/web/tests/sample-hero.test.tsx
git commit -m "feat(web): add sample motion helpers, section header and hero"
```

---

### Task 3: Section Experience & events

**Files:**
- Create: `apps/web/src/components/sample/page/experience.tsx`
- Test: `apps/web/tests/sample-experience.test.tsx`

**Interfaces:**
- Consumes: `SampleSection` (Task 2), `experience`/`events` (Task 1).
- Produces: `SampleExperienceSection(): ReactNode`.

- [ ] **Step 1: Viết test thất bại**

Create `apps/web/tests/sample-experience.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SampleExperienceSection } from '@/components/sample/page/experience';
import { events, experience } from '@/data/sample/portfolio';

afterEach(cleanup);

it('hiện mọi nơi làm việc và event của nội dung mẫu', () => {
  render(<SampleExperienceSection />);
  expect(screen.getByText('Work')).toBeTruthy();
  for (const e of experience) expect(screen.getByText(e.company)).toBeTruthy();
  expect(screen.getByText('Events')).toBeTruthy();
  for (const ev of events) expect(screen.getByText(ev.title)).toBeTruthy();
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-experience.test.tsx`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Viết `page/experience.tsx`**

Chép markup từ `classic-view.tsx:167–240` của mẫu, bọc trong `SampleSection id="experience" index={1} title="Experience & events"`:
- Card công việc: `Card` shadcn thay `div/a`; logo `<img>`; `Badge variant="outline"` thay `Tag`; period; role; summary.
- Card event: icon `Award` trong khối `bg-muted ring-1 ring-border`; `Badge`; date/location; summary.
- `BlurFade inView` theo index.

- [ ] **Step 4: Chạy test để chắc chắn pass**

Run: `pnpm --filter web test -- tests/sample-experience.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/sample/page/experience.tsx apps/web/tests/sample-experience.test.tsx
git commit -m "feat(web): add sample experience and events section"
```

---

### Task 4: Section Projects (carousel)

**Files:**
- Create: `apps/web/src/components/sample/page/projects.tsx`
- Test: `apps/web/tests/sample-projects.test.tsx`

**Interfaces:**
- Consumes: `SampleSection` (Task 2), `projects`/`profile` (Task 1).
- Produces: `SampleProjectsSection({ onAskAgent }: { onAskAgent: () => void }): ReactNode`.

- [ ] **Step 1: Viết test thất bại**

Create `apps/web/tests/sample-projects.test.tsx`:

```tsx
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SampleProjectsSection } from '@/components/sample/page/projects';
import { projects } from '@/data/sample/portfolio';

function stubMatchMedia(matches: (query: string) => boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matches(query),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

beforeEach(() => {
  stubMatchMedia((q) => q.includes('min-width: 640px'));
  Element.prototype.animate = vi.fn(() => ({ finished: Promise.resolve(), cancel: vi.fn() })) as never;
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('hiện 2 card đầu và tiến khi bấm Next', async () => {
  render(<SampleProjectsSection onAskAgent={() => {}} />);
  expect(screen.getByText(projects[0].name)).toBeTruthy();
  expect(screen.getByText(projects[1].name)).toBeTruthy();
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
  });
  expect(screen.getByText(projects[2].name)).toBeTruthy();
});

it('ảnh hỏng thì fallback tên dự án', () => {
  const { container } = render(<SampleProjectsSection onAskAgent={() => {}} />);
  const img = container.querySelector('img') as HTMLImageElement;
  fireEvent.error(img);
  expect(screen.getAllByText(projects[0].name).length).toBeGreaterThan(1);
});

it('không tự chạy khi prefers-reduced-motion', () => {
  stubMatchMedia((q) => q.includes('prefers-reduced-motion'));
  vi.useFakeTimers();
  render(<SampleProjectsSection onAskAgent={() => {}} />);
  act(() => {
    vi.advanceTimersByTime(4000);
  });
  expect(Element.prototype.animate).not.toHaveBeenCalled();
});

it('bấm Ask gọi onAskAgent', () => {
  const onAskAgent = vi.fn();
  render(<SampleProjectsSection onAskAgent={onAskAgent} />);
  fireEvent.click(screen.getAllByRole('button', { name: /Ask Bloom/ })[0]);
  expect(onAskAgent).toHaveBeenCalledOnce();
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-projects.test.tsx`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Viết `page/projects.tsx`**

Port `components/classic/projects-section.tsx` của mẫu (toàn file) với các thay đổi:
- Bọc `SampleSection id="projects" index={2} title="Projects"`.
- `article` → `Card` shadcn; `Tags` → `Badge variant="outline"`; link dự án → `<a className="text-xs font-medium ...">`; nút mũi tên → `Button variant="outline" size="icon-sm"`.
- Nút "Ask Bloom" gọi `onAskAgent()` (không gửi prompt).
- Giữ nguyên logic vòng lặp, autoplay 3500ms, pause khi hover/focus/ngoài màn hình/tab ẩn/reduced motion, swipe, chấm tiến trình, `ProjectImage` với fallback `onError`.

- [ ] **Step 4: Chạy test để chắc chắn pass**

Run: `pnpm --filter web test -- tests/sample-projects.test.tsx`
Expected: PASS (4 test).

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/sample/page/projects.tsx apps/web/tests/sample-projects.test.tsx
git commit -m "feat(web): add sample projects carousel"
```

---

### Task 5: Section Research và Skills

**Files:**
- Create: `apps/web/src/components/sample/page/research.tsx`
- Create: `apps/web/src/components/sample/page/skills.tsx`
- Test: `apps/web/tests/sample-research-skills.test.tsx`

**Interfaces:**
- Consumes: `SampleSection` (Task 2), `publications`/`skills` (Task 1).
- Produces: `SampleResearchSection(): ReactNode`, `SampleSkillsSection(): ReactNode`.

- [ ] **Step 1: Viết test thất bại**

Create `apps/web/tests/sample-research-skills.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SampleResearchSection } from '@/components/sample/page/research';
import { SampleSkillsSection } from '@/components/sample/page/skills';
import { publications, skills } from '@/data/sample/portfolio';

afterEach(cleanup);

it('research hiện tiêu đề và trạng thái của từng publication', () => {
  render(<SampleResearchSection />);
  for (const p of publications) {
    expect(screen.getByText(p.title)).toBeTruthy();
    expect(screen.getByText(p.status)).toBeTruthy();
  }
});

it('skills hiện nhóm và từng skill', () => {
  render(<SampleSkillsSection />);
  for (const [group, list] of Object.entries(skills)) {
    expect(screen.getByText(group)).toBeTruthy();
    for (const s of list) expect(screen.getAllByText(s).length).toBeGreaterThan(0);
  }
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-research-skills.test.tsx`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Viết `page/research.tsx`**

Chép markup từ `classic-view.tsx:246–274` của mẫu, bọc `SampleSection id="research" index={3}`; `Card` cho mỗi mục; `Badge variant="outline"` cho status kèm chấm tròn; `ArrowUpRight`.

- [ ] **Step 4: Viết `page/skills.tsx`**

Chép markup từ `classic-view.tsx:318–344`, bọc `SampleSection id="skills" index={5}`; mỗi skill là `Badge variant="outline"` (bỏ logo `simple-icons` và popover term).

- [ ] **Step 5: Chạy test để chắc chắn pass**

Run: `pnpm --filter web test -- tests/sample-research-skills.test.tsx`
Expected: PASS (2 test).

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/components/sample/page/research.tsx apps/web/src/components/sample/page/skills.tsx apps/web/tests/sample-research-skills.test.tsx
git commit -m "feat(web): add sample research and skills sections"
```

---

### Task 6: Section Education & certificates + references

**Files:**
- Create: `apps/web/src/components/sample/page/education.tsx`
- Create: `apps/web/src/components/sample/page/reference-fan.tsx`
- Test: `apps/web/tests/sample-education.test.tsx`

**Interfaces:**
- Consumes: `SampleSection` (Task 2), `educationGroups`/`certificatePreviews`/`referenceCards` (Task 1).
- Produces: `SampleEducationSection(): ReactNode`, `SampleReferenceFan(): ReactNode`.

- [ ] **Step 1: Viết test thất bại**

Create `apps/web/tests/sample-education.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SampleEducationSection } from '@/components/sample/page/education';
import { educationGroups } from '@/data/sample/portfolio';

afterEach(cleanup);

it('hiện 2 cột, chứng chỉ, placeholder giáo dục và fan reference', () => {
  render(<SampleEducationSection />);
  expect(screen.getByText('Education')).toBeTruthy();
  expect(screen.getByText('Certificates')).toBeTruthy();
  expect(screen.getByText('Coming soon')).toBeTruthy();
  for (const item of educationGroups.find((g) => g.label === 'Certificates')!.items) {
    expect(screen.getByText(item.title)).toBeTruthy();
  }
  expect(screen.getByRole('img', { name: /Blurred previews/ })).toBeTruthy();
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-education.test.tsx`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Viết `page/reference-fan.tsx`**

Port `components/classic/reference-fan.tsx` của mẫu: giữ variants `stacked/fanned/spread`, spring, reduced-motion; đổi card `div` sang `Card` với `bg-surface` (không hardcode `bg-white`); bỏ nút "Request references" (`mailto`) và giữ câu mô tả ngắn.

- [ ] **Step 4: Viết `page/education.tsx`**

Chép markup từ `classic-view.tsx:276–316`, bọc `SampleSection id="education" index={4} title="Education & certificates"`:
- Hai cột `Education` (placeholder dashed "Coming soon") và `Certificates` (timeline border-l).
- Issuer badge = `Avatar` + `AvatarFallback` chữ cái đầu của `org`.
- Nếu `certificatePreviews[title]` tồn tại: bọc link bằng `Tooltip` / `TooltipTrigger` / `TooltipContent` (shadcn) chứa `<img>`; ngược lại render link trần.
- Cuối section render `<SampleReferenceFan />` trong khối `id="references"`.

- [ ] **Step 5: Chạy test để chắc chắn pass**

Run: `pnpm --filter web test -- tests/sample-education.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/components/sample/page/education.tsx apps/web/src/components/sample/page/reference-fan.tsx apps/web/tests/sample-education.test.tsx
git commit -m "feat(web): add sample education, certificates and references"
```

---

### Task 7: Contact và footer mẫu

**Files:**
- Create: `apps/web/src/components/sample/page/contact.tsx`
- Test: `apps/web/tests/sample-contact.test.tsx`

**Interfaces:**
- Consumes: `SampleSection` (Task 2), `profile` (Task 1).
- Produces: `SampleContactSection(): ReactNode`, `SamplePageFooter({ onAskAgent }: { onAskAgent: () => void }): ReactNode`.

- [ ] **Step 1: Viết test thất bại**

Create `apps/web/tests/sample-contact.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SampleContactSection, SamplePageFooter } from '@/components/sample/page/contact';

afterEach(cleanup);

it('contact có card và link mạng xã hội, không có mailto', () => {
  render(<SampleContactSection />);
  expect(screen.getByText('Want to chat?')).toBeTruthy();
  expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
  expect(screen.getByRole('link', { name: /GitHub/ })).toBeTruthy();
});

it('footer chỉ chuyển tab agent khi bấm', () => {
  const onAskAgent = vi.fn();
  render(<SamplePageFooter onAskAgent={onAskAgent} />);
  fireEvent.click(screen.getByRole('button', { name: /Chat with Bloom/ }));
  expect(onAskAgent).toHaveBeenCalledOnce();
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-contact.test.tsx`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Viết `page/contact.tsx`**

Chép markup từ `classic-view.tsx:346–381`:
- `SampleContactSection`: `SampleSection id="contact" index={6} title="Contact"`; `Card` lớn có dot-grid; tiêu đề "Want to chat?"; mô tả; hàng `Button`/`buttonVariants` cho X, GitHub, LinkedIn, Hugging Face (không email).
- `SamplePageFooter`: © năm + `Button variant="ghost"` "Prefer to just ask? Chat with Bloom" gọi `onAskAgent`.

- [ ] **Step 4: Chạy test để chắc chắn pass**

Run: `pnpm --filter web test -- tests/sample-contact.test.tsx`
Expected: PASS (2 test).

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/sample/page/contact.tsx apps/web/tests/sample-contact.test.tsx
git commit -m "feat(web): add sample contact section and footer"
```

---

### Task 8: Ghép SamplePageView (cuộn, progress bar, scrollspy)

**Files:**
- Create: `apps/web/src/components/sample/page-view.tsx`
- Test: `apps/web/tests/sample-page-view.test.tsx`

**Interfaces:**
- Consumes: các section Task 3–7.
- Produces: `SamplePageView({ onSectionChange, onAskAgent }: { onSectionChange: (id: SampleSectionId) => void; onAskAgent: () => void }): ReactNode`.

- [ ] **Step 1: Viết test thất bại**

Create `apps/web/tests/sample-page-view.test.tsx`:

```tsx
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SamplePageView } from '@/components/sample/page-view';
import { SAMPLE_SECTIONS } from '@/data/sample/sections';

afterEach(cleanup);

it('render hero, đủ 7 section và footer trong vùng cuộn riêng', () => {
  const { container } = render(<SamplePageView onSectionChange={() => {}} onAskAgent={() => {}} />);
  for (const section of SAMPLE_SECTIONS) {
    expect(container.ownerDocument.getElementById(section.id)).toBeTruthy();
  }
  expect(container.querySelector('[data-sample-progress]')).toBeTruthy();
  expect(container.querySelector('[data-sample-scroll]')).toBeTruthy();
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-page-view.test.tsx`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Viết `page-view.tsx`**

Port `classic-view.tsx:56–93` của mẫu:
- `scrollRef` + `useScroll({ container: scrollRef })` + `useSpring` → thanh `data-sample-progress` (h-[2px], origin-left).
- Div cuộn `data-sample-scroll` `h-full overflow-y-auto scroll-thin`, cột `mx-auto max-w-3xl px-5 sm:px-8`.
- Hero, rồi các section theo thứ tự: Experience (id experience), Projects, Research, Education, Skills, Contact, Footer.
- Scrollspy `IntersectionObserver` như mẫu (dòng 67–83), guard `typeof IntersectionObserver === 'undefined'` cho jsdom, gọi `onSectionChange`.
- `SampleHero` nhận `onAskAgent`; footer nhận `onAskAgent`.

- [ ] **Step 4: Chạy test để chắc chắn pass**

Run: `pnpm --filter web test -- tests/sample-page-view.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/sample/page-view.tsx apps/web/tests/sample-page-view.test.tsx
git commit -m "feat(web): compose the sample page view"
```

---

### Task 9: Sample sidebar (identity, mode pill, section list, rail)

**Files:**
- Create: `apps/web/src/components/sample/mode-switch.tsx`
- Create: `apps/web/src/components/sample/brand-icons.tsx`
- Create: `apps/web/src/components/sample/sidebar.tsx`
- Test: `apps/web/tests/sample-sidebar.test.tsx`

**Interfaces:**
- Consumes: `SidebarRoot`/`SidebarProvider`/`useSidebar` (`@thaipham-coder/ui/components/sidebar`), `SessionsList` từ `@/components/sidebar`, `ThemeSwitch`/`ThemeToggle`, `profile` (Task 1), `SAMPLE_SECTIONS` (Task 1), `ShellMode` (`@/components/mode-switch`).
- Produces:
  - `SampleModeSwitch({ mode, onChange }: { mode: ShellMode; onChange: (mode: ShellMode) => void }): ReactNode`
  - `SampleSectionList({ activeSection, onNavigate }: { activeSection: SampleSectionId; onNavigate: (id: SampleSectionId) => void }): ReactNode`
  - `SampleSidebar({ mode, onModeChange, activeSection, onNavigate }: { mode: ShellMode; onModeChange: (mode: ShellMode) => void; activeSection: SampleSectionId; onNavigate: (id: SampleSectionId) => void }): ReactNode`
  - `XIcon`, `LinkedinIcon`, `HuggingFaceIcon` (SVG component, path chép từ `ui/primitives.tsx` của mẫu).

- [ ] **Step 1: Viết test thất bại**

Create `apps/web/tests/sample-sidebar.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SidebarProvider } from '@thaipham-coder/ui/components/sidebar';
import { SampleSidebar } from '@/components/sample/sidebar';
import { SAMPLE_SECTIONS } from '@/data/sample/sections';

// SessionsList cần AgentConsoleProvider; test này chỉ quan tâm bố cục sidebar.
vi.mock('@/components/sidebar', () => ({
  SessionsList: () => <p>sessions</p>,
}));

beforeEach(() => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderSidebar(mode: 'agent' | 'page' = 'page') {
  return render(
    <SidebarProvider>
      <SampleSidebar mode={mode} onModeChange={() => {}} activeSection="about" onNavigate={() => {}} />
    </SidebarProvider>,
  );
}

it('hiện identity mẫu và pill Agent/Trang', () => {
  renderSidebar();
  expect(screen.getByText('Aayan Mishra')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Agent' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Trang' })).toBeTruthy();
});

it('page mode liệt kê 7 section mẫu và điều hướng khi bấm', () => {
  const onNavigate = vi.fn();
  render(
    <SidebarProvider>
      <SampleSidebar mode="page" onModeChange={() => {}} activeSection="about" onNavigate={onNavigate} />
    </SidebarProvider>,
  );
  const sidebar = document.querySelector('[data-slot="sidebar"]') as HTMLElement;
  for (const s of SAMPLE_SECTIONS) expect(within(sidebar).getByText(s.label)).toBeTruthy();
  fireEvent.click(within(sidebar).getByText('Projects'));
  expect(onNavigate).toHaveBeenCalledWith('projects');
});

it('bấm Trang gọi onModeChange(page)', () => {
  const onModeChange = vi.fn();
  render(
    <SidebarProvider>
      <SampleSidebar mode="agent" onModeChange={onModeChange} activeSection="about" onNavigate={() => {}} />
    </SidebarProvider>,
  );
  fireEvent.click(screen.getAllByRole('button', { name: 'Trang' })[0]);
  expect(onModeChange).toHaveBeenCalledWith('page');
});

it('thu gọn hiện rail mẫu', () => {
  renderSidebar();
  fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
  expect(document.querySelector('[data-testid="sample-sidebar-rail"]')).toBeTruthy();
});
```

Lưu ý: ở mode `agent`, `SampleSidebar` render `SessionsList` cần `AgentConsoleProvider`; các test trên dùng mode `page` trừ test mode switch (mode `agent`) — nếu cần, mock `@/components/sidebar` trong test này:

```tsx
vi.mock('@/components/sidebar', () => ({
  SessionsList: () => <p>sessions</p>,
}));
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-sidebar.test.tsx`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Viết `mode-switch.tsx`**

ToggleGroup như `mode-switch.tsx` hiện tại + icon: Agent dùng `Mark`, Trang dùng `LayoutGrid` (như `sidebar.tsx:29–63` của mẫu); icon social lấy từ `sample/brand-icons.tsx` (Task 2). Nhãn giữ Agent/Trang.

- [ ] **Step 4: Viết `sidebar.tsx`**

Trong `SidebarRoot variant="inset" collapsible="icon"`:
- Header theo `sidebar.tsx:94–123` của mẫu: `Avatar` ảnh mẫu (`AvatarImage` nếu có, fallback 'AM'), tên, dòng vai trò xoay (component nhỏ dùng motion + `profile.roles`), nút thu gọn (`Button variant="ghost" size="icon-sm"`).
- `SampleModeSwitch` bọc `LayoutGroup id="sample-sidebar-mode"`.
- Content: `mode === 'page'` → `SampleSectionList`; ngược lại → `SessionsList`.
- Footer theo `sidebar.tsx:238–273`: hàng icon social (4), `ThemeSwitch`, dòng credit hiện có (giữ nội dung "Giao diện xây dựng bởi shadcn/ui và Vercel").
- Rail `data-testid="sample-sidebar-rail"` theo `sidebar.tsx:278–326` (bỏ Blog/Playground): mở rộng, 2 nút mode có pill `layoutId="sample-rail-pill"`, New chat khi agent, `ThemeToggle`, `Avatar`.
- Dùng `useSidebar()` cho `state`, `isMobile`, `setOpenMobile`; đóng drawer mobile khi navigate như sidebar hiện tại.

- [ ] **Step 5: Chạy test để chắc chắn pass**

Run: `pnpm --filter web test -- tests/sample-sidebar.test.tsx`
Expected: PASS (4 test).

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/components/sample apps/web/tests/sample-sidebar.test.tsx
git commit -m "feat(web): add sample sidebar surface"
```

---

### Task 10: Sample agent surface (welcome, composer, turns)

**Files:**
- Create: `apps/web/src/components/sample/agent/welcome.tsx`
- Create: `apps/web/src/components/sample/agent/composer.tsx`
- Create: `apps/web/src/components/sample/agent/turn.tsx`
- Create: `apps/web/src/components/sample/agent/console.tsx`
- Test: `apps/web/tests/sample-agent.test.tsx`

**Interfaces:**
- Consumes: `useAgentConsole` (`@/components/agent/use-agent-console`), `ThreadItem` (`@/components/agent/types`), `STARTER_PROMPTS`, `Mark`, `Markdown`, `ReasoningLine`, `ToolLine`, `ToolWidget`, `followUpsFor`, `formatActivity`/`trackActivity`, `MessageScroller*`, `Message*`, `Bubble*`, `InputGroup*`, `Button`.
- Produces:
  - `SampleWelcome({ onSubmit, children }: { onSubmit: (text: string) => void; children?: ReactNode }): ReactNode`
  - `SampleComposer({ value, onValueChange, onSubmit, busy, onStop, focusToken }: { value: string; onValueChange: (value: string) => void; onSubmit: () => void; busy: boolean; onStop?: () => void; focusToken?: number }): ReactNode`
  - `SampleTurn({ item, lastAssistant, busy, onFollowUp }: { item: ThreadItem; lastAssistant: boolean; busy: boolean; onFollowUp?: (text: string) => void }): ReactNode`
  - `SampleAgentConsole(): ReactNode`

- [ ] **Step 1: Viết test thất bại**

Create `apps/web/tests/sample-agent.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SampleComposer } from '@/components/sample/agent/composer';
import { SampleWelcome } from '@/components/sample/agent/welcome';
import { STARTER_PROMPTS } from '@/components/agent/starter-prompts';

afterEach(cleanup);

it('welcome hiện lời chào của agent người dùng và gửi starter', () => {
  const onSubmit = vi.fn();
  render(<SampleWelcome onSubmit={onSubmit} />);
  expect(screen.getByText('Xin chào, mình là agent của Hồng Thái.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: STARTER_PROMPTS[0].label }));
  expect(onSubmit).toHaveBeenCalledWith(STARTER_PROMPTS[0].label);
});

it('composer gửi khi Enter, giữ Shift+Enter xuống dòng', () => {
  const onSubmit = vi.fn();
  render(<SampleComposer value="xin chào" onValueChange={() => {}} onSubmit={onSubmit} busy={false} />);
  const input = screen.getByLabelText('Lệnh');
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onSubmit).toHaveBeenCalledOnce();
  fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
  expect(onSubmit).toHaveBeenCalledOnce();
});

it('khi busy hiện nút dừng và gọi onStop', () => {
  const onStop = vi.fn();
  render(<SampleComposer value="" onValueChange={() => {}} onSubmit={() => {}} busy onStop={onStop} />);
  fireEvent.click(screen.getByRole('button', { name: 'Dừng' }));
  expect(onStop).toHaveBeenCalledOnce();
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-agent.test.tsx`
Expected: FAIL — module chưa tồn tại.

- [ ] **Step 3: Viết `agent/welcome.tsx`**

Theo `chat-view.tsx:76–131` của mẫu, giữ lời chào/phụ đề/starter hiện tại của người dùng:
- dot-grid, `Avatar` ảnh mẫu + badge `Mark` góc dưới phải.
- `TextReveal` cho heading hiện tại "Xin chào, mình là agent của Hồng Thái."
- phụ đề hiện tại, `children` (composer), starter grid từ `STARTER_PROMPTS`, kbd hint.
- Thứ tự như mẫu: heading → phụ đề → composer → starter → hint.

- [ ] **Step 4: Viết `agent/composer.tsx`**

`InputGroup` shadcn style `rounded-[22px] border bg-surface shadow-... focus-within:border-border-strong`:
- `InputGroupTextarea` aria-label `Lệnh`, Enter gửi (bỏ qua `isComposing`), Shift+Enter xuống dòng.
- Placeholder xoay vòng mỗi 3.2s bằng `useEffect` + `AnimatePresence` với danh sách tiếng Việt (ví dụ: `Hỏi về kinh nghiệm của Hồng Thái…`, `Dự án nào đáng xem nhất?`, `Anh ấy đã làm việc ở đâu?`, `Tech stack của anh ấy gồm gì?`).
- Đáy: `InputGroupButton` tròn `size-8 rounded-full` icon `ArrowUp` (gửi) hoặc `Square` (dừng, aria-label `Dừng`).
- Giữ `useEffect` focus theo `focusToken` như `prompt-input.tsx` hiện tại.

- [ ] **Step 5: Viết `agent/turn.tsx`**

Theo `message.tsx:147–254` của mẫu nhưng dùng phần có sẵn của app:
- User: `Bubble align="end"` + `BubbleContent`.
- Assistant: cột trái `Mark` (state theo phase như `statusFor`), cột phải `MessageContent` với `ReasoningLine`, `Markdown`, `ToolLine`, `ToolWidget`, dòng `formatActivity(durationMs, toolCount)`.
- Actions row: nút Copy (dùng `navigator.clipboard`), thumbs up/down chỉ đổi state cục bộ.
- Follow-up: `Button variant="outline"` `rounded-full` + icon `CornerDownRight`.
- Logic chọn part settled/widget/follow-ups chép từ `chat-view.tsx:96–197` (chấp nhận trùng lặp nhỏ để bề mặt cũ nguyên vẹn).

- [ ] **Step 6: Viết `agent/console.tsx`**

Như `agent-console.tsx` hiện tại nhưng dùng `SampleWelcome`, `SampleComposer`, `SampleTurn` trong `MessageScrollerProvider` + `MessageScroller`; giữ `useEffect` refocus khi thread 0 → 1 và phím `/`; giữ `useAgentConsole` cho mọi state.

- [ ] **Step 7: Chạy test để chắc chắn pass**

Run: `pnpm --filter web test -- tests/sample-agent.test.tsx`
Expected: PASS (3 test).

- [ ] **Step 8: Commit**

```bash
git add apps/web/src/components/sample/agent apps/web/tests/sample-agent.test.tsx
git commit -m "feat(web): add sample agent surface"
```

---

### Task 11: Nối AppShell, booking sheet và chuyển chế độ

**Files:**
- Create: `apps/web/src/config/temporary-sample.ts`
- Create: `apps/web/src/components/sample/app-shell.tsx`
- Create: `apps/web/src/components/sample/booking-sheet.tsx`
- Modify: `apps/web/src/components/app-shell.tsx`
- Modify: `apps/web/tests/app-shell.test.tsx`
- Test: `apps/web/tests/sample-app-shell.test.tsx`

**Interfaces:**
- Consumes: mọi bề mặt Task 8–10.
- Produces:
  - `TEMPORARY_SAMPLE = true` (`config/temporary-sample.ts`)
  - `AppShell({ profile, posts, presentation }: { profile: Profile; posts: Post[]; presentation?: 'sample' | 'default' })`
  - `SampleAppShell({ profile, posts }: { profile: Profile; posts: Post[] }): ReactNode`
  - `SampleBookingSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }): ReactNode`

- [ ] **Step 1: Viết test thất bại**

Create `apps/web/tests/sample-app-shell.test.tsx` (mock giống `app-shell.test.tsx`):

```tsx
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { Post } from '@thaipham-coder/blog';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AppShell } from '@/components/app-shell';
import { SampleBookingSheet } from '@/components/sample/booking-sheet';
import { profile } from '@/data/profile';

const posts: Post[] = [];

vi.mock('@ai-sdk/react', () => ({
  useChat: () => ({ messages: [], sendMessage: vi.fn(), addToolOutput: vi.fn(), setMessages: vi.fn(), status: 'ready', stop: vi.fn() }),
}));

beforeEach(() => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false, media: query, onchange: null,
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
    addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function sidebar() {
  return document.querySelector('[data-slot="sidebar"]') as HTMLElement;
}

it('mặc định chạy bề mặt mẫu khi cờ bật', () => {
  render(<AppShell profile={profile} posts={posts} />);
  expect(within(sidebar()).getByText('Aayan Mishra')).toBeTruthy();
});

it('presentation default giữ bề mặt cũ', () => {
  render(<AppShell profile={profile} posts={posts} presentation="default" />);
  expect(screen.getByText(profile.bio)).toBeTruthy();
  expect(screen.queryByText('Aayan Mishra')).toBeNull();
});

it('CTA Ask Bloom chỉ chuyển sang Agent, không focus ô nhập', () => {
  render(<AppShell profile={profile} posts={posts} />);
  fireEvent.click(within(sidebar()).getByRole('button', { name: 'Trang' }));
  fireEvent.click(screen.getAllByRole('button', { name: /Ask Bloom/ })[0]);
  const input = screen.getByLabelText('Lệnh');
  expect(input).toBeTruthy();
  expect(document.activeElement).not.toBe(input);
});

it('booking sheet mở được trong chế độ mẫu và đóng bằng nút Close', () => {
  const onOpenChange = vi.fn();
  render(<SampleBookingSheet open onOpenChange={onOpenChange} />);
  expect(screen.getByRole('dialog')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(onOpenChange).toHaveBeenCalledWith(false);
});
```

- [ ] **Step 2: Chạy test để chắc chắn fail**

Run: `pnpm --filter web test -- tests/sample-app-shell.test.tsx`
Expected: FAIL — chưa có nhánh sample.

- [ ] **Step 3: Tạo cờ và `SampleBookingSheet`**

- `apps/web/src/config/temporary-sample.ts`: `export const TEMPORARY_SAMPLE = true;`
- `booking-sheet.tsx`: `Sheet` (shadcn) + `SheetContent` `className="w-full overflow-y-auto sm:max-w-xl"` + `SheetHeader`/`SheetTitle` "Đặt lịch" + `<BookingSection />` khi `open` (Sheet của package chỉ mở từ cạnh phải, không có prop `side`).

- [ ] **Step 4: Viết `sample/app-shell.tsx`**

- State: `mode` mặc định `'agent'` (giữ quyết định cũ của app), `activeSection: SampleSectionId` mặc định `'about'`, `bookingOpen`.
- `AgentConsoleProvider profile={profile} posts={posts} onOpenBooking={() => setBookingOpen(true)}`.
- `SidebarProvider` + `SampleSidebar` + `SidebarInset className="relative min-w-0 overflow-hidden bg-surface md:border md:border-border"`.
- Header mobile `md:hidden h-14`: `SidebarTrigger`, `Avatar` ảnh mẫu, firstName, `ThemeToggle`, `SampleModeSwitch` (`w-[164px]`, `LayoutGroup id="sample-header-mode"`).
- Trang: luôn mount, `hidden` + `inert` khi agent; wrapper `motion.div` với `animate` opacity/blur/scale (0.3s, `useReducedMotion` → không blur) để chuyển chế độ có hiệu ứng mà không unmount; chứa `SamplePageView onSectionChange={setActiveSection} onAskAgent={() => setMode('agent')}`.
- Agent: `AnimatePresence` + `motion.div` key `agent` cùng hiệu ứng; `absolute inset-0 top-14 md:top-0 overflow-hidden`; `<SampleAgentConsole />`.
- `SampleBookingSheet open={bookingOpen} onOpenChange={setBookingOpen}`.

- [ ] **Step 5: Sửa `app-shell.tsx` thành dispatcher**

Rename component hiện tại `AppShell` → `DefaultAppShell` (không export), thêm:

```tsx
import { SampleAppShell } from './sample/app-shell';
import { TEMPORARY_SAMPLE } from '@/config/temporary-sample';

export interface AppShellProps {
  profile: Profile;
  posts: Post[];
  presentation?: 'sample' | 'default';
}

export function AppShell({ profile, posts, presentation = TEMPORARY_SAMPLE ? 'sample' : 'default' }: AppShellProps) {
  if (presentation === 'sample') return <SampleAppShell profile={profile} posts={posts} />;
  return <DefaultAppShell profile={profile} posts={posts} />;
}
```

- [ ] **Step 6: Sửa test cũ**

Trong `apps/web/tests/app-shell.test.tsx`, `renderShell()` đổi thành:

```tsx
return render(<AppShell profile={profile} posts={posts} presentation="default" />);
```

Mọi assertion giữ nguyên.

- [ ] **Step 7: Chạy test mới + cũ**

Run: `pnpm --filter web test -- tests/sample-app-shell.test.tsx tests/app-shell.test.tsx`
Expected: PASS toàn bộ.

- [ ] **Step 8: Commit**

```bash
git add apps/web/src/config/temporary-sample.ts apps/web/src/components/sample/app-shell.tsx apps/web/src/components/sample/booking-sheet.tsx apps/web/src/components/app-shell.tsx apps/web/tests/sample-app-shell.test.tsx apps/web/tests/app-shell.test.tsx
git commit -m "feat(web): switch to the sample presentation behind a temporary flag"
```

---

### Task 12: Kiểm chứng toàn bộ

**Files:** không tạo mới; sửa lỗi phát hiện được.

- [ ] **Step 1: Chạy full gate của monorepo**

Run: `pnpm turbo run lint typecheck test build`
Expected: tất cả xanh.

- [ ] **Step 2: Chạy dev và so sánh thủ công với repo mẫu**

Run: `pnpm --filter web dev` → mở `http://localhost:3000`.

Checklist:
- Tab Agent: welcome kiểu mẫu, gửi tin, tool widget, follow-up pill, composer tròn gửi/dừng, placeholder xoay.
- Tab Trang: hero, đủ 7 section, carousel dự án (tự chạy, dừng khi hover), references fan, footer.
- Chuyển Agent ↔ Trang: blur/scale, không reset hội thoại.
- Sidebar mở/thu gọn (rail), mobile drawer, light/dark.
- Bấm Ask Bloom: sang Agent, ô nhập **không** focus.
- Widget đặt lịch trong chat → nút "Mở form đặt lịch" mở Sheet.
- Không thấy email/phone ở bất kỳ đâu.

- [ ] **Step 3: Commit fix (nếu có)**

```bash
git add -A
git commit -m "fix(web): polish the sample presentation"
```
