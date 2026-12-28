# Changelog

All notable changes to `@zonvoir/inertia-table-svelte` will be documented in this file.

## Unreleased

### Fixed
- **Numeric formatting (C1):** Default `decimalSeparator` to `'.'` in `NumberColumn` so decimal values render accurately when no separator is configured.
- **Package build & SSR (C2):** Switched packaging from Vite client bundle to `@sveltejs/package` so consumers compile components for their own Svelte 5 version and SSR works out of the box. Moved `@iconify/svelte` to `dependencies`.
- **Search race (H1):** Preserve local search draft until the latest search visit finishes so late responses cannot overwrite typed text.
- **Overlapping query visits (H2):** Track pending URL across overlapping query updates and merge `putState` changes into a single visit.
- **Kanban preference payload (H3):** Omit `columns` when saving kanban column order so table column preferences are not overwritten (requires matching partial-update support in `laravel-inertia-table-pro`).
- **Kanban rollback (H4):** Roll back only the failed move/reorder operation against the current board state rather than restoring a full snapshot.
- **Export errors (H5):** Catch export failures, show an alert dialog, emit `onError`, and guard `decodeURIComponent` on response filenames.
- **Downloads & modified clicks (H6):** Allow native browser navigation for download links and Ctrl/Cmd/Shift/middle clicks.
- **Security (M1, M2):** Applied `sameOriginUrl` and shared `xsrfHeaders`/`jsonRequestHeaders` to exports and column preferences; added built-in offline SVG icons for default icon names.
- **Custom actions & links (M3, M4):** Propagated promise return values from `onCustomAction` wrappers; handled targeted row links and keyboard activation; only marked clickable rows with a pointer cursor.
- **Accessibility (M5, L3, L6):** Added `aria-sort` and directional sort icons to headers; added accessible labels to pagination buttons; extracted shared `focusTrap` action for dialogs and drawer; fixed `CommonSelect` IDs, hidden native `<select>` focus, and option index lookups.
- **Kanban DnD (M6, L4):** Allowed column drops over card lists, cleared drag-suppression flag after `dragend`, updated card counts on non-Inertia moves, and tightened drop target guards (including card ID `0`).
- **Inline editing (M7):** Normalized string booleans (`"0"`, `"false"`), stopped events only when interactive, and rendered validation/configuration error messages with `aria-describedby`.
- **Column order (M8):** Persisted local column order across table payloads, resolved superseded debounced promises, reported persistence errors, and avoided duplicate reorder calls.
- **Performance (M9, M10):** Cached `Intl.DateTimeFormat` instances and tolerated invalid timezones; switched table and kanban state to `$state.raw` with reference equality checks.
- **Architecture & cleanup (M11–M16, L1–L2, L5, L7–L8, N1):** Extracted `useTableQuery`, `useRowSelection`, `useStickyColumns`, and `isTableDefinition`; reused `FilterWrapper`; removed test-only `$effect` catch blocks; prevented named tables from stripping bare query params; cleared persistent selection on filter changes; replaced `primary-500` with `var(--zt-primary)`; added translatable labels; removed undeclared `@inertiajs/core` type imports; respected explicit `pagination.enabled: false`; validated ISO datetimes; added lazy image loading; fixed `rounder-md` typo.
