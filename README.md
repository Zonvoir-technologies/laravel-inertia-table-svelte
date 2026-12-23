# @zonvoir/inertia-table-svelte

Svelte 5 adapter package for [Zonvoir Table](https://zonvoir-table.com).

Zonvoir Table is an expressive Laravel and Inertia table system that tightly integrates backend query orchestration with frontend presentation. This package provides the Svelte 5 component, reactive runes hooks, Kanban board, inline cell editing, and styling utilities.

- **Documentation**: [https://zonvoir-table.com](https://zonvoir-table.com)
- **Laravel Companion Package**: [`zonvoir/laravel-inertia-table`](https://packagist.org/packages/zonvoir/laravel-inertia-table)

---

## Installation

Install the companion Laravel package via Composer:

```bash
composer require zonvoir/laravel-inertia-table
```

Install the Svelte adapter package via npm:

```bash
npm install @zonvoir/inertia-table-svelte
```

### Peer Dependencies

- `svelte` `^5.0.0`
- `@inertiajs/svelte` `^2.0.0 || ^3.0.0`
- `tailwindcss` `^3.4.0 || ^4.0.0` (recommended for styling)

---

## Setup

### 1. Tailwind CSS v4 Source Detection (Recommended)

Because `@zonvoir/inertia-table-svelte` lives inside `node_modules`, Tailwind CSS v4 does not scan its utility classes automatically unless instructed. Add `@source` in your main CSS file:

```css
@import "tailwindcss";
@source "../node_modules/@zonvoir/inertia-table-svelte";
```

*(If using Tailwind CSS v3.4, add `'./node_modules/@zonvoir/inertia-table-svelte/**/*.{js,mjs,svelte}'` to `content` in `tailwind.config.js`.)*

### 2. Global Configuration (Optional)

You can customize icons, classes, labels, or primary colors globally in your application entrypoint:

```ts
import { configureTable } from '@zonvoir/inertia-table-svelte';

configureTable({
  darkMode: 'system', // 'light' | 'dark' | 'system'
  labels: {
    search: 'Search records...',
  },
});
```

Or scope configuration for part of the component tree using `<TableConfigurationProvider config={...}>...</TableConfigurationProvider>`.

---

## Basic Usage

Render your backend-serialized table payload using `<ZonvoirTable>` (also exported as `<Table>` and `<InertiaTable>`):

```svelte
<script lang="ts">
  import { ZonvoirTable, type TableResource } from '@zonvoir/inertia-table-svelte';

  let { users }: { users: TableResource } = $props();
</script>

<div class="p-6">
  <ZonvoirTable table={users} />
</div>
```

---

## Customizing Columns & Slots

Pass snippet overrides cleanly via `renderCells`, `renderHeaders`, or `slots`:

```svelte
<script lang="ts">
  import {
    CommonBadge,
    ZonvoirTable,
    type TableResource,
  } from '@zonvoir/inertia-table-svelte';

  let { users }: { users: TableResource } = $props();
</script>

<ZonvoirTable table={users}>
  {#snippet renderToolbar({ table })}
    <div class="flex items-center justify-between p-4">
      <h3 class="text-base font-semibold">{table.name}</h3>
    </div>
  {/snippet}
</ZonvoirTable>
```

You can also map per-column header and cell renderers via `renderHeaders` / `renderCells` or the `slots` prop (`'header(name)'`, `'cell(status)'`, `'filter(status)'`).

---

## Component Bindings (`TableRef`)

Bind to `<ZonvoirTable bind:this={tableRef} ...>` to invoke table and selection methods from external UI controls:

```svelte
<script lang="ts">
  import { ZonvoirTable, type TableRef, type TableResource } from '@zonvoir/inertia-table-svelte';

  let { users }: { users: TableResource } = $props();
  let tableRef = $state<TableRef>();
</script>

<div class="mb-4 flex gap-2">
  <button type="button" onclick={() => tableRef?.setSearch('Ada')}>Find Ada</button>
  <button type="button" onclick={() => tableRef?.toggleColumn('email')}>Toggle Email</button>
</div>

<ZonvoirTable bind:this={tableRef} table={users} />
```

---

## License

`@zonvoir/inertia-table-svelte` is open-sourced software licensed under the [Apache License, Version 2.0](LICENSE).
