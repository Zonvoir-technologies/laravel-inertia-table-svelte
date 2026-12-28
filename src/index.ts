export {
  default as Table,
  type TableProps,
  type TableRef,
  type TableSlots,
  type CellClickPayload,
  type SelectionMode,
} from './components/Table.svelte';
export { default as ZonvoirTable } from './components/Table.svelte';
export { default as InertiaTable } from './components/Table.svelte';

export {
  default as CommonButton,
  type CommonButtonProps,
} from './components/Common/CommonButton.svelte';
export {
  default as CommonBadge,
  type CommonBadgeProps,
} from './components/Common/CommonBadge.svelte';
export { default as CommonIcon, type CommonIconProps } from './components/Common/CommonIcon.svelte';
export {
  default as CommonDropdown,
  type CommonDropdownProps,
} from './components/Common/CommonDropdown.svelte';
export {
  default as CommonCheckbox,
  type CommonCheckboxProps,
} from './components/Common/CommonCheckbox.svelte';
export {
  default as CommonTooltip,
  type CommonTooltipProps,
} from './components/Common/CommonTooltip.svelte';
export {
  default as CommonAlert,
  type CommonAlertProps,
} from './components/Common/CommonAlert.svelte';
export { default as TableCell, type TableCellProps } from './components/TableCell.svelte';
export { default as TableHeader, type TableHeaderProps } from './components/TableHeader.svelte';
export {
  default as TableHeaderDropdown,
  type TableHeaderDropdownProps,
} from './components/TableHeaderDropdown.svelte';
export {
  default as ToggleColumnsDropdown,
  type ToggleColumnsDropdownProps,
} from './components/ToggleColumnsDropdown.svelte';
export { default as Switch, type SwitchProps, type SwitchSize } from './components/Switch.svelte';

// Filter UI components
export {
  default as TableFilterButton,
  type TableFilterButtonProps,
} from './components/TableFilterButton.svelte';
export {
  default as TableFilterPanel,
  type TableFilterPanelProps,
} from './components/TableFilterPanel.svelte';
export {
  default as TableFilterHeader,
  type TableFilterHeaderProps,
  type TableFilterHeaderRef,
} from './components/TableFilterHeader.svelte';
export {
  default as TableFilterDrawer,
  type TableFilterDrawerProps,
} from './components/TableFilterDrawer.svelte';
export {
  default as ActiveFilters,
  type ActiveFiltersProps,
} from './components/ActiveFilters.svelte';
export {
  default as TextFilter,
  type TextFilterProps,
} from './components/filters/TextFilter.svelte';
export {
  default as BooleanFilter,
  type BooleanFilterProps,
} from './components/filters/BooleanFilter.svelte';
export {
  default as DateFilter,
  type DateFilterProps,
} from './components/filters/DateFilter.svelte';
export {
  default as NumericFilter,
  type NumericFilterProps,
} from './components/filters/NumericFilter.svelte';
export { default as SetFilter, type SetFilterProps } from './components/filters/SetFilter.svelte';
export {
  default as FilterInput,
  type FilterInputProps,
} from './components/filters/FilterInput.svelte';
export {
  default as FilterEditor,
  type FilterEditorProps,
} from './components/filters/FilterEditor.svelte';
export {
  default as FilterWrapper,
  type FilterWrapperProps,
} from './components/filters/FilterWrapper.svelte';
export { useFilterField, humanizeLabel } from './components/filters/useFilterField.svelte.js';
export {
  default as CommonSelect,
  type CommonSelectProps,
  type CommonSelectRef,
  type SelectItem,
  type SelectOption,
  type SelectKeyOption,
  type SelectValue,
} from './components/Common/CommonSelect.svelte';
export {
  default as CommonDatepicker,
  type CommonDatepickerProps,
  type CommonDatepickerRef,
  type PresetItem,
  type PresetInput,
} from './components/Common/CommonDatepicker.svelte';
export {
  default as CommonDateRangePicker,
  type CommonDateRangePickerProps,
  type CommonDateRangePickerRef,
} from './components/Common/CommonDateRangePicker.svelte';

// Kanban components
export {
  default as KanbanBoard,
  type KanbanBoardProps,
  type KanbanBoardRef,
} from './components/kanban/KanbanBoard.svelte';
export {
  default as KanbanColumn,
  type KanbanColumnProps,
} from './components/kanban/KanbanColumn.svelte';
export { default as KanbanCard, type KanbanCardProps } from './components/kanban/KanbanCard.svelte';
export {
  default as KanbanViewSwitcher,
  type KanbanViewSwitcherProps,
} from './components/kanban/KanbanViewSwitcher.svelte';
export {
  default as KanbanCardList,
  type KanbanCardListProps,
  type KanbanCardSlotProps,
} from './components/kanban/KanbanCardList.svelte';
export {
  default as KanbanEmptyState,
  type KanbanEmptyStateProps,
} from './components/kanban/KanbanEmptyState.svelte';
export {
  default as KanbanCardMovementMenu,
  type KanbanCardMovementMenuProps,
} from './components/kanban/KanbanCardMovementMenu.svelte';
export {
  default as EditableValue,
  type EditableValueProps,
  type EditableValueUpdatedPayload,
} from './components/EditableValue.svelte';

export { useTable } from './hooks/useTable.svelte.js';
export { useActions } from './hooks/useActions.svelte.js';
export { useFloatingPopover } from './hooks/useFloatingPopover.svelte.js';
export { useFloatingPosition } from './hooks/useFloatingPosition.svelte.js';
export { usePageScrollLock } from './hooks/usePageScrollLock.js';
export {
  useScrollContainerLock,
  type ScrollContainerLock,
} from './hooks/useScrollContainerLock.svelte.js';
export {
  useColumnPersistence,
  type UseColumnPersistenceOptions,
  type UseColumnPersistenceReturn,
} from './hooks/useColumnPersistence.svelte.js';
export {
  useKanban,
  type UseKanbanOptions,
  type UseKanbanReturn,
} from './hooks/useKanban.svelte.js';
export {
  useScreenSize,
  setScreenSize,
  resetScreenSize,
  defaultBreakpoints,
  type ScreenBreakpoint,
  type UseScreenSizeOptions,
  type UseScreenSizeReturn,
} from './hooks/useScreenSize.svelte.js';
export {
  useTableFilters,
  hasFilterContent,
  hasInvalidDraft,
  isValidFilter,
  formatFilterValue,
  setClauseSymbols,
  getClauseSymbol,
  resetClauseSymbols,
  useClauseSymbols,
} from './hooks/useTableFilters.svelte.js';

export { normalizeTable } from './helpers/normalizeTable.js';
export { visitUrl } from './helpers/visitUrl.js';

export { default as TableConfigurationProvider } from './config/TableConfigurationProvider.svelte';
export {
  configureTable,
  defaultTableConfiguration,
  iconFor,
  provideTableConfiguration,
  resetTableConfiguration,
  resolveTableConfiguration,
  tableClass,
  useTableConfiguration,
  useTableDarkMode,
  tableLabel,
} from './config/tableConfig.svelte.js';

export type { TableApi, TableState as UseTableState } from './hooks/useTable.svelte.js';
export type {
  CustomActionHandler,
  CustomActionContext,
  ActionExecutionPayload,
  ActionSelectionMode,
  UseActionsApi,
  UseActionsOptions,
} from './hooks/useActions.svelte.js';
export type {
  CustomFilterSlotProps,
  CustomFilterRenderer,
  FilterSlotsMap,
  CustomFilterComponentMap,
} from './hooks/useTableContext.svelte.js';
export type { VisitUrlOptions } from './helpers/visitUrl.js';
export type {
  ResolvedTableConfiguration,
  TableClasses,
  TableColorMode,
  TableConfiguration,
  TableDarkMode,
  TableIcon,
  TableIcons,
  TableLabels,
} from './config/tableConfig.svelte.js';

export type {
  FilterScalarValue,
  FilterValue,
  FilterComparator,
  FilterDefinition,
  ActiveFilterState,
  FilterDraftState,
  TableFilterSource,
  TableFilterState,
  TableFilterMeta,
  TableMetaQueryString,
  UseTableFiltersOptions,
} from './hooks/useTableFilters.svelte.js';

export type {
  ImageConfig,
  ImagePosition,
  ImageSize,
  PaginatedResults,
  PaginationType,
  PaginatorLink,
  TableDefinition,
  TableAction,
  TableEmptyState,
  TableErrorRetryAction,
  TableErrorState,
  TableColumn,
  TableFilter,
  TableFilterLayout,
  TableFilterOption,
  TableFilterType,
  TableFilterValue,
  TableFiltersPayload,
  TableFiltersState,
  TablePagination,
  TableResource,
  TableRow,
  TableRowKey,
  TableSorting,
  TableState,
  TableViewMode,
  TableViewsConfig,
  ColumnEditor,
  ColumnEditorOption,
  EditableRowMetadata,
  CellUpdatedPayload,
  CardColumnUpdatedPayload,
  KanbanCapabilities,
  KanbanCardAllowed,
  KanbanCardPayload,
  KanbanCardClickPayload,
  KanbanCardColumnClickPayload,
  KanbanColumnPagination,
  KanbanColumnPayload,
  KanbanPayload,
  KanbanPaginationMode,
} from './types/table.js';
