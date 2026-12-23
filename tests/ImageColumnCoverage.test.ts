import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { makeTableColumn as createColumn } from './tableTestUtils';
import ColumnHost from './ColumnHost.svelte';

describe('ImageColumn', () => {
  it('renders single image from image column value and optional content', () => {
    const column = createColumn({ attribute: 'avatar', type: 'image' });
    const { container } = render(ColumnHost, {
      props: {
        mode: 'image',
        content: 'Alice',
        imageProps: { column, row: { id: 1, avatar: '/img/a.png' }, showContent: true },
      },
    });

    const img = container.querySelector('[data-test="table-image"]') as HTMLImageElement;
    expect(img).toHaveAttribute('src', '/img/a.png');
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });

  it('renders multiple images with limit overflow badge, end position, and custom dimensions', () => {
    const column = createColumn({ attribute: 'name' });
    const { container } = render(ColumnHost, {
      props: {
        mode: 'image',
        content: 'Gallery',
        imageProps: {
          column,
          row: { id: 1, name: 'Gallery' },
          showContent: true,
          image: {
            url: null,
            urls: ['/1.png', '/2.png', '/3.png', ''],
            icon: null,
            size: 'large',
            width: 44,
            height: 32,
            rounded: true,
            position: 'end',
            class: 'ring-1',
            alt: 'Photo',
            title: 'Gallery photo',
            limit: 2,
          },
        },
      },
    });

    const wrapper = container.querySelector('[data-test="table-image-wrapper"]');
    expect(wrapper?.className).toContain('flex-row-reverse');
    const imgs = container.querySelectorAll('[data-test="table-image"]');
    expect(imgs).toHaveLength(2);
    expect((imgs[0] as HTMLImageElement).style.width).toBe('44px');
    expect((imgs[0] as HTMLImageElement).style.height).toBe('32px');
    expect(container.querySelector('[data-test="table-image-overflow"]')).toHaveTextContent('+1');
  });

  it('renders icon fallback or plain children when no image is present', () => {
    const column = createColumn({ attribute: 'avatar', type: 'image' });
    const { container, rerender } = render(ColumnHost, {
      props: {
        mode: 'image',
        imageProps: {
          column,
          row: { id: 1, avatar: '' },
          image: {
            url: null,
            urls: [],
            icon: 'heroicons:user',
            size: 'small',
            width: null,
            height: null,
            rounded: true,
            position: 'start',
            class: '',
            alt: '',
            title: 'User icon',
            limit: null,
          },
        },
      },
    });

    const iconWrap = container.querySelector('[data-test="table-image-icon"]');
    expect(iconWrap).toHaveAttribute('data-icon', 'heroicons:user');

    rerender({
      mode: 'image',
      content: 'No Avatar',
      imageProps: { column, row: { id: 1, avatar: '' }, showContent: true },
    });
    expect(screen.getByText('No Avatar')).toBeInTheDocument();
  });
});
