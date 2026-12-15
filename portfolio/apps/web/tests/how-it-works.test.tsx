import { describe, expect, it } from 'vitest';
import { PIPELINES } from '@/data/pipelines';

describe('pipelines', () => {
  it('has four pipelines', () => {
    expect(PIPELINES).toHaveLength(4);
  });

  it('each pipeline has a diagram and description', () => {
    for (const pipeline of PIPELINES) {
      expect(pipeline.diagram.length).toBeGreaterThan(0);
      expect(pipeline.description.length).toBeGreaterThan(0);
    }
  });
});
