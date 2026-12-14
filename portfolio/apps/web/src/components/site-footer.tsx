'use client';

import { Button } from '@thaipham-coder/ui/components/button';
import { Container } from '@thaipham-coder/ui/components/Container';

// Read once: the footer year must not be an unstable value during prerender.
const YEAR = new Date().getFullYear();

/** Slim page-mode footer: copyright plus a shortcut into the agent console. */
export function SiteFooter({ onAskAgent }: { onAskAgent: () => void }) {
  return (
    <footer className="border-t border-border">
      <Container className="flex flex-wrap items-center justify-between gap-3 py-8 text-xs text-subtle">
        <span>© {YEAR} Phạm Hồng Thái</span>
        <Button
          variant="link"
          size="sm"
          className="h-auto p-0 text-xs text-subtle hover:text-foreground"
          onClick={onAskAgent}
        >
          Thích hỏi trực tiếp? Chat với agent
        </Button>
      </Container>
    </footer>
  );
}
