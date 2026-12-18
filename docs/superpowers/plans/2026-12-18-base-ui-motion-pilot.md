# Base UI × Motion pilot (Dialog + Tooltip) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đưa `motion` vào `packages/ui` làm peer dependency và chuyển enter/exit animation của `Dialog` + `Tooltip` từ CSS sang Motion, giữ nguyên API công khai.

**Architecture:** `motion` là peerDependency (devDependency để build/test). Presets dùng chung ở `src/lib/motion.ts`. Mỗi root component (`Dialog`, `Tooltip`) tự mirror `open` state (controlled/uncontrolled) qua context nội bộ để `AnimatePresence` điều khiển exit. Motion gắn trực tiếp vào chính element `Popup`/`Backdrop` qua `render` prop (Base UI dò animation bằng `element.getAnimations()` trên popup ref).

**Tech Stack:** React 19, `@base-ui/react` ^1.9, `motion` ^15, Tailwind 4, vitest + jsdom.

**Spec:** `C:\Users\admin\portfolio\docs\superpowers\specs\2026-12-18-base-ui-motion-design.md`

## Global Constraints

- Chạy mọi lệnh tại monorepo: `C:\Users\admin\portfolio\portfolio`. Git root là `C:\Users\admin\portfolio` (một cấp trên).
- `motion` chỉ nằm ở `peerDependencies` + `devDependencies` của `packages/ui`, range `^15.0.2`. Không thêm vào `dependencies`.
- Không đổi API công khai/export của `packages/ui`.
- Không dùng `MotionConfig` toàn cục trong library; reduced motion xử lý bằng `useReducedMotion()` trong presets.
- Motion phải gắn vào **chính element Popup/Backdrop** (không phải wrapper con) và exit animation phải animate `opacity`/`transform`/`filter`/`clipPath`.
- Xoá toàn bộ CSS animation classes (`animate-in`, `animate-out`, `fade-in-*`, `fade-out-*`, `zoom-in-*`, `zoom-out-*`, `slide-in-from-*`) ở component đã chuyển sang Motion.
- Style `packages/ui`: function component, `cn`, không dấu chấm phẩy ở cuối dòng.
- Test chạy jsdom; không assert timing/spring cụ thể, chỉ assert hành vi.

## Review Focus

1. **Controlled Dialog, parent giữ `open=true` sau khi yêu cầu đóng** → content không được unmount (web dùng đúng pattern này ở `apps/web/src/components/sample/page/contact.tsx:84`). Test đã có ở `tests/controlled.test.tsx:30`; Task 2 phải chạy lại nó.
2. **`defaultOpen`** (uncontrolled mở sẵn) → nội dung hiện ngay từ render đầu và vẫn đóng được. Test ở Task 2.
3. **Nested Dialog** (dialog trong dialog) → đóng dialog con không làm unmount dialog cha. Test ở Task 2.
4. **Mở lại giữa lúc exit đang chạy** (`open` → `false` → `true` nhanh) → content không bị gỡ oan. Test ở Task 2.
5. **prefers-reduced-motion** → không scale/spring, nội dung biến mất tức thời. Test ở Task 1 (presets) và Task 2/3 (hành vi).

---

### Task 1: `motion` dependency + presets dùng chung + demo scaffold

**Files:**
- Modify: `packages/ui/package.json`
- Modify: `packages/ui/bin/demo.ts`
- Modify: `packages/ui/tests/bin-demo.test.ts`
- Create: `packages/ui/src/lib/motion.ts`
- Test: `packages/ui/tests/motion-presets.test.tsx`

**Interfaces:**
- Consumes: không.
- Produces:
  - `useMotionPresets(): { overlayVariants: Variants; popupVariants: Variants; overlayTransition: Transition; popupTransition: Transition }` export từ `@thaipham-coder/ui/lib/motion` (Task 2 và 3 dùng).
  - Các hằng export cùng tên ở dạng module-level: `overlayVariants`, `popupVariants`, `overlayTransition`, `popupTransition`.
  - Object trả về phải là reference ổn định giữa các render (hằng module-level), để Motion không restart animation vì variants đổi identity.

- [ ] **Step 1: Viết test presets đang fail**

`packages/ui/tests/motion-presets.test.tsx`:

```tsx
// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const reduced = vi.hoisted(() => ({ current: false }));

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>();
  return { ...actual, useReducedMotion: () => reduced.current };
});

import { useMotionPresets } from '../src/lib/motion';

afterEach(() => {
  reduced.current = false;
});

describe('useMotionPresets', () => {
  it('dùng spring và scale khi không giảm chuyển động', () => {
    const { result } = renderHook(() => useMotionPresets());
    expect(result.current.popupTransition).toMatchObject({ type: 'spring' });
    expect(result.current.popupVariants.closed).toHaveProperty('scale', 0.95);
  });

  it('chỉ còn fade tức thời khi prefers-reduced-motion', () => {
    reduced.current = true;
    const { result } = renderHook(() => useMotionPresets());
    expect(result.current.popupTransition).toEqual({ duration: 0 });
    expect(result.current.popupVariants.closed).toEqual({ opacity: 0 });
  });
});
```

- [ ] **Step 2: Chạy test để thấy fail**

Run: `pnpm --filter @thaipham-coder/ui exec vitest run tests/motion-presets.test.tsx`
Expected: FAIL — không resolve được `../src/lib/motion`.

- [ ] **Step 3: Thêm `motion` vào package.json và cài**

Trong `packages/ui/package.json`:

- `peerDependencies`: thêm `"motion": "^15.0.2"` (cạnh `react`, `react-dom`).
- `devDependencies`: thêm `"motion": "^15.0.2"`.

Run: `pnpm install` (tại monorepo root)
Expected: cài xong, `pnpm-lock.yaml` cập nhật.

- [ ] **Step 4: Tạo `packages/ui/src/lib/motion.ts`**

Toàn bộ nội dung:

```ts
import { useReducedMotion, type Transition, type Variants } from "motion/react"

export const overlayVariants: Variants = {
  open: { opacity: 1 },
  closed: { opacity: 0 },
}

export const popupVariants: Variants = {
  open: { opacity: 1, scale: 1 },
  closed: { opacity: 0, scale: 0.95 },
}

export const overlayTransition: Transition = { duration: 0.15, ease: "easeOut" }

export const popupTransition: Transition = {
  type: "spring",
  stiffness: 400,
  damping: 30,
}

const reducedPopupVariants: Variants = {
  open: { opacity: 1 },
  closed: { opacity: 0 },
}

const instantTransition: Transition = { duration: 0 }

const presets = {
  overlayVariants,
  popupVariants,
  overlayTransition,
  popupTransition,
}

const reducedPresets = {
  overlayVariants,
  popupVariants: reducedPopupVariants,
  overlayTransition: instantTransition,
  popupTransition: instantTransition,
}

export function useMotionPresets() {
  return useReducedMotion() ? reducedPresets : presets
}
```

- [ ] **Step 5: Chạy test presets**

Run: `pnpm --filter @thaipham-coder/ui exec vitest run tests/motion-presets.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 6: Thêm assertion cho demo scaffold (test fail trước)**

Trong `packages/ui/tests/bin-demo.test.ts`, ngay sau `expect(manifest.scripts.dev).toBeTruthy();` thêm:

```ts
expect(manifest.dependencies.motion).toBeTruthy();
```

Run: `pnpm --filter @thaipham-coder/ui exec vitest run tests/bin-demo.test.ts`
Expected: FAIL — demo package.json chưa có `motion`.

- [ ] **Step 7: Thêm `motion` vào DEMO_PACKAGE_JSON**

Trong `packages/ui/bin/demo.ts`, object `dependencies` (sau `'@thaipham-coder/ui': 'latest'`) thêm:

```ts
motion: '^15',
```

- [ ] **Step 8: Chạy toàn bộ test + typecheck của ui**

Run: `pnpm --filter @thaipham-coder/ui test`
Expected: PASS toàn bộ.
Run: `pnpm --filter @thaipham-coder/ui typecheck`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add packages/ui/package.json packages/ui/bin/demo.ts packages/ui/tests/bin-demo.test.ts packages/ui/src/lib/motion.ts packages/ui/tests/motion-presets.test.tsx pnpm-lock.yaml
git commit -m "feat(ui): add motion peer dependency and shared presets"
```

---

### Task 2: Dialog chuyển enter/exit sang Motion

**Files:**
- Modify: `packages/ui/src/components/dialog.tsx`
- Test: `packages/ui/tests/dialog-motion.test.tsx`

**Interfaces:**
- Consumes: `useMotionPresets()` từ Task 1.
- Produces: export không đổi (`Dialog`, `DialogContent`, `DialogOverlay`, …). `Dialog` vẫn nhận `open`, `defaultOpen`, `onOpenChange` với semantics của Base UI.

- [ ] **Step 1: Viết test đang fail**

`packages/ui/tests/dialog-motion.test.tsx`:

```tsx
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const reduced = vi.hoisted(() => ({ current: true }));

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>();
  return { ...actual, useReducedMotion: () => reduced.current };
});

import { Dialog, DialogContent, DialogTitle } from '../src';

afterEach(() => {
  cleanup();
  reduced.current = true;
});

function dialog(open: boolean) {
  return (
    <Dialog open={open}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Xác nhận</DialogTitle>
      </DialogContent>
    </Dialog>
  );
}

const content = () => document.querySelector('[data-slot="dialog-content"]');

describe('Dialog với Motion', () => {
  it('mở thì hiện nội dung', () => {
    render(dialog(true));
    expect(screen.getByRole('dialog', { name: 'Xác nhận' })).toBeTruthy();
  });

  it('giữ content trong DOM trong lúc chạy exit animation', async () => {
    reduced.current = false;
    const { rerender } = render(dialog(true));
    rerender(dialog(false));
    expect(content()).not.toBeNull();
    await waitForElementToBeRemoved(content, { timeout: 3000 });
  });

  it('reduced motion: đóng là gỡ ngay', async () => {
    const { rerender } = render(dialog(true));
    rerender(dialog(false));
    await waitForElementToBeRemoved(content);
  });

  it('defaultOpen: mở sẵn và vẫn đóng được', async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Mặc định mở</DialogTitle>
          <Dialog.Close>Đóng thử</Dialog.Close>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole('dialog', { name: 'Mặc định mở' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Đóng thử' }));
    await waitForElementToBeRemoved(content);
  });

  it('nested: dialog con không làm mất dialog cha', () => {
    render(
      <Dialog open>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Cha</DialogTitle>
          <Dialog open>
            <DialogContent aria-describedby={undefined}>
              <DialogTitle>Con</DialogTitle>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole('dialog', { name: 'Cha' })).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Con' })).toBeTruthy();
  });

  it('mở lại giữa lúc exit: content không bị gỡ oan', async () => {
    reduced.current = false;
    const { rerender } = render(dialog(true));
    rerender(dialog(false));
    rerender(dialog(true));
    expect(content()).not.toBeNull();
    rerender(dialog(false));
    await waitForElementToBeRemoved(content, { timeout: 3000 });
  });
});
```

- [ ] **Step 2: Chạy test để thấy fail**

Run: `pnpm --filter @thaipham-coder/ui exec vitest run tests/dialog-motion.test.tsx`
Expected: FAIL ở test "giữ content trong DOM trong lúc chạy exit animation" và "mở lại giữa lúc exit" (hiện tại content bị gỡ đồng bộ khi `open=false`).

- [ ] **Step 3: Implement trong `packages/ui/src/components/dialog.tsx`**

Import thêm:

```tsx
import { AnimatePresence, motion } from "motion/react"
import { useMotionPresets } from "@thaipham-coder/ui/lib/motion"
```

Thêm context nội bộ (không export):

```tsx
const DialogOpenContext = React.createContext<boolean | null>(null)
```

`DialogRoot` — mirror open state để `AnimatePresence` biết khi nào exit:

- Destructure `open: openProp`, `defaultOpen = false`, `onOpenChange`, `...props`.
- `const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen)`
- `const open = openProp ?? uncontrolledOpen`
- Render `<DialogOpenContext.Provider value={open}>` bọc `<DialogPrimitive.Root open={open} onOpenChange={(nextOpen, details) => { if (openProp === undefined) setUncontrolledOpen(nextOpen); onOpenChange?.(nextOpen, details) }} {...props} />`.

`DialogOverlay`:

- `const presets = useMotionPresets()`
- Bỏ `duration-100` và các class `data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0`; giữ class layout (`fixed inset-0 isolate z-50 bg-black/10 supports-backdrop-filter:backdrop-blur-xs`).
- Thêm `render={<motion.div variants={presets.overlayVariants} initial="closed" animate="open" exit="closed" transition={presets.overlayTransition} />}`.

`DialogContent`:

- `const open = React.useContext(DialogOpenContext) ?? false`
- `const presets = useMotionPresets()`
- Bọc toàn bộ trong `<AnimatePresence>{open && (<DialogPortal keepMounted>…</DialogPortal>)}</AnimatePresence>`.
- Popup: bỏ `duration-100`, `-translate-x-1/2 -translate-y-1/2` và các class `data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95` (giữ class layout còn lại).
- Popup thêm `render={<motion.div variants={presets.popupVariants} initial="closed" animate="open" exit="closed" transition={presets.popupTransition} x="-50%" y="-50%" />}`.
- Lý do `x`/`y`: Motion ghi đè thuộc tính `transform` inline; giữ căn giữa bằng Motion thay vì class translate để không double-translate (Tailwind 4 dùng property `translate` riêng).
- Phần `showCloseButton` và children giữ nguyên.

- [ ] **Step 4: Chạy test mới**

Run: `pnpm --filter @thaipham-coder/ui exec vitest run tests/dialog-motion.test.tsx`
Expected: PASS (6 tests).

- [ ] **Step 5: Chạy lại test cũ + toàn bộ suite ui (Review Focus #1)**

Run: `pnpm --filter @thaipham-coder/ui test`
Expected: PASS toàn bộ, bao gồm `tests/controlled.test.tsx` ("Dialog: controlled open, đóng không tự đổi khi parent giữ open").

- [ ] **Step 6: Typecheck**

Run: `pnpm --filter @thaipham-coder/ui typecheck`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add packages/ui/src/components/dialog.tsx packages/ui/tests/dialog-motion.test.tsx
git commit -m "feat(ui): animate dialog enter and exit with motion"
```

---

### Task 3: Tooltip chuyển enter/exit sang Motion

**Files:**
- Modify: `packages/ui/src/components/tooltip.tsx`
- Test: `packages/ui/tests/tooltip-motion.test.tsx`

**Interfaces:**
- Consumes: `useMotionPresets()` từ Task 1.
- Produces: export không đổi (`Tooltip`, `TooltipTrigger`, `TooltipContent`, `TooltipProvider`). `Tooltip` vẫn nhận `open`, `defaultOpen`, `onOpenChange`.

- [ ] **Step 1: Viết test đang fail**

`packages/ui/tests/tooltip-motion.test.tsx`:

```tsx
// @vitest-environment jsdom
import { cleanup, render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const reduced = vi.hoisted(() => ({ current: true }));

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>();
  return { ...actual, useReducedMotion: () => reduced.current };
});

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../src';

afterEach(() => {
  cleanup();
  reduced.current = true;
});

function tooltip(open: boolean) {
  return (
    <TooltipProvider>
      <Tooltip open={open}>
        <TooltipTrigger>Hover</TooltipTrigger>
        <TooltipContent>Gợi ý</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

const content = () => document.querySelector('[data-slot="tooltip-content"]');

describe('Tooltip với Motion', () => {
  it('mở thì hiện nội dung', () => {
    render(tooltip(true));
    expect(screen.getByText('Gợi ý')).toBeTruthy();
  });

  it('giữ content trong DOM trong lúc chạy exit animation', async () => {
    reduced.current = false;
    const { rerender } = render(tooltip(true));
    rerender(tooltip(false));
    expect(content()).not.toBeNull();
    await waitForElementToBeRemoved(content, { timeout: 3000 });
  });

  it('reduced motion: đóng là gỡ ngay', async () => {
    const { rerender } = render(tooltip(true));
    rerender(tooltip(false));
    await waitForElementToBeRemoved(content);
  });
});
```

- [ ] **Step 2: Chạy test để thấy fail**

Run: `pnpm --filter @thaipham-coder/ui exec vitest run tests/tooltip-motion.test.tsx`
Expected: FAIL ở test "giữ content trong DOM trong lúc chạy exit animation" (hiện content bị gỡ đồng bộ khi `open=false`).

- [ ] **Step 3: Implement trong `packages/ui/src/components/tooltip.tsx`**

Import thêm:

```tsx
import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { useMotionPresets } from "@thaipham-coder/ui/lib/motion"
```

Thêm context nội bộ (không export):

```tsx
const TooltipOpenContext = React.createContext<boolean | null>(null)
```

`Tooltip` — cùng pattern mirror state như `DialogRoot` ở Task 2, nhưng với `TooltipPrimitive.Root.Props`:

- Destructure `open: openProp`, `defaultOpen = false`, `onOpenChange`, `...props`.
- `useState(defaultOpen)`, `open = openProp ?? uncontrolledOpen`.
- `<TooltipOpenContext.Provider value={open}>` bọc `<TooltipPrimitive.Root open={open} onOpenChange={…} {...props} />`.

`TooltipContent`:

- `const open = React.useContext(TooltipOpenContext) ?? false`
- `const presets = useMotionPresets()`
- Bọc `<AnimatePresence>{open && (<TooltipPrimitive.Portal keepMounted>…</TooltipPrimitive.Portal>)}</AnimatePresence>`.
- Popup: bỏ các class animation `data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95` và các `data-[side=*]:slide-in-from-*`; giữ class layout/origin/arrow.
- Popup thêm `render={<motion.div variants={presets.popupVariants} initial="closed" animate="open" exit="closed" transition={presets.popupTransition} />}`.
- Positioner/Arrow giữ nguyên.

- [ ] **Step 4: Chạy test mới**

Run: `pnpm --filter @thaipham-coder/ui exec vitest run tests/tooltip-motion.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 5: Chạy toàn bộ suite ui + typecheck**

Run: `pnpm --filter @thaipham-coder/ui test`
Expected: PASS toàn bộ.
Run: `pnpm --filter @thaipham-coder/ui typecheck`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add packages/ui/src/components/tooltip.tsx packages/ui/tests/tooltip-motion.test.tsx
git commit -m "feat(ui): animate tooltip enter and exit with motion"
```

---

### Task 4: Xác minh toàn monorepo + cập nhật trạng thái spec

**Files:**
- Modify: `docs/superpowers/specs/2026-12-18-base-ui-motion-design.md` (dòng trạng thái)

**Interfaces:**
- Consumes: toàn bộ thay đổi Task 1–3.
- Produces: không.

- [ ] **Step 1: Chạy pipeline đầy đủ**

Run: `pnpm turbo run lint typecheck test build`
Expected: tất cả task PASS (ui build sinh `dist` với import `motion/react` để external, không bundle).

- [ ] **Step 2: Kiểm tra web vẫn build với peer dep**

Run: `pnpm --filter web build`
Expected: PASS (Next.js build; `prebuild` build lại ui trước).

- [ ] **Step 3: Cập nhật trạng thái spec**

Trong `docs/superpowers/specs/2026-12-18-base-ui-motion-design.md`, đổi dòng trạng thái từ `Trạng thái: **chờ phê duyệt**` thành `Trạng thái: **đã triển khai pilot**`.

- [ ] **Step 4: Commit**

```bash
git add docs/superpowers/specs/2026-12-18-base-ui-motion-design.md
git commit -m "docs: mark motion pilot spec as implemented"
```
