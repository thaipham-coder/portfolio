import { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ALL_TAGS,
  ProjectFilterAgentControl,
  type ProjectFilterItem,
} from '@/agent/primitives/project-filter-control';

afterEach(cleanup);

const ITEMS: ProjectFilterItem[] = [
  { value: ALL_TAGS, label: 'Tất cả' },
  { value: 'SEO', label: 'SEO' },
  { value: 'AI', label: 'AI' },
];

describe('ProjectFilterAgentControl', () => {
  it('bọc nội dung trong group có tên, không gắn ARIA trạng thái của ui-sdk', () => {
    render(
      <ProjectFilterAgentControl value={ALL_TAGS} items={ITEMS} onValueChange={vi.fn()}>
        <button>đích</button>
      </ProjectFilterAgentControl>,
    );

    const group = screen.getByRole('group', { name: 'Lọc dự án' });
    expect(group.hasAttribute('aria-checked')).toBe(false);
    expect(group.hasAttribute('aria-expanded')).toBe(false);
    expect(group.hasAttribute('aria-pressed')).toBe(false);
  });

  it('nhận setValue từ agent và báo onValueChange với source agent', async () => {
    const agent = createAgent();
    const onValueChange = vi.fn();

    function Controlled() {
      const [value, setValue] = useState(ALL_TAGS);
      return (
        <ProjectFilterAgentControl
          value={value}
          items={ITEMS}
          onValueChange={(next, details) => {
            onValueChange(next, details);
            setValue(next);
          }}
        >
          <button>đích</button>
        </ProjectFilterAgentControl>
      );
    }

    render(<Controlled />);

    const result = await agent.act({
      steps: [{ ref: 'Lọc dự án', action: 'setValue', args: ['SEO'] }],
    });

    expect(result.error).toBeUndefined();
    expect(result.ok).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(
      'SEO',
      expect.objectContaining({ source: 'agent' }),
    );
  });

  it('clear từ agent đưa bộ lọc về Tất cả', async () => {
    const agent = createAgent();
    const onValueChange = vi.fn();

    function Controlled() {
      const [value, setValue] = useState('SEO');
      return (
        <ProjectFilterAgentControl
          value={value}
          items={ITEMS}
          onValueChange={(next, details) => {
            onValueChange(next, details);
            setValue(next);
          }}
        >
          <button>đích</button>
        </ProjectFilterAgentControl>
      );
    }

    render(<Controlled />);

    const result = await agent.act({
      steps: [{ ref: 'Lọc dự án', action: 'clear' }],
    });

    expect(result.error).toBeUndefined();
    expect(result.ok).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith(
      ALL_TAGS,
      expect.objectContaining({ source: 'agent' }),
    );
  });
});
