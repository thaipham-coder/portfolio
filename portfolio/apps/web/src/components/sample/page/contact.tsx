'use client';

import { Button, buttonVariants } from '@thaipham-coder/ui/components/button';
import { Card } from '@thaipham-coder/ui/components/card';
import { Mark } from '@/components/agent/mark';
import { profile } from '@/data/sample/portfolio';
import { GithubIcon, HuggingFaceIcon, LinkedinIcon, XIcon } from '../brand-icons';
import { BlurFade } from '../motion';
import { SampleSection } from './section';

const SOCIALS = [
  { href: profile.links.x, label: 'X', Icon: XIcon },
  { href: profile.links.github, label: 'GitHub', Icon: GithubIcon },
  { href: profile.links.linkedin, label: 'LinkedIn', Icon: LinkedinIcon },
  { href: profile.links.huggingface, label: 'Hugging Face', Icon: HuggingFaceIcon },
];

// Read once: the footer year must not be an unstable value during prerender.
const YEAR = new Date().getFullYear();

export function SampleContactSection() {
  return (
    <SampleSection id="contact" index={6} title="Contact">
      <BlurFade inView>
        <Card className="relative gap-0 overflow-hidden rounded-3xl p-8 sm:p-10">
          <div className="dot-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_80%_80%_at_100%_0%,black,transparent_70%)]" />
          <div className="relative">
            <h3 className="text-2xl font-semibold tracking-tight">Want to chat?</h3>
            <p className="mt-2 max-w-md text-[15px] leading-6 text-muted-foreground">
              Shoot me a DM with a direct question on X and I&apos;ll respond when I can. I ignore
              solicitations.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {SOCIALS.map(({ href, label, Icon }, index) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonVariants({
                    variant: index === 0 ? 'default' : 'outline',
                    className: 'rounded-full',
                  })}
                >
                  <Icon className="size-4" /> {label}
                </a>
              ))}
            </div>
          </div>
        </Card>
      </BlurFade>
    </SampleSection>
  );
}

export function SamplePageFooter({ onAskAgent }: { onAskAgent: () => void }) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-8 text-xs text-subtle">
      <span>
        © {YEAR} {profile.name}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onClick={onAskAgent}
        className="gap-1.5 text-subtle hover:text-foreground"
      >
        <Mark className="size-3" /> Prefer to just ask? Chat with {profile.agent}
      </Button>
    </footer>
  );
}
