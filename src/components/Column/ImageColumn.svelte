<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { ImageConfig, TableColumn, TableRow } from '../../types/table.js';

  export type ImageColumnProps = {
    column: TableColumn;
    row: TableRow;
    image?: ImageConfig | null;
    showContent?: boolean;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { twMerge } from 'tailwind-merge';
  import type { TableCellValue } from '../../types/table.js';
  import CommonIcon from '../Common/CommonIcon.svelte';
  import { safeImageUrl } from '../../helpers/safeUrl.js';

  let {
    column,
    row,
    image: imageProp = null,
    showContent = false,
    children,
  }: ImageColumnProps = $props();

  const sizeClasses: Record<ImageConfig['size'], string> = {
    small: 'size-4',
    medium: 'size-6',
    large: 'size-8',
    'extra-large': 'size-10',
  };

  const columnAttr = $derived(column.attribute || column.key || column.name || '');
  const value = $derived(row[columnAttr] as TableCellValue);

  const image = $derived.by<ImageConfig | null>(() => {
    if (imageProp) return imageProp;
    if (column.type === 'image' && typeof value === 'string' && value.trim() !== '') {
      return {
        url: value,
        urls: [],
        icon: null,
        size: 'medium',
        width: null,
        height: null,
        rounded: false,
        position: 'start',
        class: '',
        alt: '',
        title: '',
        limit: null,
      };
    }
    return null;
  });

  const imageUrls = $derived.by<string[]>(() => {
    if (!image || image.icon) return [];
    const list = image.urls.length > 0 ? image.urls : image.url ? [image.url] : [];
    return list.flatMap((url: string): string[] => {
      const safe = safeImageUrl(url);
      return safe ? [safe] : [];
    });
  });

  const visibleUrls = $derived(
    !image || image.limit === null || image.limit === undefined
      ? imageUrls
      : imageUrls.slice(0, Math.max(0, image.limit)),
  );

  const overflowCount = $derived(Math.max(0, imageUrls.length - visibleUrls.length));
  const hasCustomDimensions = $derived(Boolean(image && (image.width !== null || image.height !== null)));

  const mediaClasses = $derived(
    image
      ? twMerge(
          [
            'inline-flex shrink-0 items-center justify-center bg-slate-100 object-cover text-xs font-medium text-slate-700',
            !hasCustomDimensions ? sizeClasses[image.size] : '',
            image.rounded ? 'rounded-full' : 'rounded',
            image.class ?? '',
          ]
            .filter(Boolean)
            .join(' '),
        )
      : '',
  );

  const mediaStyle = $derived.by(() => {
    if (!image) return undefined;
    const parts: string[] = [];
    if (image.width !== null && image.width !== undefined) parts.push(`width: ${image.width}px`);
    if (image.height !== null && image.height !== undefined) parts.push(`height: ${image.height}px`);
    return parts.length > 0 ? parts.join('; ') : undefined;
  });

  const wrapperClasses = $derived(
    image
      ? twMerge(
          [
            'inline-flex min-w-0 items-center gap-2 align-middle',
            image.position === 'end' ? 'flex-row-reverse' : '',
          ]
            .filter(Boolean)
            .join(' '),
        )
      : '',
  );
</script>

{#if !image}
  {#if showContent}
    <span>{@render children?.()}</span>
  {/if}
{:else}
  <span class={wrapperClasses} data-test="table-image-wrapper">
    {#if image.icon}
      <span
        class={twMerge(
          'inline-flex shrink-0 items-center justify-center bg-slate-100 text-slate-500',
          image.width == null && image.height == null ? sizeClasses[image.size ?? 'medium'] : '',
          'rounded-full',
          image.class ?? '',
        )}
        style={mediaStyle}
        title={image.title || undefined}
        data-icon={image.icon}
        data-test="table-image-icon"
      >
        <CommonIcon icon={image.icon} class="size-3/4" />
      </span>
    {:else if imageUrls.length > 0}
      <span class="inline-flex shrink-0 items-center -space-x-1.5" data-test="table-image-list">
        {#each visibleUrls as url, index (`${url}-${index}`)}
          <img
            src={url}
            alt={image.alt}
            title={image.title || undefined}
            loading="lazy"
            decoding="async"
            class={mediaClasses}
            style={mediaStyle}
            data-test="table-image"
          />
        {/each}
        {#if overflowCount > 0}
          <span
            class={mediaClasses}
            style={mediaStyle}
            data-test="table-image-overflow"
          >
            +{overflowCount}
          </span>
        {/if}
      </span>
    {/if}

    {#if showContent}
      <span class="min-w-0">{@render children?.()}</span>
    {/if}
  </span>
{/if}
