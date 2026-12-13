import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getMeetingUrl, setMeetingUrl, subscribeMeetingUrl } from '@/lib/meeting-url';

describe('meeting-url store', () => {
  beforeEach(() => {
    setMeetingUrl(null);
  });

  it('starts null', () => {
    expect(getMeetingUrl()).toBeNull();
  });

  it('updates the value and notifies subscribers', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeMeetingUrl(listener);

    setMeetingUrl('https://meet.example/x');

    expect(getMeetingUrl()).toBe('https://meet.example/x');
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('ignores non-https values', () => {
    setMeetingUrl('https://meet.example/x');

    setMeetingUrl('javascript:alert(1)');

    expect(getMeetingUrl()).toBe('https://meet.example/x');
  });

  it('stops notifying after unsubscribe', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeMeetingUrl(listener);

    unsubscribe();
    setMeetingUrl('https://meet.example/y');

    expect(listener).not.toHaveBeenCalled();
  });
});
