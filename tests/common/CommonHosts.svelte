<script lang="ts">
  import CommonBadge, { type CommonBadgeProps } from '../../src/components/Common/CommonBadge.svelte';
  import CommonButton, { type CommonButtonProps } from '../../src/components/Common/CommonButton.svelte';
  import CommonDropdown, { type CommonDropdownProps } from '../../src/components/Common/CommonDropdown.svelte';
  import CommonTooltip, { type CommonTooltipProps } from '../../src/components/Common/CommonTooltip.svelte';

  let {
    kind,
    label = '',
    badgeProps = {},
    buttonProps = {},
    dropdownProps = {},
    tooltipProps = {} as CommonTooltipProps,
  }: {
    kind:
      | 'badge'
      | 'button'
      | 'dropdown-close'
      | 'dropdown-filter'
      | 'dropdown-content'
      | 'tooltip';
    label?: string;
    badgeProps?: Partial<CommonBadgeProps>;
    buttonProps?: Partial<CommonButtonProps>;
    dropdownProps?: Partial<CommonDropdownProps>;
    tooltipProps?: CommonTooltipProps;
  } = $props();
</script>

{#if kind === 'badge'}
  <CommonBadge {...badgeProps}>{label}</CommonBadge>
{:else if kind === 'button'}
  <CommonButton {...buttonProps}>{label}</CommonButton>
{:else if kind === 'dropdown-close'}
  <div>
    <div data-testid="outside">Outside</div>
    <CommonDropdown {...dropdownProps}>
      {#snippet children({ close })}
        <button type="button" onclick={close}>Close item</button>
      {/snippet}
    </CommonDropdown>
  </div>
{:else if kind === 'dropdown-filter'}
  <CommonDropdown {...dropdownProps}>
    <div class="zonvoir-filter-popover" data-filter-key="status">
      <span data-testid="menu-inner">Inside filter</span>
    </div>
  </CommonDropdown>
{:else if kind === 'dropdown-content'}
  <CommonDropdown {...dropdownProps}>
    <div>{label}</div>
  </CommonDropdown>
{:else if kind === 'tooltip'}
  <CommonTooltip {...tooltipProps}>
    <button type="button">{label}</button>
  </CommonTooltip>
{/if}
