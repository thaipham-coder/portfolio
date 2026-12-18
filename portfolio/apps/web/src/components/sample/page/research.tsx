'use client';

import { SampleComingSoon } from './coming-soon';
import { SampleSection } from './section';

export function SampleResearchSection() {
  return (
    <SampleSection id="research" index={4} title="Nghiên cứu">
      <SampleComingSoon />
    </SampleSection>
  );
}
