import { Button } from "@thaipham-coder/ui/components/button";
import { profile } from "../data/profile";
import { ProjectsSection } from "../components/projects-section";

export default function Home() {
  return (
    <div className="flex flex-col gap-20 py-16">
      <section className="flex flex-col gap-6">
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
        <div className="flex flex-wrap gap-3">
          <Button render={<a href="/experience" />} nativeButton={false}>Kinh nghiệm</Button>
          <Button render={<a href="/book" />} nativeButton={false} variant="ghost">
            Đặt lịch trò chuyện
          </Button>
        </div>
      </section>

      <ProjectsSection projects={profile.projects} />
    </div>
  );
}
