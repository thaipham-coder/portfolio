import Link from 'next/link';
import { Container } from '@thaipham-coder/ui/components/Container';
import { EXTERNAL_LINKS, NAV_ITEMS } from '@/lib/navigation';

const linkClass =
  'text-sm text-muted-foreground transition-colors hover:text-foreground';

// Read once: the footer year must not be an unstable value during prerender.
const YEAR = new Date().getFullYear();

/** Page-mode footer: routes, external profiles, booking CTA and copyright. */
export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <Container className="flex flex-col gap-8 py-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <nav aria-label="Liên kết chân trang" className="flex flex-wrap gap-x-4 gap-y-2">
            {NAV_ITEMS.map((item) => (
              <Link key={item.href} href={item.href} className={linkClass}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a href={EXTERNAL_LINKS.github} target="_blank" rel="noreferrer" className={linkClass}>
              GitHub
            </a>
            <a href={EXTERNAL_LINKS.notion} target="_blank" rel="noreferrer" className={linkClass}>
              Notion
            </a>
            <Link
              href="/book"
              className="rounded-lg bg-foreground px-3 py-1.5 text-sm font-medium text-background transition-opacity hover:opacity-80"
            >
              Đặt lịch
            </Link>
          </div>
        </div>

        <p className="text-xs text-subtle">© {YEAR} Phạm Hồng Thái</p>
      </Container>
    </footer>
  );
}
