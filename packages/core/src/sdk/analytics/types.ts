import type { Item } from '@faststore/sdk'

type AdditionalItemProperties = {
  product_reference_id: string | null
  item_variant_name: string | null
}

export type AnalyticsItem = Item & AdditionalItemProperties

export interface SearchSelectItemParams {
  url: string
  items: Array<{
    item_id?: string
    item_variant?: string
    index: number
  }>
}

export interface SearchSelectItemEvent {
  name: 'search_select_item'
  params: SearchSelectItemParams
}

export interface IntelligentSearchQueryParams {
  url: string
  locale: string
  term: string
  logicalOperator: string
  isTermMisspelled: boolean
  totalCount: number
}

export interface IntelligentSearchQueryEvent {
  name: 'intelligent_search_query'
  params: IntelligentSearchQueryParams
}

export interface IntelligentSearchAutocompleteQueryParams {
  url: string
  locale: string
  term: string
  logicalOperator: string
  isTermMisspelled: boolean
  totalCount: number
}

export interface IntelligentSearchAutocompleteQueryEvent {
  name: 'intelligent_search_autocomplete_query'
  params: IntelligentSearchAutocompleteQueryParams
}

export interface IntelligentSearchAutocompleteClickParams {
  term: string
  url?: string
  position?: number
  productId?: string
}

export interface IntelligentSearchAutocompleteClickEvent {
  name: 'intelligent_search_autocomplete_click'
  params: IntelligentSearchAutocompleteClickParams
}

export type SearchEvents =
  | SearchSelectItemEvent
  | IntelligentSearchQueryEvent
  | IntelligentSearchAutocompleteQueryEvent
  | IntelligentSearchAutocompleteClickEvent

/**
 * My Account order list, *Assigned to me* view. These events never carry
 * buyer names, emails, cookies or tokens.
 */

export interface AssignedOrdersViewParams {
  /** Unfiltered count of orders waiting on the user, or the list total. */
  pending_count: number
  /** Distinct org units among the orders on the rendered page. */
  org_unit_count: number
}

/** *Assigned to me* rendered with at least one row. */
export interface AssignedOrdersViewEvent {
  name: 'assigned_orders_view'
  params: AssignedOrdersViewParams
}

/** *Assigned to me* rendered the approval empty state (not the no-results state). */
export interface AssignedOrdersEmptyEvent {
  name: 'assigned_orders_empty'
  params: Record<string, never>
}

/** *Assigned to me* rendered the error state. */
export interface AssignedOrdersErrorEvent {
  name: 'assigned_orders_error'
  params: Record<string, never>
}

export interface AssignedOrdersSelectOrderParams {
  order_id: string
  /**
   * The order's org unit differs from the user's. `false` when either org
   * unit is unknown.
   */
  is_other_org_unit: boolean
}

/** A row was selected in *Assigned to me*. */
export interface AssignedOrdersSelectOrderEvent {
  name: 'assigned_orders_select_order'
  params: AssignedOrdersSelectOrderParams
}

export type AssignedOrdersEvents =
  | AssignedOrdersViewEvent
  | AssignedOrdersEmptyEvent
  | AssignedOrdersErrorEvent
  | AssignedOrdersSelectOrderEvent

/**
 * RC event types
 * Types copied from Request Capture App: https://github.com/vtex/request-capture-app/blob/1becac32c002cb03a57bf36c8a7f9400eab8b933/react/typings/rcevents.d.ts
 */

export type HomeView = {}

export interface CategoryView {
  departmentId?: string
  departmentName?: string
  categoryId?: string
  categoryName?: string
}

export interface DepartmentView {
  departmentId?: string
  departmentName?: string
}

export interface InternalSiteSearchView {
  siteSearchTerm?: string // e.g.: "areia"
  siteSearchForm?: string // e.g.: "/gatos/ambiente--gatos/caixa-de-areia/areia?PS=20"
  siteSearchCategory?: string // e.g.: "10000283"
  siteSearchResults?: number // e.g.: 26
}

type SkuId = string

export interface ProductView {
  skuStockOutFromProductDetail: string[]
  productId: string
  productReferenceId: string
  productEans: string[]
  skuStocks: Record<SkuId, number>
  productName: string
  productBrandId: string
  productBrandName: string
  productDepartmentId: string
  productDepartmentName: string
  productCategoryId: string
  productCategoryName: string
  productListPrice: number
  productPrice: number
  sellerId: string
  sellerIds: string // e.g.: "00443713,04412311,1"
}

export type OtherView = {}
