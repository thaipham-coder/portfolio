'use client';

import { Badge } from '@thaipham-coder/ui/components/badge';
import { skills } from '@/data/sample/portfolio';
import { BlurFade } from '../motion';
import { SampleSection } from './section';

export function SampleSkillsSection() {
  return (
    <SampleSection id="skills" index={5} title="Skills">
      <div className="space-y-6">
        {Object.entries(skills).map(([group, list], groupIndex) => (
          <div key={group}>
            <BlurFade inView delay={groupIndex * 0.05}>
              <p className="mb-2.5 text-xs font-medium text-subtle">{group}</p>
            </BlurFade>
            <div className="flex flex-wrap gap-2">
              {list.map((skill, index) => (
                <BlurFade
                  key={skill}
                  inView
                  delay={index * 0.035}
                  className="inline-flex"
                >
                  <Badge variant="outline" className="px-3 py-1.5 text-sm">
                    {skill}
                  </Badge>
                </BlurFade>
              ))}
            </div>
          </div>
        ))}
      </div>
    </SampleSection>
  );
}
