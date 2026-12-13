# Đóng góp vào `@thaipham-coder/ui`

Hướng dẫn ngắn để thêm hoặc sửa component trong design system dùng chung của monorepo.

## Cấu trúc package

```
packages/ui/
├── components.json        # cấu hình shadcn của package (style base-nova)
├── package.json           # exports + dependencies
├── src/
│   ├── components/        # component shadcn (kebab-case) và component app (PascalCase)
│   ├── lib/utils.ts       # cn()
│   ├── styles/globals.css  # Tailwind v4 entry + token sáng/tối
│   └── index.ts           # barrel gốc (dùng cho bản publish)
├── tests/                 # vitest
└── bin/demo.ts            # CLI `ui-demo`
```

`package.json` có hai kiểu export:

- `"."` trỏ vào `dist/` — dành cho consumer đã publish.
- `./components/*`, `./lib/*`, `./hooks/*`, `./globals.css` trỏ thẳng vào source — dành cho monorepo, để Next/Turbopack transpile.

Trong monorepo hãy import theo subpath:

```ts
import { Select } from "@thaipham-coder/ui/components/select";
import { cn } from "@thaipham-coder/ui/lib/utils";
```

Không import từ root `@thaipham-coder/ui` trong `apps/web`: root là `dist`, chỉ đúng cho bản publish.

## Thêm component bằng shadcn CLI

Chạy từ `apps/web` để CLI đọc `apps/web/components.json` (alias `ui` trỏ vào package):

```powershell
cd apps/web
pnpm dlx shadcn@latest add <component> -y
```

CLI ghi file vào `packages/ui/src/components/`. Sau khi generate:

1. Sửa import `cn` nếu CLI ghi sai (từng ghi `from "cn"`) thành `@thaipham-coder/ui/lib/utils`.
2. Giữ self-reference dạng `@thaipham-coder/ui/components/...`; `scripts/rewrite-dist-imports.mjs` sẽ đổi thành import tương đối khi build.
3. Thêm dependency thật vào `packages/ui/package.json` (không phải `apps/web`), rồi `pnpm install`.
4. Không tạo `tailwind.config.*`: Tailwind v4 dùng CSS-first trong `src/styles/globals.css`.
5. Export component trong `src/index.ts` (xem cuối file).

## Controlled props

Component Base UI nhận state qua root. **Đọc `.d.ts` đã cài** (`node_modules/@base-ui/react/<component>/`) trước khi viết test; đừng đoán chữ ký callback.

| Component | Controlled prop | Callback |
|---|---|---|
| `Input` | `value` | `onValueChange(value: string, eventDetails)` |
| `Select` | `value` (có thể `null`) | `onValueChange(value, eventDetails)` |
| `Tabs` | `value` | `onValueChange(value, eventDetails)` |
| `Switch` | `checked` | `onCheckedChange(checked: boolean, eventDetails)` |
| `Dialog` / `AlertDialog` | `open` | `onOpenChange(open: boolean, eventDetails)` |
| `Textarea` | `value` (native) | `onChange(event)` |

Quy ước:

- Component của package là controlled hoàn toàn: nhận `value`/`checked`/`open` từ cha, không tự giữ state. Không truyền thì Base UI chạy uncontrolled theo mặc định của nó.
- Callback nhận thêm `eventDetails` (có `reason`), nên test assert `(v, expect.anything())`, không phải `(v, event)`.
- Parent giữ state là nguồn sự thật duy nhất: callback chỉ báo, không tự ghi đè giá trị đang hiển thị.

## `"use client"`

- Chỉ thêm khi file thực sự dùng client feature: hook React, event handler, portal/state của Base UI.
- Đặt ở dòng đầu tiên, trước mọi import.
- Component thuần render (`Container`, `SectionHeading`, `ProjectCard`) không cần directive.
- `apps/web` import source thẳng, nên directive là ranh giới RSC thật của Next.

## ARIA

Base UI đã sở hữu ARIA của từng part (trigger, listbox, dialog…). Không tự thêm `role`, `aria-expanded`, `aria-checked`… vào wrapper hay part của Base UI; nếu cần tên cho control, truyền `aria-label` từ nơi dùng. Với wrapper không có Base UI, dùng semantic HTML gốc (`label`, `fieldset`, `legend`) trước.

## Không phụ thuộc `@ui-sdk`

`packages/ui` là design system thuần, không được import hay khai báo `@ui-sdk/*` ở bất kỳ dependency field nào. Agent bridge (`@ui-sdk/*`) chỉ sống trong `apps/web/src/agent`. `tests/constraints.test.ts` chặn vi phạm này.

## Test & build

```powershell
pnpm --filter @thaipham-coder/ui test       # vitest run (jsdom cho component test)
pnpm --filter @thaipham-coder/ui typecheck
pnpm --filter @thaipham-coder/ui build       # tsc + rewrite import trong dist
pnpm turbo run lint typecheck test build     # toàn monorepo (đúng lệnh CI)
```

Test nằm ở `packages/ui/tests/`. Với component controlled, thêm case vào `controlled.test.tsx`; component thuần render HTML tĩnh thì thêm vào `ui.test.tsx`.

## Thêm component vào `index.ts`

`src/index.ts` là barrel gốc cho bản publish. Export đầy đủ component và type đi kèm, giữ import có đuôi `.js`:

```ts
export { Switch } from './components/switch.js';
export type { SomeProps } from './components/some.js';
```

- Giữ thứ tự theo tên file (alphabet) như hiện tại.
- Export cả variant helper (`buttonVariants`, `badgeVariants`…) và type props nếu component tự định nghĩa.
- Không export trùng tên. `apps/web` vẫn nên dùng subpath source thay vì barrel.
