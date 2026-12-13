import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Input } from '@thaipham-coder/ui/components/input';
import { afterEach, expect, it, vi } from 'vitest';
import { AgentConsole } from '@/components/agent-console';

afterEach(cleanup);

// The console's Input is Base UI's, which reports typing through
// `onValueChange`. Base UI derives that from the native `change` event, so
// firing `change` drives the console exactly as typing does; the contract
// test at the bottom pins that mapping so this helper cannot silently stop
// reaching the parser.
function submit(value: string) {
  fireEvent.change(screen.getByLabelText('Lệnh'), { target: { value } });
  fireEvent.submit(screen.getByRole('form', { name: 'Console lệnh' }));
}

it('/snapshot hiển thị JSON từ agent', async () => {
  const agent = { snapshot: () => [{ ref: 'c1', component: 'theme' }], query: vi.fn(), act: vi.fn() };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/snapshot');
  expect(await screen.findByText(/c1/)).toBeTruthy();
});

it('/act book submit hiển thị lỗi khi bị từ chối, không treo', async () => {
  const agent = { snapshot: () => [], query: vi.fn(), act: vi.fn(async () => ({ ok: false, error: { step: 0, message: 'Refused' } })) };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/act book submit');
  expect(await screen.findByText(/Refused/)).toBeTruthy();
});

it('/query gọi agent.query với nội dung sau lệnh', async () => {
  const query = vi.fn(async () => [{ ref: 'q1', component: 'select' }]);
  const agent = { snapshot: () => [], query, act: vi.fn() };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/query giao diện');
  expect(await screen.findByText(/q1/)).toBeTruthy();
  expect(query).toHaveBeenCalledWith({ text: 'giao diện' });
});

it('/help in danh sách lệnh và /clear xóa log', async () => {
  const agent = { snapshot: () => [{ ref: 'c1' }], query: vi.fn(), act: vi.fn() };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/help');
  expect(await screen.findByText(/\/snapshot/)).toBeTruthy();
  expect(screen.getByText(/\/go home/)).toBeTruthy();
  expect(screen.getByText(/\/open github/)).toBeTruthy();
  submit('/snapshot');
  expect(await screen.findByText(/c1/)).toBeTruthy();
  submit('/clear');
  expect(screen.queryByText(/c1/)).toBeNull();
});

it('lệnh sai cú pháp hiển thị lỗi parse', async () => {
  const agent = { snapshot: () => [], query: vi.fn(), act: vi.fn() };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('không phải lệnh');
  expect(await screen.findByText(/Lệnh không hợp lệ/)).toBeTruthy();
});

it('/go blog gửi bước navigate tới site-nav', async () => {
  const act = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/go blog');
  expect(await screen.findByText(/"ok": true/)).toBeTruthy();
  expect(act).toHaveBeenCalledWith({
    steps: [{ ref: 'Dieu huong trang', action: 'navigate', args: ['/blog'] }],
  });
});

it('/open github gửi bước openExternal tới site-nav', async () => {
  const act = vi.fn(async () => ({ ok: true }));
  const agent = { snapshot: () => [], query: vi.fn(), act };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/open github');
  expect(await screen.findByText(/"ok": true/)).toBeTruthy();
  expect(act).toHaveBeenCalledWith({
    steps: [{ ref: 'Dieu huong trang', action: 'openExternal', args: ['github'] }],
  });
});

it('/go evil://x hiển thị lỗi parse và không gọi act', async () => {
  const act = vi.fn();
  const agent = { snapshot: () => [], query: vi.fn(), act };
  render(<AgentConsole agent={agent} defaultOpen />);
  submit('/go evil://x');
  expect(await screen.findByText(/Đích không hợp lệ/)).toBeTruthy();
  expect(act).not.toHaveBeenCalled();
});

it('Input chuyển native change thành onValueChange', () => {
  const onValueChange = vi.fn();
  render(<Input aria-label="probe" onValueChange={onValueChange} />);

  fireEvent.change(screen.getByLabelText('probe'), { target: { value: 'abc' } });

  expect(onValueChange.mock.calls[0]?.[0]).toBe('abc');
});
