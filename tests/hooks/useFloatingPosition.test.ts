import { flushSync } from 'svelte';
import { render } from '@testing-library/svelte';
import type { useFloatingPosition } from '../../src/hooks/useFloatingPosition.svelte';
import FloatingPositionHarness from './FloatingPositionHarness.svelte';

describe('useFloatingPosition', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback): number => {
      return window.setTimeout(() => callback(performance.now()), 0);
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number): void => clearTimeout(id));
    vi.stubGlobal(
      'ResizeObserver',
      class ResizeObserver {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
      },
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('does not calculate positions while disabled', async () => {
    const getStyle = vi.fn(() => ({ top: '10px', left: '20px' }));
    const { component } = render(FloatingPositionHarness, {
      props: { enabled: false, getStyle },
    });
    const inst = component as unknown as { api: ReturnType<typeof useFloatingPosition> };

    await inst.api.updatePosition();
    vi.runAllTimers();

    expect(getStyle).not.toHaveBeenCalled();
    expect(inst.api.positionStyle).toEqual({});
  });

  it('calculates position style from trigger floating and viewport rectangles', async () => {
    const getStyle = vi.fn(() => ({ top: '10px', left: '20px' }));
    const { component } = render(FloatingPositionHarness, {
      props: { enabled: false, getStyle },
    });
    const inst = component as unknown as {
      api: ReturnType<typeof useFloatingPosition>;
      setEnabled: (v: boolean) => void;
      getElements: () => { triggerEl: HTMLButtonElement | null; floatingEl: HTMLDivElement | null };
    };

    const { triggerEl, floatingEl } = inst.getElements();
    triggerEl!.getBoundingClientRect = vi.fn(() => ({
      top: 1,
      right: 2,
      bottom: 3,
      left: 4,
      width: 5,
      height: 6,
      x: 4,
      y: 1,
      toJSON: () => ({}),
    }));
    floatingEl!.getBoundingClientRect = vi.fn(() => ({
      top: 7,
      right: 8,
      bottom: 9,
      left: 10,
      width: 11,
      height: 12,
      x: 10,
      y: 7,
      toJSON: () => ({}),
    }));

    inst.setEnabled(true);
    flushSync();
    await inst.api.updatePosition();
    vi.runAllTimers();

    expect(getStyle).toHaveBeenCalledWith(
      expect.objectContaining({
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      }),
    );
    expect(inst.api.positionStyle).toEqual({ top: '10px', left: '20px' });
  });

  it('adds and removes viewport listeners around positioning', () => {
    const addListener = vi.spyOn(window, 'addEventListener');
    const removeListener = vi.spyOn(window, 'removeEventListener');
    const { component } = render(FloatingPositionHarness, {
      props: { enabled: false, getStyle: () => ({}) },
    });
    const inst = component as unknown as { api: ReturnType<typeof useFloatingPosition> };

    inst.api.addPositionListeners();
    inst.api.addPositionListeners();
    inst.api.removePositionListeners();

    expect(addListener).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(addListener).toHaveBeenCalledWith('scroll', expect.any(Function), true);
    expect(removeListener).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(removeListener).toHaveBeenCalledWith('scroll', expect.any(Function), true);
  });
});
