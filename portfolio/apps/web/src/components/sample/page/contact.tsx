'use client';

import { useState } from 'react';
import { CalendarDays, QrCode } from 'lucide-react';
import { Button, buttonVariants } from '@thaipham-coder/ui/components/button';
import { Card } from '@thaipham-coder/ui/components/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@thaipham-coder/ui/components/dialog';
import { Mark } from '@/components/agent/mark';
import { profile } from '@/data/profile';
import { SITE, type SocialIcon } from '@/data/site';
import { FacebookIcon, GithubIcon, LinkedinIcon, XIcon } from '../brand-icons';
import { BlurFade } from '../motion';
import { SampleSection } from './section';

const SOCIAL_ICONS: Record<SocialIcon, typeof GithubIcon> = {
  github: GithubIcon,
  x: XIcon,
  linkedin: LinkedinIcon,
  facebook: FacebookIcon,
};

// Read once: the footer year must not be an unstable value during prerender.
const YEAR = new Date().getFullYear();

export function SampleContactSection({ onOpenBooking }: { onOpenBooking: () => void }) {
  const [zaloOpen, setZaloOpen] = useState(false);

  return (
    <SampleSection id="contact" index={7} title="Liên hệ">
      <BlurFade inView>
        <Card className="relative gap-0 overflow-hidden rounded-3xl p-8 sm:p-10">
          <div className="dot-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_80%_80%_at_100%_0%,black,transparent_70%)]" />
          <div className="relative">
            <h3 className="text-2xl font-semibold tracking-tight">Muốn trò chuyện?</h3>
            <p className="mt-2 max-w-md text-[15px] leading-6 text-muted-foreground">
              Nhắn mình một câu hỏi trực tiếp trên X hoặc Facebook, mình sẽ trả lời khi có
              thể.
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              {profile.location} · {profile.timezone}
            </p>
            <blockquote className="mt-4 max-w-lg border-l-2 border-border pl-4 text-sm leading-relaxed text-muted-foreground italic">
              {profile.quote}
            </blockquote>
            <div className="mt-6 flex flex-wrap gap-2">
              {SITE.socials.map(({ href, label, icon }, index) => {
                const Icon = SOCIAL_ICONS[icon];
                return (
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
                );
              })}
              <Button
                type="button"
                variant="outline"
                onClick={() => setZaloOpen(true)}
                className="rounded-full"
              >
                <QrCode className="size-4" /> Zalo
              </Button>
              <Button type="button" variant="outline" onClick={onOpenBooking} className="rounded-full">
                <CalendarDays className="size-4" /> Đặt lịch trò chuyện
              </Button>
            </div>
          </div>
        </Card>
      </BlurFade>
      <Dialog open={zaloOpen} onOpenChange={setZaloOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Liên hệ qua Zalo</DialogTitle>
            <DialogDescription>
              Quét mã bằng ứng dụng Zalo để kết bạn với {profile.name}.
            </DialogDescription>
          </DialogHeader>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={SITE.zaloQr.src}
            alt={`Mã QR Zalo của ${profile.name}`}
            width={SITE.zaloQr.width}
            height={SITE.zaloQr.height}
            className="mx-auto h-auto max-h-[62vh] w-auto max-w-full rounded-lg ring-1 ring-border"
          />
        </DialogContent>
      </Dialog>
    </SampleSection>
  );
}

export function SamplePageFooter({ onAskAgent }: { onAskAgent: () => void }) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-8 text-xs text-subtle">
      <span>© {YEAR} Phạm Hồng Thái</span>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onClick={onAskAgent}
        className="gap-1.5 text-subtle hover:text-foreground"
      >
        <span aria-hidden>
          <Mark className="size-3" />
        </span>
        Thích hỏi trực tiếp? Chat với trợ lý
      </Button>
    </footer>
  );
}
