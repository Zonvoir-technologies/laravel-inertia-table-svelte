<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { ImageConfig, TableCellValue, TableColumn, TableRow } from '../types/table.js';

  export type EditableValueUpdatedPayload = {
    value: TableCellValue;
    previousValue: TableCellValue;
    image?: ImageConfig | null;
  };

  export type EditableValueProps = {
    column: TableColumn;
    row: TableRow;
    tableClass?: string | null;
    tableName?: string | null;
    source?: 'table' | 'kanban';
    inlineInputClass?: string;
    autoVisit?: boolean;
    onInteraction?: (event: MouseEvent | KeyboardEvent) => void;
    onUpdated?: (payload: EditableValueUpdatedPayload) => void;
    onError?: (message: string) => void;
    children?: Snippet<[{ row: TableRow; value: TableCellValue }]> | Snippet;
  };
</script>

<script lang="ts">
  import { router } from '@inertiajs/svelte';
  import { tick } from 'svelte';
  import type { ColumnEditor, ColumnEditorOption } from '../types/table.js';
  import { useTableConfiguration } from '../config/tableConfig.svelte.js';
  import { jsonRequestHeaders } from '../helpers/requestHeaders.js';
  import { createId } from '../helpers/createId.js';
  import { safeImageUrl, sameOriginUrl } from '../helpers/safeUrl.js';
  import CommonDatepicker from './Common/CommonDatepicker.svelte';
  import CommonDropdown from './Common/CommonDropdown.svelte';

  const toBoolean = (val: TableCellValue): boolean => {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'number') return val !== 0;
    if (typeof val === 'string') {
      const normalized = val.trim().toLowerCase();
      if (
        normalized === '' ||
        normalized === '0' ||
        normalized === 'false' ||
        normalized === 'no' ||
        normalized === 'off'
      ) {
        return false;
      }
      return true;
    }
    return Boolean(val);
  };

  const valuesMatch = (left: TableCellValue, right: TableCellValue): boolean =>
    left === right ||
    (left !== null &&
      left !== undefined &&
      right !== null &&
      right !== undefined &&
      String(left) === String(right));

  const messageFromInertiaErrors = (errors: Record<string, string | string[]>): string => {
    const validation = errors.value;

    return Array.isArray(validation)
      ? String(validation[0] ?? tableConfig.labels.updateFailed)
      : typeof validation === 'string'
        ? validation
        : tableConfig.labels.updateFailed;
  };

  let {
    column,
    row,
    tableClass = null,
    tableName = null,
    source = 'table',
    inlineInputClass,
    autoVisit = true,
    onInteraction,
    onUpdated,
    onError,
    children,
  }: EditableValueProps = $props();

  const tableConfig = $derived(useTableConfiguration());
  const errorId = createId('zt-edit-error');

  let saving = $state(false);
  let draft = $state<string | number>('');
  let search = $state('');
  let editingInline = $state(false);
  let errorMessage = $state<string | null>(null);

  let inputEl = $state<HTMLInputElement | null>(null);
  let textareaEl = $state<HTMLTextAreaElement | null>(null);
  let savingFlag = false;
  let shouldFocusPopover = false;

  const columnAttr = $derived(column.attribute || column.key || column.name || '');
  const editor: ColumnEditor | null = $derived(
    row._column_editing?.[columnAttr] ?? column.editor ?? null,
  );
  const value = $derived(row[columnAttr] as TableCellValue);
  const displayRow: TableRow = $derived({ ...row, [columnAttr]: value });
  const interactive = $derived(
    Boolean(editor?.emit || (editor?.enabled && editor?.authorized !== false)),
  );
  const persists = $derived(Boolean(editor?.persisted && editor?.endpoint));
  const usesInlineInput = $derived(['text', 'number', 'image-url'].includes(editor?.type ?? ''));
  const inlineInputSize = $derived(Math.max(String(draft).length, 1));

  const options = $derived.by<ColumnEditorOption[]>(() => {
    const configured = editor?.options ?? [];
    if (Array.isArray(configured)) {
      return configured.map((option) => {
        if (typeof option === 'object' && option !== null && 'value' in option) {
          return option as ColumnEditorOption;
        }
        return { value: option, label: String(option) } as ColumnEditorOption;
      });
    }
    return Object.entries(configured).map(([optionValue, label]) => ({
      value: optionValue,
      label: String(label),
    }));
  });

  const filteredOptions = $derived.by<ColumnEditorOption[]>(() => {
    const query = search.trim().toLocaleLowerCase();
    return query === ''
      ? options
      : options.filter((option) => option.label.toLocaleLowerCase().includes(query));
  });

  const dropdownWidth = $derived.by<number>(() => {
    if (typeof editor?.width === 'number' && editor.width > 0) {
      return editor.width;
    }

    if (editor?.type === 'select') {
      const hasSearch = options.length > 5;
      const maxOptionLength = options.reduce(
        (max, opt) => Math.max(max, String(opt.label ?? opt.value ?? '').length),
        0,
      );

      if (!hasSearch) {
        if (maxOptionLength <= 8) return 130;
        if (maxOptionLength <= 14) return 150;
        if (maxOptionLength <= 22) return 180;
        return 220;
      }

      if (maxOptionLength <= 16) return 180;
      if (maxOptionLength <= 26) return 210;
      return 250;
    }

    if (editor?.type === 'number') {
      return 150;
    }

    if (editor?.type === 'textarea') {
      return 260;
    }

    return 200;
  });

  const draftValueFor = (currentValue: TableCellValue): string | number => {
    if (currentValue === null || currentValue === undefined) return '';
    if (typeof currentValue === 'string') {
      if (editor?.type === 'date')
        return /^(\d{4}-\d{2}-\d{2})/.exec(currentValue)?.[1] ?? currentValue;
      if (editor?.type === 'datetime-local') {
        const dateTime = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/.exec(currentValue);
        return dateTime ? `${dateTime[1]}T${dateTime[2]}` : currentValue;
      }
    }
    return typeof currentValue === 'string' || typeof currentValue === 'number'
      ? currentValue
      : String(currentValue);
  };

  const prepareDraft = (): void => {
    errorMessage = null;
    draft = draftValueFor(value);
    search = '';
  };

  $effect(() => {
    if (!editingInline) return;
    const inlineInput = inputEl;
    if (!inlineInput) return;
    inlineInput.focus();
    if (inlineInput.type !== 'number') {
      const caretPosition = inlineInput.value.length;
      inlineInput.setSelectionRange(caretPosition, caretPosition);
    }
  });

  const saveWithInertia = (
    endpoint: string,
    data: Record<string, TableCellValue>,
  ): Promise<boolean> =>
    new Promise((resolve) => {
      let settled = false;

      const finish = (result: boolean): void => {
        if (settled) return;
        settled = true;
        resolve(result);
      };

      router.visit(endpoint, {
        method: 'post',
        data: data as unknown as Parameters<typeof router.visit>[1] extends { data?: infer D }
          ? D
          : never,
        preserveScroll: true,
        preserveState: false,
        onSuccess: (): void => finish(true),
        onError: (errors: Record<string, string | string[]>): void => {
          const message = messageFromInertiaErrors(errors);
          errorMessage = message;
          onError?.(message);
          finish(false);
        },
        onCancel: (): void => finish(false),
        onFinish: (): void => {
          if (settled) return;
          const message = tableConfig.labels.updateFailed;
          errorMessage = message;
          onError?.(message);
          finish(false);
        },
      });
    });

  const saveWithFetch = async (
    endpoint: string,
    data: Record<string, TableCellValue>,
  ): Promise<boolean> => {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: jsonRequestHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify(data),
    });

    if (response.ok) return true;

    const responseData = await response.json().catch(() => null);
    const message = responseData?.errors
      ? messageFromInertiaErrors(responseData.errors)
      : (responseData?.message ?? `Unable to update this value (status ${response.status}).`);
    errorMessage = message;
    onError?.(message ?? tableConfig.labels.updateFailed);
    return false;
  };

  const save = async (nextValue: TableCellValue = draft): Promise<boolean> => {
    const current = editor;
    const recordId = row._edit_key ?? row._primary_key ?? row.id;
    if (!current?.endpoint || !tableClass || recordId === null || recordId === undefined) {
      const message = 'This editable field is missing its update configuration.';
      errorMessage = message;
      onError?.(message);
      return false;
    }

    const endpoint = sameOriginUrl(current.endpoint);
    if (!endpoint) {
      const message = 'The update endpoint must use the same origin.';
      errorMessage = message;
      onError?.(message);
      return false;
    }

    if (current.type === 'image-url' && nextValue && !safeImageUrl(String(nextValue))) {
      const message = 'Image URLs must use a supported and safe URL scheme.';
      errorMessage = message;
      onError?.(message);
      return false;
    }

    errorMessage = null;
    savingFlag = true;
    saving = true;
    const previousValue = value;
    try {
      const data: Record<string, TableCellValue> = {
        table: tableClass,
        name: tableName || null,
        id: recordId,
        column: columnAttr,
        source: source ?? 'table',
        value: nextValue,
      };

      const saved = !autoVisit
        ? await saveWithFetch(endpoint, data)
        : await saveWithInertia(endpoint, data);

      if (saved && !autoVisit) {
        onUpdated?.({ value: nextValue, previousValue });
      }
      return saved;
    } catch (error) {
      const message = error instanceof Error ? error.message : tableConfig.labels.updateFailed;
      errorMessage = message;
      onError?.(message);
      return false;
    } finally {
      savingFlag = false;
      saving = false;
    }
  };

  const handleDirect = async (event: MouseEvent | KeyboardEvent): Promise<void> => {
    event.stopPropagation();
    if (!interactive || savingFlag) return;
    if (editor?.emit || !persists) {
      onInteraction?.(event);
      return;
    }
    if (editor?.type === 'boolean') {
      await save(!toBoolean(value));
    }
  };

  const openDropdown = async (toggle: () => void, event: MouseEvent): Promise<void> => {
    event.stopPropagation();
    if (savingFlag) return;
    prepareDraft();
    shouldFocusPopover = true;
    toggle();
    await tick();
    setTimeout(() => {
      if (shouldFocusPopover) {
        shouldFocusPopover = false;
        textareaEl?.focus();
        inputEl?.focus();
      }
    }, 0);
  };

  const startInlineEdit = (event: MouseEvent): void => {
    event.stopPropagation();
    if (savingFlag) return;
    prepareDraft();
    editingInline = true;
  };

  const cancelInlineEdit = (): void => {
    errorMessage = null;
    draft = draftValueFor(value);
    editingInline = false;
  };

  const commitInlineEdit = async (): Promise<void> => {
    if (savingFlag) return;
    if (valuesMatch(draft, value)) {
      editingInline = false;
      return;
    }

    if (await save(draft)) {
      editingInline = false;
    }
  };

  const handleInlineKeydown = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelInlineEdit();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      void commitInlineEdit();
    }
  };

  const saveAndClose = async (
    close: () => void,
    nextValue: TableCellValue = draft,
  ): Promise<void> => {
    if (await save(nextValue)) close();
  };

  const selectOption = async (close: () => void, nextValue: TableCellValue): Promise<void> => {
    if (valuesMatch(nextValue, value)) {
      close();
      return;
    }

    await saveAndClose(close, nextValue);
  };

  const saveDate = async (nextValue: string): Promise<void> => {
    draft = nextValue;
    await save(nextValue);
  };

  const handleInputKeydown = (event: KeyboardEvent, close: () => void): void => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      errorMessage = null;
      close();
      return;
    }
    if (event.key === 'Enter' && (editor?.type !== 'textarea' || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void saveAndClose(close);
    }
  };
</script>

{#snippet renderSlot()}
  {@render (children as Snippet<[{ row: TableRow; value: TableCellValue }]> | undefined)?.({
    row: displayRow,
    value,
  })}
{/snippet}

<span
  class="inline-flex min-w-0 items-center"
  role="presentation"
  onpointerdown={(e) => {
    if (interactive) e.stopPropagation();
  }}
  onclick={(e) => {
    if (interactive) e.stopPropagation();
  }}
  onkeydown={(e) => {
    if (interactive) e.stopPropagation();
  }}
>
  {#if interactive && (editor?.emit || !persists || editor?.type === 'boolean')}
    <button
      type="button"
      class="inline-flex min-w-0 items-center text-left cursor-pointer disabled:cursor-wait disabled:opacity-60"
      disabled={saving}
      aria-label={tableConfig.labels.editField(column.label)}
      data-test={`editable-${columnAttr}`}
      onclick={(e) => {
        void handleDirect(e);
      }}
      onkeydown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          void handleDirect(e);
        }
      }}
    >
      {@render renderSlot()}
    </button>
  {:else if interactive && (editor?.type === 'date' || editor?.type === 'datetime-local')}
    <CommonDatepicker
      value={String(draft || draftValueFor(value))}
      enableTime={editor.type === 'datetime-local'}
      disabled={saving}
      clearable={false}
      scrollLockSelector={source === 'kanban' ? '.zt-kanban-card-list' : undefined}
      onChange={(val) => {
        void saveDate(val);
      }}
    >
      {#snippet renderTrigger({ toggle })}
        <button
          type="button"
          class="inline-flex min-w-0 items-center text-left cursor-pointer disabled:cursor-wait disabled:opacity-60"
          disabled={saving}
          aria-label={tableConfig.labels.editField(column.label)}
          data-test={`editable-${columnAttr}`}
          onclick={(e) => {
            e.stopPropagation();
            prepareDraft();
            toggle();
          }}
        >
          {@render renderSlot()}
        </button>
      {/snippet}
    </CommonDatepicker>
  {:else if interactive && usesInlineInput}
    {#if !editingInline}
      <button
        type="button"
        class="inline-flex min-w-0 items-center text-left cursor-text disabled:cursor-wait disabled:opacity-60"
        disabled={saving}
        aria-label={tableConfig.labels.editField(column.label)}
        data-test={`editable-${columnAttr}`}
        onclick={startInlineEdit}
      >
        {@render renderSlot()}
      </button>
    {:else}
      <span class={['flex min-w-0 flex-1 flex-col', inlineInputClass].filter(Boolean).join(' ')}>
        <input
          bind:this={inputEl}
          value={draft}
          type={editor?.type === 'number'
            ? 'number'
            : editor?.type === 'image-url'
              ? 'url'
              : 'text'}
          class="w-auto max-w-full min-w-[1ch] appearance-none border-0 bg-transparent p-0 text-current [field-sizing:content] [font:inherit] [letter-spacing:inherit] [line-height:inherit] [text-align:inherit] outline-none disabled:cursor-wait disabled:opacity-60"
          size={inlineInputSize}
          disabled={saving}
          aria-label={tableConfig.labels.editField(column.label)}
          aria-invalid={errorMessage ? 'true' : undefined}
          aria-describedby={errorMessage ? errorId : undefined}
          data-test="editable-input"
          oninput={(e) => {
            const target = e.currentTarget;
            errorMessage = null;
            draft =
              editor?.type === 'number' && target.value !== ''
                ? Number(target.value)
                : target.value;
          }}
          onblur={() => {
            void commitInlineEdit();
          }}
          onkeydown={handleInlineKeydown}
        />
      </span>
    {/if}
  {:else if interactive}
    <CommonDropdown
      align="start"
      width={dropdownWidth}
      ariaLabel={tableConfig.labels.editField(column.label)}
      scrollLockSelector={source === 'kanban' ? '.zt-kanban-card-list' : undefined}
    >
      {#snippet renderTrigger({ toggle })}
        <button
          type="button"
          class="inline-flex min-w-0 items-center text-left cursor-pointer disabled:cursor-wait disabled:opacity-60"
          disabled={saving}
          aria-label={tableConfig.labels.editField(column.label)}
          data-test={`editable-${columnAttr}`}
          onclick={(e) => {
            void openDropdown(toggle, e);
          }}
        >
          {@render renderSlot()}
        </button>
      {/snippet}

      {#snippet children({ close })}
        {#if editor?.type === 'select'}
          <div class="p-1.5" data-test="editable-select-popover">
            {#if options.length > 5}
              <input
                bind:this={inputEl}
                value={search}
                type="search"
                class="mb-1.5 w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none focus:border-[var(--zt-primary,#64748b)] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                placeholder={tableConfig.labels.searchOptions}
                data-test="editable-select-search"
                oninput={(e) => {
                  search = e.currentTarget.value;
                }}
              />
            {/if}
            <div class="max-h-52 space-y-0.5 overflow-y-auto">
              {#each filteredOptions as option (String(option.value))}
                {@const isSelected = valuesMatch(option.value, value)}
                <button
                  type="button"
                  role="menuitemradio"
                  class={[
                    'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition',
                    isSelected
                      ? 'bg-slate-100 font-medium text-slate-900 dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white',
                  ].join(' ')}
                  aria-checked={isSelected}
                  disabled={saving}
                  data-test={`editable-option-${option.value}`}
                  onclick={() => {
                    void selectOption(close, option.value);
                  }}
                >
                  <span class="truncate">{option.label}</span>
                  {#if isSelected}
                    <span
                      class="ml-2 flex shrink-0 items-center text-slate-900 dark:text-white"
                      aria-hidden="true"
                    >
                      <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path
                          fill-rule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clip-rule="evenodd"
                        />
                      </svg>
                    </span>
                    <span class="sr-only">(selected)</span>
                  {/if}
                </button>
              {/each}
              {#if filteredOptions.length === 0}
                <div class="px-2.5 py-3 text-xs text-slate-400">
                  {tableConfig.labels.noOptionsFound}
                </div>
              {/if}
            </div>
          </div>
        {:else}
          <div class="space-y-2 p-3" data-test="editable-input-popover">
            {#if editor?.type === 'textarea'}
              <textarea
                bind:this={textareaEl}
                value={String(draft)}
                class={[
                  'min-h-24 w-full resize-y rounded-md border bg-white px-2.5 py-2 text-xs text-slate-800 outline-none dark:bg-slate-800 dark:text-slate-100',
                  errorMessage
                    ? 'border-red-500 focus:border-red-500 dark:border-red-500'
                    : 'border-slate-200 focus:border-[var(--zt-primary,#64748b)] dark:border-slate-700',
                ].join(' ')}
                disabled={saving}
                aria-invalid={errorMessage ? 'true' : undefined}
                aria-describedby={errorMessage ? errorId : undefined}
                data-test="editable-textarea"
                oninput={(e) => {
                  errorMessage = null;
                  draft = e.currentTarget.value;
                }}
                onkeydown={(e) => handleInputKeydown(e, close)}
              ></textarea>
            {:else}
              <input
                bind:this={inputEl}
                value={draft}
                type={editor?.type === 'number'
                  ? 'number'
                  : editor?.type === 'image-url'
                    ? 'url'
                    : 'text'}
                class={[
                  'w-full rounded-md border bg-white px-2.5 py-2 text-xs text-slate-800 outline-none dark:bg-slate-800 dark:text-slate-100',
                  errorMessage
                    ? 'border-red-500 focus:border-red-500 dark:border-red-500'
                    : 'border-slate-200 focus:border-[var(--zt-primary,#64748b)] dark:border-slate-700',
                ].join(' ')}
                disabled={saving}
                aria-invalid={errorMessage ? 'true' : undefined}
                aria-describedby={errorMessage ? errorId : undefined}
                data-test="editable-input"
                oninput={(e) => {
                  const target = e.currentTarget;
                  errorMessage = null;
                  draft =
                    editor?.type === 'number' && target.value !== ''
                      ? Number(target.value)
                      : target.value;
                }}
                onkeydown={(e) => handleInputKeydown(e, close)}
              />
            {/if}

            <div class="flex justify-end">
              <button
                type="button"
                class="rounded-md bg-[var(--zt-primary,#0f172a)] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
                disabled={saving}
                data-test="editable-save"
                onclick={() => {
                  void saveAndClose(close);
                }}
              >
                {saving ? tableConfig.labels.saving : tableConfig.labels.save}
              </button>
            </div>
          </div>
        {/if}
      {/snippet}
    </CommonDropdown>
  {:else}
    {@render renderSlot()}
  {/if}
  {#if errorMessage}<span
      id={errorId}
      role="alert"
      class="block text-[11px] text-red-600 dark:text-red-400">{errorMessage}</span
    >{/if}
</span>
