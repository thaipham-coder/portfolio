'use client';

// Projects section of the sample page: a looping carousel that stays one row
// tall. Ported from the sample repo's classic/projects-section.tsx, rebuilt on
// shadcn Card/Badge/Button. It moves on by itself every few seconds and holds
// still while the pointer or keyboard focus is on it, while it's off screen or
// the tab is hidden, and for visitors who prefer reduced motion.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';import { flushSync } from 'react-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge } from '@thaipham-coder/ui/components/badge';
import { Button } from '@thaipham-coder/ui/components/button';
import { Card } from '@thaipham-coder/ui/components/card';
import { cn } from '@thaipham-coder/ui/lib/utils';
import { Mark } from '@/components/agent/mark';
import { profile, projects, type SampleProject } from '@/data/sample/portfolio';
import { BlurFade } from '../motion';
import { SampleSection } from './section';

const GAP = 16; // px between cards (gap-4)
const INTERVAL = 3500; // ms before it moves on by itself
const SLIDE = 650; // ms a step takes
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

const mod = (a: number, n: number) => ((a % n) + n) % n;

function useMedia(query: string, serverValue: boolean) {
  return useSyncExternalStore(
    (onChange) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', onChange);
      return () => m.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

function ProjectImage({ project, className }: { project: SampleProject; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={cn('relative overflow-hidden bg-muted', className)}>
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={project.image}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="dot-grid grid size-full place-items-center [mask-image:none]">
          <span className="text-2xl font-semibold tracking-tight text-subtle">{project.name}</span>
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project, onAskAgent }: { project: SampleProject; onAskAgent: () => void }) {
  return (
    <Card className="group relative flex h-full flex-col gap-0 overflow-hidden rounded-2xl p-0 transition-[border-color,box-shadow] duration-300 hover:border-border-strong hover:shadow-[0_16px_40px_-24px_rgba(0,0,0,0.35)]">
      <ProjectImage project={project} className="aspect-[16/9] border-b border-border" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="truncate font-medium">{project.name}</h3>
          <span className="shrink-0 text-xs text-subtle">{project.period}</span>
        </div>
        {/* fixed heights, so the row doesn't change height as different cards come round */}
        <p className="mt-1.5 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted-foreground">
          {project.summary}
        </p>
        <div className="mt-4 h-[22px] overflow-hidden">
          <div className="flex flex-wrap gap-1">
            {project.tags.map((tag) => (
              <Badge key={tag} variant="outline" className="text-[11px]">
                {tag}
              </Badge>
            ))}
          </div>
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {project.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-medium text-foreground/75 transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={onAskAgent}
            className="shrink-0 rounded-full opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
          >
            <Mark className="size-3" /> Ask {profile.agent}
          </Button>
        </div>
      </div>
    </Card>
  );
}

const cardWidth = 'w-full shrink-0 sm:w-[calc((100%-16px)/2)]';

export function SampleProjectsSection({ onAskAgent }: { onAskAgent: () => void }) {
  const n = projects.length;
  const wide = useMedia('(min-width: 640px)', true);
  const reduceMotion = useMedia('(prefers-reduced-motion: reduce)', false);
  const perView = wide ? 2 : 1;
  const loops = n > 2; // two or fewer always fit, so they just sit side by side

  const [pos, setPos] = useState(0); // first visible card; counts up/down forever
  const track = useRef<HTMLDivElement>(null);
  const moving = useRef(false);

  // what holds the carousel still
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // jsdom has no IntersectionObserver: treat the section as on screen there.
  const [onScreen, setOnScreen] = useState(() => typeof IntersectionObserver === 'undefined');
  const [tabVisible, setTabVisible] = useState(true);
  const paused = hovered || focused || !onScreen || !tabVisible || reduceMotion;

  const go = useCallback(
    async (dir: 1 | -1) => {
      const el = track.current;
      const first = el?.firstElementChild as HTMLElement | null;
      if (!el || !first || moving.current) return;
      moving.current = true;
      const step = first.offsetWidth + GAP;
      // jsdom has no Element.animate: skip the slide there, the position still moves.
      const slide = (from: number, to: number) => {
        if (typeof el.animate !== 'function') return Promise.resolve();
        return el.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], {
          duration: reduceMotion ? 0 : SLIDE,
          easing: EASE,
        }).finished;
      };
      try {
        if (dir === 1) {
          el.style.transform = `translateX(${-step}px)`; // where the slide ends, so nothing jumps after it
          await slide(0, -step);
          flushSync(() => setPos((p) => p + 1));
          el.style.transform = '';
        } else {
          flushSync(() => setPos((p) => p - 1)); // the previous card is now first, just off to the left
          el.style.transform = '';
          await slide(-step, 0);
        }
      } finally {
        moving.current = false;
      }
    },
    [reduceMotion],
  );

  // Moves on by itself. A pause keeps the time already waited, so the wait picks
  // up where it left off; every step starts a fresh wait.
  const waited = useRef(0);
  useEffect(() => {
    waited.current = 0;
  }, [pos]);
  useEffect(() => {
    if (!loops || paused) return;
    const since = performance.now();
    const timer = setTimeout(() => go(1), Math.max(0, INTERVAL - waited.current));
    return () => {
      clearTimeout(timer);
      waited.current += performance.now() - since;
    };
  }, [loops, paused, pos, go]);

  const section = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let io: IntersectionObserver | undefined;
    // on screen = at least 40% visible
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(([entry]) => setOnScreen(entry.intersectionRatio >= 0.4), {
        threshold: [0, 0.4],
      });
      io.observe(el);
    }
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // swipe on touch screens
  const touchX = useRef<number | null>(null);

  const content = !loops ? (
    <div className="grid gap-4 sm:grid-cols-2">
      {projects.map((project, index) => (
        <BlurFade inView delay={index * 0.08} key={project.slug}>
          <ProjectCard project={project} onAskAgent={onAskAgent} />
        </BlurFade>
      ))}
    </div>
  ) : (
    <BlurFade inView>
      <div
        ref={section}
        role="region"
        aria-roledescription="carousel"
        aria-label="Projects"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={(e) => setFocused(e.target.matches(':focus-visible'))}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(1);
          if (e.key === 'ArrowLeft') go(-1);
        }}
      >
        <div
          className="-mx-4 -mt-2 -mb-8 touch-pan-y overflow-hidden px-4 pt-2 pb-8"
          onPointerDown={(e) => {
            if (e.pointerType !== 'mouse') touchX.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (touchX.current === null) return;
            const dx = e.clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          }}
          onPointerCancel={() => (touchX.current = null)}
        >
          <div ref={track} className="flex gap-4 will-change-transform">
            {Array.from({ length: 3 }, (_, i) => pos + i).map((k, i) => {
              const project = projects[mod(k, n)];
              const offScreen = i >= perView;
              return (
                <div
                  key={k}
                  className={cn(cardWidth, 'flex')}
                  aria-hidden={offScreen || undefined}
                  inert={offScreen}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${mod(k, n) + 1} of ${n}`}
                >
                  <div className="w-full">
                    <ProjectCard project={project} onAskAgent={onAskAgent} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5" aria-hidden>
            {projects.map((project, i) => (
              <span
                key={project.slug}
                className={cn(
                  'h-1.5 rounded-full bg-border transition-[width,background-color] duration-500 ease-out',
                  i === mod(pos, n) ? 'w-6 bg-foreground/70' : 'w-1.5',
                )}
              />
            ))}
          </div>
          <span className="sr-only" aria-live="polite">
            {`Showing ${projects[mod(pos, n)].name}${perView > 1 ? ` and ${projects[mod(pos + 1, n)].name}` : ''}, ${mod(pos, n) + 1} of ${n}`}
          </span>
          <div className="flex gap-1">
            <Button type="button" variant="outline" size="icon-sm" aria-label="Previous project" onClick={() => go(-1)} className="rounded-full">
              <ChevronLeft />
            </Button>
            <Button type="button" variant="outline" size="icon-sm" aria-label="Next project" onClick={() => go(1)} className="rounded-full">
              <ChevronRight />
            </Button>
          </div>
        </div>
      </div>
    </BlurFade>
  );

  return (
    <SampleSection id="projects" index={2} title="Projects">
      {content}
    </SampleSection>
  );
}
