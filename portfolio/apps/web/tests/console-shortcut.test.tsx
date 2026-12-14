import type { ReactElement } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AgentConsole, type AgentLike } from '@/components/agent-console';
import { AgentConsoleProvider } from '@/components/agent/use-agent-console';

afterEach(cleanup);

function renderConsole(
  ui: ReactElement,
  props: { agent?: AgentLike; defaultOpen?: boolean } = {},
) {
  return render(<AgentConsoleProvider {...props}>{ui}</AgentConsoleProvider>);
}

const agent = { snapshot: () => [], query: vi.fn(), act: vi.fn() };

describe('console shortcut', () => {
  it('stays closed until Ctrl+Shift+A opens it', async () => {
    renderConsole(<AgentConsole />, { agent });

    expect(screen.queryByLabelText('Lệnh')).toBeNull();

    fireEvent.keyDown(window, { key: 'A', code: 'KeyA', ctrlKey: true, shiftKey: true });

    expect(await screen.findByLabelText('Lệnh')).toBeTruthy();
  });

  it('opens with Cmd+Shift+A too', async () => {
    renderConsole(<AgentConsole />, { agent });

    fireEvent.keyDown(window, { key: 'A', code: 'KeyA', metaKey: true, shiftKey: true });

    expect(await screen.findByLabelText('Lệnh')).toBeTruthy();
  });

  it.each([
    ['Ctrl+A without Shift', { key: 'a', code: 'KeyA', ctrlKey: true }],
    ['Shift+A without Ctrl or Meta', { key: 'A', code: 'KeyA', shiftKey: true }],
  ])('stays closed with %s', (_, keys) => {
    renderConsole(<AgentConsole />, { agent });

    fireEvent.keyDown(window, keys);

    expect(screen.queryByLabelText('Lệnh')).toBeNull();
  });

  it('opens while focus is inside another input', async () => {
    renderConsole(
      <>
        <input aria-label="Ô khác" />
        <AgentConsole />
      </>,
      { agent },
    );

    const other = screen.getByLabelText('Ô khác');
    other.focus();
    fireEvent.keyDown(other, { key: 'A', code: 'KeyA', ctrlKey: true, shiftKey: true });

    expect(await screen.findByLabelText('Lệnh')).toBeTruthy();
  });

  it('opens with the floating Agent button and exposes its state', async () => {
    renderConsole(<AgentConsole />, { agent });

    const button = screen.getByRole('button', { name: 'Mở Agent console' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.className).toContain('z-40');

    fireEvent.click(button);

    expect(await screen.findByLabelText('Lệnh')).toBeTruthy();
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('closes from the sheet Close button', async () => {
    renderConsole(<AgentConsole />, { agent });

    const button = screen.getByRole('button', { name: 'Mở Agent console' });
    fireEvent.click(button);
    expect(await screen.findByLabelText('Lệnh')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    await waitFor(() => expect(screen.queryByLabelText('Lệnh')).toBeNull());
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('không phủ overlay chặn click khi sheet mở (non-modal)', async () => {
    renderConsole(<AgentConsole />, { agent });

    fireEvent.click(screen.getByRole('button', { name: 'Mở Agent console' }));
    expect(await screen.findByLabelText('Lệnh')).toBeTruthy();

    expect(document.querySelector('[data-slot="sheet-overlay"]')).toBeNull();
  });
});
