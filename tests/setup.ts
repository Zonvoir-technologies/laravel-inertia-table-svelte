import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';
import IconifyStub from './stubs/IconifyStub.svelte';

vi.mock('@iconify/svelte', () => ({
  default: IconifyStub,
}));
