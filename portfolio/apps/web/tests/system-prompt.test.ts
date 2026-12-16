import { describe, expect, it } from 'vitest';
import { buildSystemPrompt } from '@/agent/model/system-prompt';
import { agentTools } from '@/agent/model/tools';
import { profile } from '@/data/profile';

describe('buildSystemPrompt', () => {
  const prompt = buildSystemPrompt();

  it('injects today and teaches refusal of UI control', () => {
    expect(prompt).toContain(new Date().toISOString().slice(0, 10));
    expect(prompt).toContain('get_availability');
    expect(prompt).toMatch(/không (thay đổi|điều khiển)|tự thao tác/);
  });

  it('mentions every read tool name', () => {
    for (const name of Object.keys(agentTools)) {
      expect(prompt).toContain(name);
    }
  });

  it('includes the profile name and only the first sentence of the bio', () => {
    expect(prompt).toContain(profile.name);
    expect(prompt).not.toContain(profile.bio);
    expect(prompt).not.toContain(profile.quote);
  });

  it('asks for brief Vietnamese answers', () => {
    expect(prompt).toContain('tiếng Việt');
  });
});
