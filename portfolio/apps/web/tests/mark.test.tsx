import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Mark } from '@/components/agent/mark';

afterEach(cleanup);

it.each(['idle', 'thinking', 'writing', 'stopped'] as const)('render state %s với nhãn a11y', (state) => {
  const { getByRole } = render(<Mark state={state} />);
  const mark = getByRole('img', { name: `Trợ lý ${state}` });
  expect(mark.getAttribute('data-state')).toBe(state);
});
