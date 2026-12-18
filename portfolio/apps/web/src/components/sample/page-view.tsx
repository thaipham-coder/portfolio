'use client';

import { useEffect, useRef } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import type { Post } from '@thaipham-coder/blog';
import { SITE_SECTIONS, type SiteSectionId } from '@/data/site';
import { SampleBlogSection } from './page/blog';
import { SampleContactSection, SamplePageFooter } from './page/contact';
import { SampleEducationSection } from './page/education';
import { SampleExperienceSection } from './page/experience';
import { SampleHero } from './page/hero';
import { SampleProjectsSection } from './page/projects';
import { SampleResearchSection } from './page/research';
import { SampleSkillsSection } from './page/skills';

/**
 * The site's page view: one scrollable document with a reading progress bar,
 * a scrollspy that feeds the sidebar, and every section stacked in order.
 */
export function SamplePageView({
  posts,
  onSectionChange,
  onAskAgent,
  onOpenBooking,
}: {
  posts: Post[];
  onSectionChange: (id: SiteSectionId) => void;
  onAskAgent: () => void;
  onOpenBooking: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: scrollRef });
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30, mass: 0.3 });

  // scrollspy -> sidebar; jsdom has no IntersectionObserver
  useEffect(() => {
    const root = scrollRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) onSectionChange(hit.target.id as SiteSectionId);
      },
      { root, rootMargin: '-30% 0px -60% 0px' },
    );
    for (const section of SITE_SECTIONS) {
      const el = document.getElementById(section.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [onSectionChange]);

  return (
    <div className="relative h-full">
      <motion.div
        data-sample-progress
        style={{ scaleX: progress }}
        className="absolute inset-x-0 top-0 z-20 h-[2px] origin-left bg-foreground"
      />

      <div ref={scrollRef} data-sample-scroll className="scroll-thin h-full overflow-y-auto">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <SampleHero onAskAgent={onAskAgent} />

          <SampleExperienceSection />
          <SampleProjectsSection onAskAgent={onAskAgent} />
          <SampleBlogSection posts={posts} />
          <SampleResearchSection />
          <SampleEducationSection />
          <SampleSkillsSection />
          <SampleContactSection onOpenBooking={onOpenBooking} />

          <SamplePageFooter onAskAgent={onAskAgent} />
        </div>
      </div>
    </div>
  );
}
