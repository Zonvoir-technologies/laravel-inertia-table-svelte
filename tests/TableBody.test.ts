import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import { installTableTestHooks, makeTableColumn } from './tableTestUtils';
import TableSubcomponentHost from './TableSubcomponentHost.svelte';

installTableTestHooks();

describe('TableBody', () => {
  it('renders serial values and emits the clicked column', () => {
    const onCellClick = vi.fn();
    const onRowClick = vi.fn();

    const { container } = render(TableSubcomponentHost, {
      props: {
        mode: 'table-body',
        bodyProps: {
          columns: [
            makeTableColumn({ attribute: 'serial', label: '#', type: 'serial-number' }),
            makeTableColumn({ attribute: 'name', label: 'Name' }),
          ],
          rows: [{ id: 1, name: 'Ada' }],
          stickyOffsets: {},
          stickySides: {},
          rowNumberStart: 4,
          hasCellClickListener: true,
          onCellClick,
          onRowClick,
        },
      },
    });

    expect(container.textContent).toContain('4');
    fireEvent.click(container.querySelector('[data-column="name"]')!);

    expect(onCellClick).toHaveBeenCalledWith(
      expect.objectContaining({
        value: 'Ada',
        column: expect.objectContaining({ attribute: 'name' }),
      }),
    );
    expect(onRowClick).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, name: 'Ada' }),
      expect.objectContaining({ attribute: 'name' }),
      expect.anything(),
    );
  });
});
