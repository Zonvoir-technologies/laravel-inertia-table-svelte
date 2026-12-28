# Changelog

All notable changes to `@zonvoir/inertia-table-svelte` will be documented in this file.

## Unreleased

- Keep filters and pagination in sync with pending table visits and release search drafts when navigation is blocked.
- Preserve confirmation and HTTP methods on modified action clicks. Row links support keyboard activation and opening another tab.
- Report column persistence failures through `onColumnOrderError`, reload saved defaults after reset, and expose export failures through `onExportError`.
- Render validation errors across all inline editors and update board counts after group edits.
- Set `config.locale` for calendar labels and date names. The default is `en-US`.
- Support server rendering from Svelte 5.0.1 and verify the packed distribution in CI.

### Fixed

- **Numeric formatting:** Default `decimalSeparator` to `'.'` in `NumberColumn` so decimal values render accurately when no separator is configured.
- **Package build & SSR:** Switched packaging from Vite client bundle to `@sveltejs/package` so consumers compile components for their own Svelte 5 version and SSR works out of the box. Moved `@iconify/svelte` to `dependencies`.
- **Search race:** Preserve local search draft until the latest search visit finishes so late responses cannot overwrite typed text.
- **Overlapping query visits:** Track pending URL across overlapping query updates and merge `putState` changes into a single visit.
- **Kanban preferences:** Save the current table column order alongside the board order for compatibility with the released Pro backend.
- **Kanban rollback:** Roll back only the failed move/reorder operation against the current board state rather than restoring a full snapshot.
- **Export errors:** Catch export failures, show an alert dialog, emit `onError`, and guard `decodeURIComponent` on response filenames.
- **Downloads & modified clicks:** Allow native browser navigation for GET links and downloads that require no confirmation.
- **Security:** Applied `sameOriginUrl` and shared `xsrfHeaders`/`jsonRequestHeaders` to exports and column preferences; added built-in offline SVG icons for default icon names.
- **Custom actions & links:** Propagated promise return values from `onCustomAction` wrappers; handled targeted row links and keyboard activation; only marked clickable rows with a pointer cursor.
- **Accessibility:** Added `aria-sort` and directional sort icons to headers; added accessible labels to pagination buttons; extracted shared `focusTrap` action for dialogs and drawer; fixed `CommonSelect` IDs, hidden native `<select>` focus, and option index lookups.
- **Kanban DnD:** Allowed column drops over card lists, cleared drag-suppression flag after `dragend`, updated card counts on non-Inertia moves, and tightened drop target guards (including card ID `0`).
- **Inline editing:** Normalized string booleans (`"0"`, `"false"`), stopped events only when interactive, and rendered validation/configuration error messages with `aria-describedby`.
- **Column order:** Persisted local column order across table payloads, resolved superseded debounced promises, reported persistence errors, and avoided duplicate reorder calls.
- **Performance:** Cached `Intl.DateTimeFormat` instances and tolerated invalid timezones; switched table and kanban state to `$state.raw` with reference equality checks.
- **Architecture & cleanup:** Extracted `useTableQuery`, `useRowSelection`, `useStickyColumns`, and `isTableDefinition`; reused `FilterWrapper`; removed test-only `$effect` catch blocks; prevented named tables from stripping bare query params; cleared persistent selection on filter changes; replaced `primary-500` with `var(--zt-primary)`; added translatable labels; removed undeclared `@inertiajs/core` type imports; respected explicit `pagination.enabled: false`; validated ISO datetimes; added lazy image loading; fixed `rounder-md` typo.
