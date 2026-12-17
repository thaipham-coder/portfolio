'use client';

import { motion } from 'motion/react';
import { Button, buttonVariants } from '@thaipham-coder/ui/components/button';
import { Mark } from '@/components/agent/mark';
import { profile } from '@/data/sample/portfolio';
import { GithubIcon, HuggingFaceIcon, LinkedinIcon, XIcon } from '../brand-icons';
import { BlurFade, TextReveal } from '../motion';

/** `[[id|label]]` → label, without the glossary popovers the sample has. */
function renderBio(text: string) {
  return text.split(/(\[\[[^\]|]+\|[^\]]+\]\])/g).map((chunk, index) => {
    const match = /^\[\[[^\]|]+\|([^\]]+)\]\]$/.exec(chunk);
    if (!match) return chunk;
    return (
      <span key={index} className="underline decoration-border-strong underline-offset-4">
        {match[1]}
      </span>
    );
  });
}

const SOCIALS = [
  { href: profile.links.github, label: 'GitHub', Icon: GithubIcon },
  { href: profile.links.x, label: 'X', Icon: XIcon },
  { href: profile.links.linkedin, label: 'LinkedIn', Icon: LinkedinIcon },
  { href: profile.links.huggingface, label: 'Hugging Face', Icon: HuggingFaceIcon },
];

/** The sample's hero: greeting, role line, avatar, bio and the ask/social row. */
export function SampleHero({ onAskAgent }: { onAskAgent: () => void }) {
  return (
    <header id="about" className="scroll-mt-8 pt-16 pb-6 sm:pt-24">
      <div className="flex flex-col-reverse gap-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            <TextReveal text={`Hi, I'm ${profile.firstName}`} />
            <motion.span
              className="ml-2 inline-block origin-[70%_70%]"
              initial={{ rotate: 0, opacity: 0 }}
              animate={{ rotate: [0, 18, -8, 18, 0], opacity: 1 }}
              transition={{ delay: 0.5, duration: 1.2 }}
            >
              👋
            </motion.span>
          </h1>
          <BlurFade delay={0.25}>
            <p className="mt-3 text-lg text-muted-foreground" aria-label={profile.role}>
              {profile.roles.map((role, index) => (
                <span key={role} aria-hidden>
                  <span className="whitespace-nowrap">
                    {role}
                    {index < profile.roles.length - 1 && (
                      <span className="mx-2 text-subtle">·</span>
                    )}
                  </span>
                  {index < profile.roles.length - 1 && <wbr />}
                </span>
              ))}
            </p>
          </BlurFade>
        </div>
        <BlurFade delay={0.1}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={profile.avatar}
            alt={profile.name}
            className="size-24 rounded-full object-cover ring-1 ring-border sm:size-28"
          />
        </BlurFade>
      </div>

      <BlurFade delay={0.35}>
        <p className="mt-8 max-w-2xl text-[15px] leading-7 text-foreground/80">
          {renderBio(profile.bio)}
        </p>
      </BlurFade>

      <BlurFade delay={0.45} className="mt-8 flex flex-wrap items-center gap-2">
        <Button onClick={onAskAgent} className="group rounded-full">
          <Mark className="size-4 transition-transform duration-500 group-hover:-translate-y-px" />
          Ask {profile.agent}, my agent
        </Button>
        <div className="ml-1 flex items-center gap-1">
          {SOCIALS.map(({ href, label, Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              className={buttonVariants({
                variant: 'ghost',
                size: 'icon',
                className: 'rounded-full text-muted-foreground hover:text-foreground',
              })}
            >
              <Icon className="size-4" />
            </a>
          ))}
        </div>
      </BlurFade>
    </header>
  );
}
