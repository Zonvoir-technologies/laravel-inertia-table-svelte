import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import type { ScrollContainerLock } from '../../src/hooks/useScrollContainerLock.svelte';
import ScrollContainerLockHarness from './ScrollContainerLockHarness.svelte';

describe('useScrollContainerLock', () => {
  it('locks only the nearest configured container and restores its styles', () => {
    const { container, component } = render(ScrollContainerLockHarness);
    const lane = container.querySelector('.scroll-lane') as HTMLElement;
    const lock = (component as unknown as { scrollLock: ScrollContainerLock }).scrollLock;

    lock.lock();

    expect(lane.style.overflowY).toBe('hidden');
    expect(lane.style.overscrollBehaviorY).toBe('contain');
    expect(lane.style.scrollbarGutter).toBe('stable');

    const wheel = new WheelEvent('wheel', { cancelable: true });
    lane.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);

    lock.unlock();

    expect(lane.style.overflowY).toBe('auto');
    expect(lane.style.overscrollBehaviorY).toBe('auto');
    expect(lane.style.scrollbarGutter).toBe('');
  });
});
