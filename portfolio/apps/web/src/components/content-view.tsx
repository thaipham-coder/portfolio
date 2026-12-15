'use client';

import { useEffect, useState } from 'react';
import { SectionHeading } from '@thaipham-coder/ui/components/SectionHeading';
import type { Post } from '@thaipham-coder/blog';
import { BlogSection } from '@/components/blog-section';
import { BookingSection } from '@/components/booking-section';
import { ProjectsSection } from '@/components/projects-section';
import { PIPELINES } from '@/data/pipelines';
import type { Profile } from '@/data/profile';
import { availability } from '@/config/availability';
import { NOTION_PUBLIC_URL, REPO_URL } from '@/lib/navigation';
import { SECTIONS, type DetailKey, type SectionId } from '@/lib/sections';

export interface ContentViewProps {
  profile: Profile;
  posts: Post[];
  detailKey: DetailKey | null;
  onSectionChange: (id: SectionId) => void;
}

/**
 * The single content view: every section of the site stacked in one page.
 * Sections stay mounted while `detailKey` changes, so accordion state is the
 * only thing that moves.
 */
export function ContentView({
  profile,
  posts,
  detailKey,
  onSectionChange,
}: ContentViewProps) {
  const [openKey, setOpenKey] = useState<string | null>(detailKey);
  const [syncedDetailKey, setSyncedDetailKey] = useState<DetailKey | null>(detailKey);

  // Mirror a new detailKey into the accordion during render (the documented
  // alternative to an effect that only copies props into state), so a manual
  // close is not undone until the key changes again.
  if (detailKey !== syncedDetailKey) {
    setSyncedDetailKey(detailKey);
    if (detailKey) setOpenKey(detailKey);
  }

  // Scrollspy: report the topmost visible section. jsdom has no
  // IntersectionObserver, so the effect is a no-op there.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) onSectionChange(hit.target.id as SectionId);
      },
      { root: null, rootMargin: '-30% 0px -60% 0px' },
    );
    for (const section of SECTIONS) {
      const el = document.getElementById(section.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [onSectionChange]);

  return (
    <div className="flex flex-col gap-20 py-16">
      <section id="about" className="scroll-mt-8 flex flex-col gap-6">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">
          {profile.role}
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          {profile.name}
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {profile.bio}
        </p>
        <p className="text-sm text-muted-foreground">
          {profile.location} · {profile.timezone}
        </p>
        <blockquote className="max-w-2xl border-l-2 border-border pl-4 text-sm italic leading-relaxed text-muted-foreground">
          {profile.quote}
        </blockquote>
      </section>

      <section id="experience" className="scroll-mt-8 flex flex-col gap-10">
        <SectionHeading
          eyebrow="Kinh nghiệm"
          title="5 năm làm web, từ front-end đến vận hành"
          description="Từ website doanh nghiệp đến nền tảng thương mại điện tử: xây dựng, tối ưu hiệu suất, vận hành hạ tầng và ứng dụng AI vào quy trình."
        />

        <ol className="flex flex-col gap-6">
          {profile.experiences.map((experience) => (
            <li
              key={`${experience.company}-${experience.period}`}
              className="rounded-2xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-foreground">
                  {experience.company}
                </h2>
                <span className="text-sm text-muted-foreground">
                  {experience.period}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-primary">
                {experience.role}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {experience.description}
              </p>
            </li>
          ))}
        </ol>

        <section className="rounded-2xl border border-border bg-muted p-6">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-primary">
            Học vấn
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{profile.education}</p>
        </section>
      </section>

      <section id="projects" className="scroll-mt-8">
        <ProjectsSection
          projects={profile.projects}
          expandedSlug={
            openKey?.startsWith('project:')
              ? openKey.slice('project:'.length)
              : null
          }
          onExpand={(slug) => setOpenKey(slug ? `project:${slug}` : null)}
        />
      </section>

      <section id="blog" className="scroll-mt-8">
        <BlogSection
          posts={posts}
          expandedKey={openKey?.startsWith('post:') ? openKey : null}
          onExpand={setOpenKey}
        />
      </section>

      <section id="book" className="scroll-mt-8 flex flex-col gap-10">
        <SectionHeading
          eyebrow="Đặt lịch"
          title="Chọn giờ trò chuyện"
          description={`Mỗi ngày ${availability.startHour}:00–${availability.endHour}:00 (${availability.timezone}), khung ${availability.slotMinutes} phút. Khung giờ trống được đồng bộ trực tiếp từ Cal.com; sau khi xác nhận bạn nhận được file .ics để thêm vào lịch.`}
        />
        <BookingSection />
      </section>

      <section id="how-it-works" className="scroll-mt-8 flex flex-col gap-12">
        <SectionHeading
          eyebrow="How it works"
          title="Từ Notion đến Vercel: 4 pipeline của website này"
          description={`${profile.name} xây portfolio này như một monorepo nhỏ: source tổ chức theo workspace, nội dung từ Notion, asset trên R2 và triển khai tự động qua GitHub Actions lên Vercel.`}
        />

        <section className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-primary">
            Bốn pipeline
          </h2>
          <ol className="flex flex-col gap-6">
            {PIPELINES.map((pipeline) => (
              <li
                key={pipeline.title}
                className="rounded-2xl border border-border bg-card p-6 shadow-sm"
              >
                <h3 className="text-lg font-semibold text-foreground">
                  {pipeline.title}
                </h3>
                <pre className="mt-3 overflow-x-auto rounded-lg bg-muted px-4 py-3 text-xs text-foreground">
                  <code>{pipeline.diagram}</code>
                </pre>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {pipeline.description}
                </p>
                <p className="mt-3 text-sm text-muted-foreground">
                  <a href={pipeline.href} className="text-primary hover:underline">
                    {pipeline.linkLabel}
                  </a>
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-primary">
            Xem cách quản lý nội dung
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Blog được viết và xuất bản trong Notion, sau đó đồng bộ về repo qua
            GitHub Actions. View công khai (chỉ các bài Published):{' '}
            <a href={NOTION_PUBLIC_URL} className="text-primary hover:underline">
              {NOTION_PUBLIC_URL}
            </a>
            .
          </p>
        </section>

        <p className="text-sm text-muted-foreground">
          Toàn bộ source:{' '}
          <a href={REPO_URL} className="text-primary hover:underline">
            {REPO_URL}
          </a>
          .
        </p>
      </section>
    </div>
  );
}
