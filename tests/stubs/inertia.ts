import { vi } from 'vitest';

export const router = {
  visit: vi.fn((_url: unknown, options?: { onStart?: () => void }) => options?.onStart?.()),
  reload: vi.fn(),
  replace: vi.fn((options?: { onFinish?: () => void }) => options?.onFinish?.()),
};
