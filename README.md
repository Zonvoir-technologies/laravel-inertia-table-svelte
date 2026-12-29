<div align="center">

# @zonvoir/inertia-table-svelte

**Svelte 5 adapter for [Zonvoir Table](https://zonvoir-table.com)**

Expressive, server-driven tables for Laravel & Inertia — built with Svelte 5 runes, featuring sorting, search, typed filters, bulk actions, exports, Kanban boards, inline editing, and full dark-mode support.

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![Svelte](https://img.shields.io/badge/svelte-v5-FF3E00?logo=svelte&logoColor=white)](https://svelte.dev)
[![Inertia.js](https://img.shields.io/badge/inertia-v2%20%7C%20v3-9553E9)](https://inertiajs.com)
[![Tailwind CSS](https://img.shields.io/badge/tailwindcss-v3.4%20%7C%20v4-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Docs](https://img.shields.io/badge/docs-zonvoir--table.com-0f172a)](https://zonvoir-table.com)

[Documentation](https://zonvoir-table.com) · [Laravel Package](https://packagist.org/packages/zonvoir/laravel-inertia-table) · [Vue Adapter](https://github.com/Zonvoir-technologies/laravel-inertia-table) · [React Adapter](https://github.com/Zonvoir-technologies/laravel-inertia-table-react) · [Report Issue](https://github.com/Zonvoir-technologies/laravel-inertia-table-svelte/issues)

</div>

---

## Features

- **Server-driven state** — Automatic URL query synchronization for pagination, sorting, search, and filters via Inertia.
- **Svelte 5 runes native** — Fine-grained reactive primitives for `useTable`, `useActions`, `useTableFilters`, and `useKanban`.
- **Typed filter UI** — Header pill bar, side panel, and slide-over drawer layouts for text, numeric, date, boolean, and set filters.
- **Columns & selection** — Column visibility toggling, sticky columns, drag-to-reorder columns, row selection, and bulk actions.
- **Exports & actions** — Row actions, custom frontend action handlers, confirmation dialogs, and export menus.
- **Kanban & inline editing** — Switch between table and board views with optimistic drag-and-drop and in-place cell/card editing (with Pro backend support).
- **Dark mode built in** — Supports `'light'`, `'dark'`, and `'system'` color modes, custom dark class names, and scoped configuration.
- **SSR-safe portals** — Floating dropdowns, tooltips, datepickers, and dialogs mounted via the built-in `portal` action.

---

## Requirements

| Dependency                      | Version                                                            |
| :------------------------------ | :----------------------------------------------------------------- |
| `svelte`                        | `^5.0.1`                                                           |
| `@inertiajs/svelte`             | `^2.0.0 \|\| ^3.0.0` (v2 tested in CI; v3 uses stubbed unit tests) |
| `tailwindcss`                   | `^3.4.0 \|\| ^4.0.0`                                               |
| `zonvoir/laravel-inertia-table` | Laravel companion package                                          |

### Icons & Content Security Policy

Built-in default icons render as inline SVG with no external network requests. If you configure custom icon names using Iconify identifiers (for example `'mdi:account'`), `@iconify/svelte` fetches them from `https://api.iconify.design`. Under a strict Content Security Policy, allow that origin in `connect-src` or pass custom Svelte icon components instead.

### Large Datasets & Selection Modes

Keep server-driven pagination modest (recommended: 10–100 rows per page; avoid rendering thousands of unvirtualized rows or kanban cards at once). Row selection currently operates on loaded rows (`'page'` mode); the `'all'` selection mode in the type definitions is not exposed by the default UI.

---

## Installation

Install the companion Laravel package via Composer:

```bash
composer require zonvoir/laravel-inertia-table
```

Install the Svelte adapter via npm:

```bash
npm install @zonvoir/inertia-table-svelte
```

---

## Tailwind CSS Setup

Because `@zonvoir/inertia-table-svelte` lives inside `node_modules`, configure Tailwind CSS to scan its files so all utility classes are included in your build.

### Tailwind CSS 4

Add `@source` to your main stylesheet (e.g. `resources/css/app.css`):

```css
@import 'tailwindcss';

@source "../../node_modules/@zonvoir/inertia-table-svelte/**/*.{js,mjs,svelte}";
```

### Tailwind CSS 3.4

Add the package path to `content` in `tailwind.config.js`:

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './resources/**/*.{blade.php,js,ts,svelte}',
    './node_modules/@zonvoir/inertia-table-svelte/**/*.{js,mjs,svelte}',
  ],
};
```

---

## Basic Usage

Render a fully interactive table with query synchronization, pagination, sorting, search, and selection using a single component:

```svelte
<script lang="ts">
  import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-svelte';

  let { users }: { users: TableResource } = $props();
</script>

<ZonvoirTable table={users} />
```

> **Tip:** `Table` and `InertiaTable` are also exported as aliases for `ZonvoirTable`.

---

## Customization

### Snippets & Slots

Prefer named snippet props for regions and per-column maps for headers and cells. The `slots` prop remains supported. Customize regions with snippet props (`renderToolbar`, `renderHeader`, `renderEmptyState`), per-column maps (`renderHeaders`, `renderCells`), or the `slots` prop (`'header(name)'`, `'cell(email)'`, `'filter(status)'`):

```svelte
<script lang="ts">
  import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-svelte';

  let { users }: { users: TableResource } = $props();
</script>

<ZonvoirTable table={users}>
  {#snippet renderToolbar({ table })}
    <div class="flex items-center justify-between p-4">
      <h3 class="text-base font-semibold">{table.name}</h3>
    </div>
  {/snippet}

  {#snippet renderHeader({ column })}
    <span class="font-bold uppercase tracking-wider">{column.label}</span>
  {/snippet}

  {#snippet renderEmptyState()}
    <div class="py-12 text-center text-gray-500">No matching users found.</div>
  {/snippet}
</ZonvoirTable>
```

### Per-Table & Scoped Configuration

Pass `config` to an individual table or wrap a subtree with `TableConfigurationProvider`:

```svelte
<script lang="ts">
  import {
    TableConfigurationProvider,
    ZonvoirTable,
    type TableResource,
  } from '@zonvoir/inertia-table-svelte';

  let { users }: { users: TableResource } = $props();
</script>

<TableConfigurationProvider config={{ darkMode: 'system' }}>
  <ZonvoirTable
    table={users}
    config={{
      labels: { rowsPerPage: 'Rows' },
      classes: { root: 'embedded-table shadow-sm' },
    }}
  />
</TableConfigurationProvider>
```

### Global Configuration (`configureTable`)

Set application-wide defaults once during startup (e.g. in `app.ts`):

```ts
import { configureTable } from '@zonvoir/inertia-table-svelte';
import SearchIcon from './icons/SearchIcon.svelte';

configureTable({
  icons: {
    search: SearchIcon,
    actions: 'app:more',
  },
  labels: {
    search: 'Find records...',
    noResults: 'No records match this view.',
    selectedRows: (count) => `${count} selected`,
  },
  classes: {
    root: 'my-table rounded border bg-panel',
    headerCell: 'my-table-head px-3 py-2 font-semibold',
    bodyCell: 'my-table-cell px-3 py-2',
    pagination: 'my-table-footer flex items-center justify-between',
  },
  darkMode: 'system', // 'light' | 'dark' | 'system' | boolean | { enabled, mode, class, attribute }
});
```

### Dark Mode

The adapter uses Tailwind's `dark:` utilities:

- **Tailwind CSS 4:** Add `@custom-variant dark (&:is(.dark *));` to your CSS.
- **Tailwind CSS 3.4:** Add `darkMode: 'class'` to `tailwind.config.js`.

Pass `darkMode: 'light' | 'dark' | 'system'` (or `true` / `false` / `{ enabled, mode, class }`) via `configureTable`, `TableConfigurationProvider`, or the `config` prop. In `'system'` mode, surfaces automatically react to `prefers-color-scheme: dark`.

### Custom Dynamic Colors

If you use custom theme colors for badges, buttons, or highlights, ensure Tailwind generates those utility classes:

**Tailwind CSS 4:**

```css
@theme {
  --color-olive-500: #8f9948;
  --color-olive-600: #707a38;
}

@source inline("{,hover:,focus-visible:,disabled:}{bg,border,text,ring}-{olive}-{50,100,200,300,400,500,600,700,800,900}");
```

**Tailwind CSS 3.4:**

```js
module.exports = {
  safelist: [
    {
      pattern: /^(bg|border|text|ring)-(olive)-(50|100|200|300|400|500|600|700|800|900)$/,
      variants: ['hover', 'focus-visible', 'disabled'],
    },
  ],
};
```

---

## Advanced Usage

### Component Bindings (`TableRef`)

Bind to `<ZonvoirTable bind:this={tableRef} ...>` to invoke table and selection methods from external UI controls:

```svelte
<script lang="ts">
  import { ZonvoirTable, type TableRef, type TableResource } from '@zonvoir/inertia-table-svelte';

  let { users }: { users: TableResource } = $props();
  let tableRef = $state<TableRef>();
</script>

<div class="mb-4 flex gap-2">
  <button type="button" onclick={() => tableRef?.setSearch('Ada')}> Find Ada </button>
  <button type="button" onclick={() => tableRef?.toggleColumn('email')}> Toggle Email </button>
</div>

<ZonvoirTable bind:this={tableRef} table={users} />
```

### Headless Runes (`useTable`, `useActions`)

Build fully custom layouts (cards, grids, or mobile lists) using the reactive runes helpers directly:

```svelte
<script lang="ts">
  import { useActions, useTable, type TableResource } from '@zonvoir/inertia-table-svelte';

  let { users }: { users: TableResource } = $props();

  const table = useTable(() => users);
  const actions = useActions(() => users);
</script>

<section>
  <input
    value={table.search}
    placeholder="Search..."
    oninput={(e) => table.setSearch((e.currentTarget as HTMLInputElement).value)}
  />

  <button type="button" onclick={() => actions.toggleItem('*')}> Toggle all rows </button>

  <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
    {#each table.rows as row (String(row.id))}
      <article class="rounded border p-4 shadow-sm">
        <strong>{String(row.name)}</strong>
        <p>{String(row.email)}</p>
      </article>
    {/each}
  </div>
</section>
```

---

## Exports Reference

| Category             | Exports                                                                                                                                                                                                                                                                                                                                                                                                 |
| :------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Main Components**  | `ZonvoirTable`, `Table` (alias), `InertiaTable` (alias), `TableConfigurationProvider`                                                                                                                                                                                                                                                                                                                   |
| **Kanban & Editing** | `KanbanBoard`, `KanbanColumn`, `KanbanCard`, `KanbanViewSwitcher`, `KanbanCardList`, `KanbanEmptyState`, `KanbanCardMovementMenu`, `EditableValue`                                                                                                                                                                                                                                                      |
| **Filters & UI**     | `TableFilterButton`, `TableFilterHeader`, `TableFilterPanel`, `TableFilterDrawer`, `ActiveFilters`, `FilterEditor`, `FilterInput`, `FilterWrapper`, `TextFilter`, `BooleanFilter`, `DateFilter`, `NumericFilter`, `SetFilter`, `CommonButton`, `CommonBadge`, `CommonSelect`, `CommonDatepicker`, `CommonDateRangePicker`, `CommonDropdown`, `CommonCheckbox`, `CommonTooltip`, `CommonAlert`, `Switch` |
| **Runes & Hooks**    | `useTable`, `useActions`, `useKanban`, `useTableFilters`, `useColumnPersistence`, `useScreenSize`, `useTableConfiguration`, `useTableDarkMode`, `useFloatingPopover`, `useFloatingPosition`, `usePageScrollLock`, `useScrollContainerLock`                                                                                                                                                              |
| **Helpers**          | `configureTable`, `provideTableConfiguration`, `resetTableConfiguration`, `resolveTableConfiguration`, `normalizeTable`, `visitUrl`, `tableClass`, `tableLabel`, `iconFor`                                                                                                                                                                                                                              |
| **Key Types**        | `TableResource`, `TableDefinition`, `TableColumn`, `TableRow`, `TableRef`, `TableProps`, `TableSlots`, `TableApi`, `UseActionsApi`, `UseKanbanReturn`, `KanbanPayload`, `TableConfiguration`, `ResolvedTableConfiguration`, `TableColorMode`, `TableDarkMode`                                                                                                                                           |

---

## Development

```bash
npm install
npm run typecheck   # svelte-check --tsconfig ./tsconfig.json
npm run lint        # eslint .
npm test            # vitest run
npm run build       # svelte-package -i src -o dist --tsconfig tsconfig.build.json
```

---

## Documentation

Full guides, interactive examples, and API references are available at **[zonvoir-table.com](https://zonvoir-table.com)**.

## License

`@zonvoir/inertia-table-svelte` is open-sourced software licensed under the [Apache License, Version 2.0](LICENSE).
