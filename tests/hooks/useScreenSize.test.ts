import { flushSync } from 'svelte';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  useScreenSize,
  setScreenSize,
  resetScreenSize,
  defaultBreakpoints,
} from '../../src/hooks/useScreenSize.svelte';
import { mountHook } from './runeBox.svelte';

describe('useScreenSize hook', () => {
  beforeEach(() => {
    resetScreenSize();
  });

  afterEach(() => {
    resetScreenSize();
  });

  it('provides default dimensions and default breakpoints', () => {
    const { result, unmount } = mountHook(() => useScreenSize());

    expect(result.width).toBe(window.innerWidth);
    expect(result.height).toBe(window.innerHeight);
    expect(defaultBreakpoints.sm).toBe(640);
    expect(defaultBreakpoints.md).toBe(768);
    expect(defaultBreakpoints.lg).toBe(1024);
    expect(defaultBreakpoints.xl).toBe(1280);
    expect(defaultBreakpoints['2xl']).toBe(1536);

    unmount();
  });

  it('updates reactively when screen size changes via setScreenSize', () => {
    const { result, unmount } = mountHook(() => useScreenSize());

    setScreenSize(500, 800);
    flushSync();
    expect(result.width).toBe(500);
    expect(result.height).toBe(800);
    expect(result.isMobile).toBe(true);
    expect(result.isTablet).toBe(false);
    expect(result.isDesktop).toBe(false);
    expect(result.isLargeScreen).toBe(false);
    expect(result.isSmallScreen).toBe(true);

    setScreenSize(800, 900);
    flushSync();
    expect(result.width).toBe(800);
    expect(result.isMobile).toBe(false);
    expect(result.isTablet).toBe(true);
    expect(result.isDesktop).toBe(false);
    expect(result.isLargeScreen).toBe(false);

    setScreenSize(1200, 900);
    flushSync();
    expect(result.width).toBe(1200);
    expect(result.isMobile).toBe(false);
    expect(result.isTablet).toBe(false);
    expect(result.isDesktop).toBe(true);
    expect(result.isLargeScreen).toBe(true);
    expect(result.isSmallScreen).toBe(false);

    unmount();
  });

  it('handles window resize events properly', () => {
    const { result, unmount } = mountHook(() => useScreenSize());

    window.innerWidth = 480;
    window.innerHeight = 800;
    window.dispatchEvent(new Event('resize'));
    flushSync();

    expect(result.width).toBe(480);
    expect(result.isMobile).toBe(true);

    window.innerWidth = 1440;
    window.dispatchEvent(new Event('resize'));
    flushSync();

    expect(result.width).toBe(1440);
    expect(result.isDesktop).toBe(true);
    expect(result.isXl).toBe(true);

    unmount();
  });

  it('supports custom largeScreenBreakpoint options as number or key', () => {
    setScreenSize(900);

    const defaultScreen = mountHook(() => useScreenSize());
    expect(defaultScreen.result.isLargeScreen).toBe(false);
    defaultScreen.unmount();

    const mdScreen = mountHook(() => useScreenSize({ largeScreenBreakpoint: 'md' }));
    expect(mdScreen.result.isLargeScreen).toBe(true);
    mdScreen.unmount();

    const numericScreen = mountHook(() => useScreenSize({ largeScreenBreakpoint: 850 }));
    expect(numericScreen.result.isLargeScreen).toBe(true);
    numericScreen.unmount();
  });

  it('supports breakpoint comparison helper functions', () => {
    setScreenSize(1024);
    const { result, unmount } = mountHook(() => useScreenSize());

    expect(result.greaterOrEqual('lg')).toBe(true);
    expect(result.greaterOrEqual('xl')).toBe(false);
    expect(result.greaterOrEqual(1024)).toBe(true);
    expect(result.greaterOrEqual(1025)).toBe(false);

    expect(result.smaller('xl')).toBe(true);
    expect(result.smaller('lg')).toBe(false);

    expect(result.between('md', 'xl')).toBe(true);
    expect(result.between('sm', 'md')).toBe(false);

    unmount();
  });
});
