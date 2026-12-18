/* eslint-disable */
import { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
export type Maybe<T> = T | null;
export type InputMaybe<T> = T | null | undefined;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  /**
   * Example:
   *
   * ```json
   * {
   *   Color: 'Red', Size: '42'
   * }
   * ```
   */
  ActiveVariations: { input: any; output: any; }
  /**
   * Example:
   *
   * ```json
   * {
   *   Color: [
   *     {
   *       src: "https://storecomponents.vtexassets.com/...",
   *       alt: "...",
   *       label: "...",
   *       value: "..."
   *     },
   *     {
   *       src: "https://storecomponents.vtexassets.com/...",
   *       alt: "...",
   *       label: "...",
   *       value: "..."
   *     }
   *   ],
   *   Size: [
   *     {
   *       src: "https://storecomponents.vtexassets.com/...",
   *       alt: "...",
   *       label: "...",
   *       value: "..."
   *     }
   *   ]
   * }
   * ```
   */
  FormattedVariants: { input: any; output: any; }
  JSONObject: { input: any; output: any; }
  /** A string or the string representation of an object (a stringified object). */
  ObjectOrString: { input: any; output: any; }
  /**
   * Example:
   *
   * ```json
   * {
   *   'Color-Red-Size-40': 'classic-shoes-37'
   * }
   * ```
   */
  SlugsMap: { input: any; output: any; }
  /**
   * Example:
   *
   * ```json
   * {
   *   Color: [ "Red", "Blue", "Green" ],
   *   Size: [ "40", "41" ]
   * }
   * ```
   */
  VariantsByName: { input: any; output: any; }
};

/** Address information. */
export type Address = {
  /** Address city */
  city: Maybe<Scalars['String']['output']>;
  /** Address complement */
  complement: Maybe<Scalars['String']['output']>;
  /** Address country */
  country: Maybe<Scalars['String']['output']>;
  /** Address geoCoordinates */
  geoCoordinates: Maybe<Array<Maybe<Scalars['Float']['output']>>>;
  /** Address neighborhood */
  neighborhood: Maybe<Scalars['String']['output']>;
  /** Address number */
  number: Maybe<Scalars['String']['output']>;
  /** Address postal code */
  postalCode: Maybe<Scalars['String']['output']>;
  /** Address reference */
  reference: Maybe<Scalars['String']['output']>;
  /** Address state */
  state: Maybe<Scalars['String']['output']>;
  /** Address street */
  street: Maybe<Scalars['String']['output']>;
};

/** Advertisement information about a specific product in a campaign */
export type Advertisement = {
  /** Cost of the action, usually Cost Per Click. */
  actionCost: Scalars['Float']['output'];
  /** Advertiser ID of the product. */
  adId: Scalars['String']['output'];
  /** Advertiser Request ID. */
  adRequestId: Scalars['String']['output'];
  /** Advertiser Response ID. */
  adResponseId: Scalars['String']['output'];
  /** Campaign ID. */
  campaignId: Scalars['String']['output'];
};

export type AvailableDeliveryWindows = {
  /** Available delivery window end date in UTC */
  endDateUtc: Maybe<Scalars['String']['output']>;
  /** Available delivery window list price */
  listPrice: Maybe<Scalars['Int']['output']>;
  /** Available delivery window price */
  price: Maybe<Scalars['Int']['output']>;
  /** Available delivery window start date in UTC */
  startDateUtc: Maybe<Scalars['String']['output']>;
  /** Available delivery window tax */
  tax: Maybe<Scalars['Int']['output']>;
};

export type BusinessHour = {
  /** Business hour closing time. */
  closingTime: Maybe<Scalars['String']['output']>;
  /** Number that represents the day of the week. */
  dayOfWeek: Maybe<Scalars['Int']['output']>;
  /** Business hour opening time. */
  openingTime: Maybe<Scalars['String']['output']>;
};

/**
 * Whether a saved card is personally owned by the buyer or shared by their
 * Organization/Contract. Resolved server-side by the Saved-cards service from
 * the buyer's `useAdHocCard` role — never inferred client-side.
 */
export type CardOrigin =
  | 'personal'
  | 'shared';

/** Commercial Authorization dimension status. */
export type CommercialAuthorizationDimensionStatus = {
  /** Creation date. */
  creationDate: Scalars['String']['output'];
  /** Creation environment. */
  creationEnvironment: Scalars['String']['output'];
  /** Creation version. */
  creationVersion: Scalars['String']['output'];
  /** Dimension status ID. */
  id: Scalars['String']['output'];
  /** Dimension status name. */
  name: Scalars['String']['output'];
  /** Priority level. */
  priority: Scalars['Int']['output'];
  /** Indicates if all rules acceptance is required. */
  requireAllRulesAcceptance: Scalars['Boolean']['output'];
  /** Collection of rules for this dimension. */
  ruleCollection: Array<CommercialAuthorizationRule>;
  /** Dimension score. */
  score: Scalars['Float']['output'];
  /** Indicates if simulation should be performed. */
  shouldSimulate: Scalars['Boolean']['output'];
  /** Current status of the dimension. */
  status: CommercialAuthorizationStatus;
  /** Unit ID, if applicable. */
  unitId: Maybe<Scalars['String']['output']>;
};

/** Commercial Authorization item. */
export type CommercialAuthorizationItem = {
  /** Additional information as key-value pairs. */
  additionalInfo: Scalars['JSONObject']['output'];
  /** Item ID. */
  id: Scalars['String']['output'];
  /** Item price. */
  price: Scalars['Float']['output'];
  /** Item quantity. */
  quantity: Scalars['Int']['output'];
  /** Item SKU. */
  sku: Scalars['String']['output'];
  /** Total manual discount applied. */
  totalManualDiscount: Scalars['Float']['output'];
  /** Total system discount applied. */
  totalSystemDiscount: Scalars['Float']['output'];
};

/** Commercial Authorization response. */
export type CommercialAuthorizationResponse = {
  /** Additional information as key-value pairs. */
  additionalInfo: Scalars['JSONObject']['output'];
  /** Callback endpoint URL. */
  callbackEndpoint: Scalars['String']['output'];
  /** Creation environment. */
  creationEnvironment: Scalars['String']['output'];
  /** Creation version. */
  creationVersion: Scalars['String']['output'];
  /** Dimension status information. */
  dimensionStatus: Array<CommercialAuthorizationDimensionStatus>;
  /** Commercial Authorization ID. */
  id: Scalars['String']['output'];
  /** Collection of items in the commercial authorization. */
  itemCollection: Array<CommercialAuthorizationItem>;
  /** Marketplace payment value. */
  marketPlacePaymentValue: Scalars['Float']['output'];
  /** Order ID associated with the commercial authorization. */
  orderId: Scalars['String']['output'];
  /** Current status of the commercial authorization. */
  status: CommercialAuthorizationStatus;
  /** Total order value desired by the seller. */
  totalOrderValueDesiredBySeller: Scalars['Float']['output'];
  /** List of units. */
  units: Array<Scalars['String']['output']>;
  /** User profile ID. */
  userProfileId: Scalars['String']['output'];
  /** Workflow instance ID. */
  workflowInstanceId: Scalars['String']['output'];
};

/** Commercial Authorization rule. */
export type CommercialAuthorizationRule = {
  /** Authorization data, if available. */
  authorizationData: Maybe<CommercialAuthorizationRuleAuthorizationData>;
  /** List of authorized email addresses. */
  authorizedEmails: Array<Scalars['String']['output']>;
  /** DO ID, if applicable. */
  doId: Maybe<Scalars['String']['output']>;
  /** Rule ID. */
  id: Scalars['String']['output'];
  /**
   * Indicates that the user is listed as one of the possible approvers,
   * but does not necessarily mean that he or she is the next in the chain to approve.
   */
  isUserAuthorized: Scalars['Boolean']['output'];
  /**
   * Indicates that the user is next in the approval chain.
   * This means that they must take an approval or rejection action.
   */
  isUserNextAuthorizer: Scalars['Boolean']['output'];
  /** Rule name. */
  name: Scalars['String']['output'];
  /** Indicates if notification is enabled. */
  notification: Scalars['Boolean']['output'];
  /** Rule priority. */
  priority: Scalars['Int']['output'];
  /** Score interval configuration. */
  scoreInterval: CommercialAuthorizationRuleScoreInterval;
  /** Current status of the rule. */
  status: CommercialAuthorizationStatus;
  /** Timeout value. */
  timeout: Scalars['Int']['output'];
  /** Rule trigger configuration. */
  trigger: CommercialAuthorizationRuleTrigger;
};

/** Commercial Authorization rule authorization data. */
export type CommercialAuthorizationRuleAuthorizationData = {
  /** List of authorizers. */
  authorizers: Array<CommercialAuthorizationRuleAuthorizer>;
  /** Indicates if all approvals are required. */
  requireAllApprovals: Scalars['Boolean']['output'];
};

/** Commercial Authorization rule authorizer. */
export type CommercialAuthorizationRuleAuthorizer = {
  /** Authorization date. */
  authorizationDate: Maybe<Scalars['String']['output']>;
  /** Authorizer email. */
  email: Maybe<Scalars['String']['output']>;
  /** Authorizer ID. */
  id: Scalars['String']['output'];
  /** Authorizer type. */
  type: Scalars['String']['output'];
};

/** Commercial Authorization rule score interval. */
export type CommercialAuthorizationRuleScoreInterval = {
  /** Accept score threshold. */
  accept: Scalars['Float']['output'];
  /** Deny score threshold. */
  deny: Scalars['Float']['output'];
};

/** Commercial Authorization rule trigger. */
export type CommercialAuthorizationRuleTrigger = {
  /** Trigger condition. */
  condition: CommercialAuthorizationRuleTriggerCondition;
  /** Trigger effect. */
  effect: CommercialAuthorizationRuleTriggerEffect;
};

/** Commercial Authorization rule trigger condition. */
export type CommercialAuthorizationRuleTriggerCondition = {
  /** Condition type. */
  conditionType: Scalars['Int']['output'];
  /** Condition description. */
  description: Maybe<Scalars['String']['output']>;
  /** Condition expression. */
  expression: Maybe<Scalars['String']['output']>;
  /** Greater than value. */
  greatherThan: Maybe<Scalars['Float']['output']>;
  /** Less than value. */
  lessThan: Maybe<Scalars['Float']['output']>;
};

/** Commercial Authorization rule trigger effect. */
export type CommercialAuthorizationRuleTriggerEffect = {
  /** Effect description. */
  description: Maybe<Scalars['String']['output']>;
  /** Effect type. */
  effectType: Scalars['Int']['output'];
  /** Function path. */
  funcPath: Maybe<Scalars['String']['output']>;
};

/** Commercial Authorization status. */
export type CommercialAuthorizationStatus =
  /** Authorization has been accepted. */
  | 'accepted'
  /** Authorization has been denied. */
  | 'denied'
  /** Authorization is pending. */
  | 'pending';

export type DeliveryIds = {
  /** DeliveryIds courier id */
  courierId: Maybe<Scalars['String']['output']>;
  /** DeliveryIds courier name */
  courierName: Maybe<Scalars['String']['output']>;
  /** DeliveryIds dock id */
  dockId: Maybe<Scalars['String']['output']>;
  /** DeliveryIds quantity */
  quantity: Maybe<Scalars['Int']['output']>;
  /** DeliveryIds warehouse id */
  warehouseId: Maybe<Scalars['String']['output']>;
};

/** Delivery Promise badge. */
export type DeliveryPromiseBadge = {
  /** Badge type. */
  typeName: Maybe<Scalars['String']['output']>;
};

/** Input to get commercial authorizations by order ID. */
export type ICommercialAuthorizationByOrderId = {
  /** Order ID to get commercial authorizations for. */
  orderId: Scalars['String']['input'];
};

export type IGeoCoordinates = {
  /** The latitude of the geographic coordinates. */
  latitude: Scalars['Float']['input'];
  /** The longitude of the geographic coordinates. */
  longitude: Scalars['Float']['input'];
};

export type IOrderEntryOperation = {
  objectKey: Scalars['String']['input'];
  orderFormId: InputMaybe<Scalars['String']['input']>;
  sessionToken: InputMaybe<Scalars['String']['input']>;
};

/**
 * Input for uploading a file to the Order Entry Service.
 * The file is transmitted as a Base64-encoded string so it can travel
 * through the standard GraphQL JSON pipeline without multipart support.
 */
export type IOrderEntryUpload = {
  /** Base64-encoded file content. */
  fileContent: Scalars['String']['input'];
  /** Original file name (e.g. "order.csv"). */
  fileName: Scalars['String']['input'];
  /** MIME type of the file (e.g. "text/csv", "image/png"). */
  mimeType: Scalars['String']['input'];
};

/** Person data input to the newsletter. */
export type IPersonNewsletter = {
  /** Person's email. */
  email: Scalars['String']['input'];
  /** Person's name. */
  name: Scalars['String']['input'];
};

/** Input to process order authorization (approve or reject). */
export type IProcessOrderAuthorization = {
  /** Whether the authorization is approved (true) or rejected (false). */
  approved: Scalars['Boolean']['input'];
  /** Dimension ID associated with the authorization. */
  dimensionId: Scalars['String']['input'];
  /** Order authorization ID. */
  orderAuthorizationId: Scalars['String']['input'];
  /** Rule ID associated with the authorization. */
  ruleId: Scalars['String']['input'];
};

/** Input type for setting a new password. */
export type ISetPassword = {
  /** Optional access key for the user, used in some authentication flows. */
  accesskey: InputMaybe<Scalars['String']['input']>;
  /** The current password of the user, required for verification before changing to the new password. */
  currentPassword: Scalars['String']['input'];
  /** The email of the user for whom the password is being set. */
  email: Scalars['String']['input'];
  /** The new password to be set for the user. */
  newPassword: Scalars['String']['input'];
  /** Optional reCAPTCHA token for security verification. */
  recaptcha: InputMaybe<Scalars['String']['input']>;
};

/** Shipping Simulation item input. */
export type IShippingItem = {
  /** ShippingItem ID / Sku. */
  id: Scalars['String']['input'];
  /** Number of items. */
  quantity: Scalars['Int']['input'];
  /** Seller responsible for the ShippingItem. */
  seller: Scalars['String']['input'];
};

export type IStoreB2B = {
  /** Kind of actor, e.g. `buyer-delegate`. `null` outside an impersonation session. */
  actType: InputMaybe<Scalars['String']['input']>;
  /** Identifier of the Delegate acting on behalf of this user. `null` outside an impersonation session. */
  actorId: InputMaybe<Scalars['String']['input']>;
  /** Username or email of the Delegate. `null` outside an impersonation session. */
  actorIdentifier: InputMaybe<Scalars['String']['input']>;
  contractName: InputMaybe<Scalars['String']['input']>;
  customerId: Scalars['String']['input'];
  firstName: InputMaybe<Scalars['String']['input']>;
  isRepresentative: InputMaybe<Scalars['Boolean']['input']>;
  lastName: InputMaybe<Scalars['String']['input']>;
  organizationManager: InputMaybe<Scalars['Boolean']['input']>;
  savedPostalCode: InputMaybe<Scalars['String']['input']>;
  unitId: InputMaybe<Scalars['String']['input']>;
  unitName: InputMaybe<Scalars['String']['input']>;
  userEmail: InputMaybe<Scalars['String']['input']>;
  userName: InputMaybe<Scalars['String']['input']>;
};

/** Shopping cart input. */
export type IStoreCart = {
  /** Order information, including `orderNumber`, `acceptedOffer` and `shouldSplitItem`. */
  order: IStoreOrder;
};

/** Input to create a delegation. The Original Shopper is always the authenticated buyer. */
export type IStoreCreateDelegation = {
  /** Identifier of the user elected as Delegate. */
  delegateUserId: Scalars['String']['input'];
  /** Last day of the delegation (`YYYY-MM-DD`). Omit for an open-ended delegation. */
  endDate: InputMaybe<Scalars['String']['input']>;
  /** First day of the delegation (`YYYY-MM-DD`). */
  startDate: Scalars['String']['input'];
};

export type IStoreCurrency = {
  /** Currency code (e.g: USD). */
  code: Scalars['String']['input'];
  /** Currency symbol (e.g: $). */
  symbol: Scalars['String']['input'];
};

export type IStoreDeliveryMode = {
  /** The delivery channel information of the session. */
  deliveryChannel: Scalars['String']['input'];
  /** The delivery method information of the session. */
  deliveryMethod: Scalars['String']['input'];
  /** The delivery window information of the session. */
  deliveryWindow: InputMaybe<IStoreDeliveryWindow>;
};

/** Delivery window information. */
export type IStoreDeliveryWindow = {
  /** The delivery window end date information. */
  endDate: Scalars['String']['input'];
  /** The delivery window start date information. */
  startDate: Scalars['String']['input'];
};

export type IStoreGeoCoordinates = {
  /** The latitude of the geographic coordinates. */
  latitude: Scalars['Float']['input'];
  /** The longitude of the geographic coordinates. */
  longitude: Scalars['Float']['input'];
};

/** Image input. */
export type IStoreImage = {
  /** Alias for the input image. */
  alternateName: Scalars['String']['input'];
  /** Image input URL. */
  url: Scalars['String']['input'];
};

export type IStoreMarketingData = {
  utmCampaign: InputMaybe<Scalars['String']['input']>;
  utmMedium: InputMaybe<Scalars['String']['input']>;
  utmSource: InputMaybe<Scalars['String']['input']>;
  utmiCampaign: InputMaybe<Scalars['String']['input']>;
  utmiPage: InputMaybe<Scalars['String']['input']>;
  utmiPart: InputMaybe<Scalars['String']['input']>;
};

/** Offer input. */
export type IStoreOffer = {
  /** Information on the item being offered. */
  itemOffered: IStoreProduct;
  /** This is displayed as the "from" price in the context of promotions' price comparison. This may change before it reaches the shelf. */
  listPrice: Scalars['Float']['input'];
  /** Also known as spot price. */
  price: Scalars['Float']['input'];
  /** Signed price token (JWT) from the Pricing Fallback feature, forwarded to Checkout on add-to-cart. */
  priceToken: InputMaybe<Scalars['String']['input']>;
  /** Number of items offered. */
  quantity: Scalars['Int']['input'];
  /** Seller responsible for the offer. */
  seller: IStoreOrganization;
};

/** Order input. */
export type IStoreOrder = {
  /** Array with information on each accepted offer. */
  acceptedOffer: Array<IStoreOffer>;
  /** ID of the order in [VTEX order management](https://help.vtex.com/en/tutorial/license-manager-resources-oms--60QcBsvWeum02cFi3GjBzg#). */
  orderNumber: Scalars['String']['input'];
  /** Indicates whether or not items with attachments should be split. */
  shouldSplitItem: InputMaybe<Scalars['Boolean']['input']>;
};

/** Organization input. */
export type IStoreOrganization = {
  /** Organization ID. */
  identifier: Scalars['String']['input'];
};

/** Client profile data. */
export type IStorePerson = {
  /** Client email. */
  email: Scalars['String']['input'];
  /** Client last name. */
  familyName: Scalars['String']['input'];
  /** Client first name. */
  givenName: Scalars['String']['input'];
  /** Client ID. */
  id: Scalars['String']['input'];
};

/** Product input. Products are variants within product groups, equivalent to VTEX [SKUs](https://help.vtex.com/en/tutorial/what-is-an-sku--1K75s4RXAQyOuGUYKMM68u#). For example, you may have a **Shirt** product group with associated products such as **Blue shirt size L**, **Green shirt size XL** and so on. */
export type IStoreProduct = {
  /** Custom Product Additional Properties. */
  additionalProperty: InputMaybe<Array<IStorePropertyValue>>;
  /** Array of product images. */
  image: Array<IStoreImage>;
  /** Product name. */
  name: Scalars['String']['input'];
  /** Stock Keeping Unit. Merchant-specific ID for the product. */
  sku: Scalars['String']['input'];
};

export type IStorePropertyValue = {
  /** Property name. */
  name: Scalars['String']['input'];
  /** Property id. This propert changes according to the content of the object. */
  propertyID: InputMaybe<Scalars['String']['input']>;
  /** Property value. May hold a string or the string representation of an object. */
  value: Scalars['ObjectOrString']['input'];
  /** Specifies the nature of the value */
  valueReference: Scalars['ObjectOrString']['input'];
};

/** Selected search facet input. */
export type IStoreSelectedFacet = {
  /** Selected search facet key. */
  key: Scalars['String']['input'];
  /** Selected search facet value. */
  value: Scalars['String']['input'];
};

/** Session input. */
export type IStoreSession = {
  /** Session input address type. */
  addressType: InputMaybe<Scalars['String']['input']>;
  /** Session input b2b. */
  b2b: InputMaybe<IStoreB2B>;
  /** Session input channel. */
  channel: InputMaybe<Scalars['String']['input']>;
  /** Session input city. */
  city: InputMaybe<Scalars['String']['input']>;
  /** Session input country. */
  country: Scalars['String']['input'];
  /** Session input currency. */
  currency: IStoreCurrency;
  /** Session input delivery mode. */
  deliveryMode: InputMaybe<IStoreDeliveryMode>;
  /** Session input geoCoordinates. */
  geoCoordinates: InputMaybe<IStoreGeoCoordinates>;
  /** Session input locale. */
  locale: Scalars['String']['input'];
  /** Marketing information input. */
  marketingData: InputMaybe<IStoreMarketingData>;
  /** Session input person. */
  person: InputMaybe<IStorePerson>;
  /** Session input postal code. */
  postalCode: InputMaybe<Scalars['String']['input']>;
  /** Refresh token after Information. */
  refreshAfter: InputMaybe<Scalars['String']['input']>;
};

/** Input to change the period of a delegation. The Delegate and the owner never change. */
export type IStoreUpdateDelegation = {
  /** New last day of the delegation (`YYYY-MM-DD`). */
  endDate: InputMaybe<Scalars['String']['input']>;
  /** New first day of the delegation (`YYYY-MM-DD`). */
  startDate: InputMaybe<Scalars['String']['input']>;
};

/** Input to the cancel order API. */
export type IUserOrderCancel = {
  /** Customer's email. */
  customerEmail: InputMaybe<Scalars['String']['input']>;
  /** Person's name. */
  orderId: Scalars['String']['input'];
  /** Reason. */
  reason: InputMaybe<Scalars['String']['input']>;
};

export type LogisticsInfo = {
  /** LogisticsInfo itemIndex. */
  itemIndex: Maybe<Scalars['String']['output']>;
  /** LogisticsInfo selectedSla. */
  selectedSla: Maybe<Scalars['String']['output']>;
  /** List of LogisticsInfo ShippingSLA. */
  slas: Maybe<Array<Maybe<ShippingSla>>>;
};

/** Shipping Simulation Logistic Item. */
export type LogisticsItem = {
  /** LogisticsItem availability. */
  availability: Maybe<Scalars['String']['output']>;
  /** LogisticsItem ID / Sku. */
  id: Maybe<Scalars['String']['output']>;
  /** LogisticsItem listPrice. */
  listPrice: Maybe<Scalars['Int']['output']>;
  /** LogisticsItem measurementUnit. */
  measurementUnit: Maybe<Scalars['String']['output']>;
  /** LogisticsItem price. */
  price: Maybe<Scalars['Int']['output']>;
  /** Next date in which price is scheduled to change. If there is no scheduled change, this will be set a year in the future from current time. */
  priceValidUntil: Maybe<Scalars['String']['output']>;
  /** Number of items. */
  quantity: Maybe<Scalars['Int']['output']>;
  requestIndex: Maybe<Scalars['Int']['output']>;
  /** LogisticsItem rewardValue. */
  rewardValue: Maybe<Scalars['Int']['output']>;
  /** Seller responsible for the ShippingItem. */
  seller: Maybe<Scalars['String']['output']>;
  /** List of Sellers. */
  sellerChain: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  /** LogisticsItem sellingPrice. */
  sellingPrice: Maybe<Scalars['Int']['output']>;
  /** LogisticsItem tax. */
  tax: Maybe<Scalars['Int']['output']>;
  /** LogisticsItem unitMultiplier. */
  unitMultiplier: Maybe<Scalars['Int']['output']>;
};

export type MessageFields = {
  /** MessageFields ean. */
  ean: Maybe<Scalars['String']['output']>;
  /** MessageFields item index. */
  itemIndex: Maybe<Scalars['String']['output']>;
  /** MessageFields sku name. */
  skuName: Maybe<Scalars['String']['output']>;
};

export type MessageInfo = {
  /** MessageInfo code. */
  code: Maybe<Scalars['String']['output']>;
  /** MessageInfo fields. */
  fields: Maybe<MessageFields>;
  /** MessageInfo status. */
  status: Maybe<Scalars['String']['output']>;
  /** MessageInfo text. */
  text: Maybe<Scalars['String']['output']>;
};

export type Mutation = {
  /** Cancels user order */
  cancelOrder: Maybe<UserOrderCancel>;
  /** Creates a delegation where the authenticated buyer is the Original Shopper. */
  createDelegation: Scalars['Boolean']['output'];
  /** Process Order Authorization */
  processOrderAuthorization: Maybe<ProcessOrderAuthorizationResponse>;
  /** Revokes a delegation owned by the authenticated buyer. Revocation is one-way. */
  revokeDelegation: Scalars['Boolean']['output'];
  /**
   * Submits an uploaded file for bulk import into a VTEX cart via the Order Entry Service.
   * Returns an operationId to poll for the operation status.
   */
  startOrderEntryOperation: Maybe<StoreOrderEntryOperationResult>;
  /** Starts an anonymous personalization session for the current shopper. */
  startRecommendationSession: Scalars['Boolean']['output'];
  /** Subscribes a new person to the newsletter list. */
  subscribeToNewsletter: Maybe<PersonNewsletter>;
  /** Changes the period of a delegation owned by the authenticated buyer. */
  updateDelegation: Scalars['Boolean']['output'];
  /**
   * Uploads a file to the Order Entry Service and returns the S3 object key.
   * The file must be Base64-encoded and passed via the `data` input.
   * The returned `objectKey` is required to start an order entry operation.
   */
  uploadFileToOrderEntry: Maybe<StoreOrderEntryUploadResult>;
  /** Checks for changes between the cart presented in the UI and the cart stored in the ecommerce platform. If changes are detected, it returns the cart stored on the platform. Otherwise, it returns `null`. */
  validateCart: Maybe<StoreCart>;
  /** Updates a web session with the specified values. */
  validateSession: Maybe<StoreSession>;
};


export type MutationCancelOrderArgs = {
  data: IUserOrderCancel;
};


export type MutationCreateDelegationArgs = {
  data: IStoreCreateDelegation;
};


export type MutationProcessOrderAuthorizationArgs = {
  data: IProcessOrderAuthorization;
};


export type MutationRevokeDelegationArgs = {
  id: Scalars['ID']['input'];
};


export type MutationStartOrderEntryOperationArgs = {
  data: IOrderEntryOperation;
};


export type MutationSubscribeToNewsletterArgs = {
  data: IPersonNewsletter;
};


export type MutationUpdateDelegationArgs = {
  data: IStoreUpdateDelegation;
  id: Scalars['ID']['input'];
};


export type MutationUploadFileToOrderEntryArgs = {
  data: IOrderEntryUpload;
};


export type MutationValidateCartArgs = {
  cart: IStoreCart;
  session: InputMaybe<IStoreSession>;
};


export type MutationValidateSessionArgs = {
  search: Scalars['String']['input'];
  session: IStoreSession;
};

/** Newsletter information. */
export type PersonNewsletter = {
  /** Person's ID in the newsletter list. */
  id: Scalars['String']['output'];
};

export type PickupAddress = {
  /** PickupAddress address id. */
  addressId: Maybe<Scalars['String']['output']>;
  /** PickupAddress address type. */
  addressType: Maybe<Scalars['String']['output']>;
  /** PickupAddress city. */
  city: Maybe<Scalars['String']['output']>;
  /** PickupAddress complement. */
  complement: Maybe<Scalars['String']['output']>;
  /** PickupAddress country. */
  country: Maybe<Scalars['String']['output']>;
  /** PickupAddress geo coordinates. */
  geoCoordinates: Maybe<Array<Maybe<Scalars['Float']['output']>>>;
  /** PickupAddress neighborhood. */
  neighborhood: Maybe<Scalars['String']['output']>;
  /** PickupAddress number. */
  number: Maybe<Scalars['String']['output']>;
  /** PickupAddress postal code. */
  postalCode: Maybe<Scalars['String']['output']>;
  /** PickupAddress receiver name. */
  receiverName: Maybe<Scalars['String']['output']>;
  /** PickupAddress reference. */
  reference: Maybe<Scalars['String']['output']>;
  /** PickupAddress state. */
  state: Maybe<Scalars['String']['output']>;
  /** PickupAddress street. */
  street: Maybe<Scalars['String']['output']>;
};

export type PickupPointAddress = {
  /** Address city. */
  city: Maybe<Scalars['String']['output']>;
  /** Address neighborhood. */
  neighborhood: Maybe<Scalars['String']['output']>;
  /** Address number. */
  number: Maybe<Scalars['String']['output']>;
  /** Address postal code. */
  postalCode: Maybe<Scalars['String']['output']>;
  /** Address state. */
  state: Maybe<Scalars['String']['output']>;
  /** Address street. */
  street: Maybe<Scalars['String']['output']>;
};

export type PickupPointDistance = {
  /** Pickup point address. */
  address: Maybe<PickupPointAddress>;
  /** Pickup point business hours. */
  businessHours: Maybe<Array<Maybe<BusinessHour>>>;
  /** Pickup point distance. */
  distance: Maybe<Scalars['Float']['output']>;
  /** Whether the pickup point is active. */
  isActive: Maybe<Scalars['Boolean']['output']>;
  /** Pickup point ID. */
  pickupId: Maybe<Scalars['String']['output']>;
  /** Pickup point name. */
  pickupName: Maybe<Scalars['String']['output']>;
};

export type PickupPoints = {
  /** List of pickup point distances for the given location. */
  pickupPointDistances: Maybe<Array<Maybe<PickupPointDistance>>>;
  /**
   * Not returned by Intelligent Search pickup-point-availability. Always null.
   * @deprecated Not returned by Intelligent Search pickup-point-availability. Always null.
   */
  pickupPointsHash: Maybe<Scalars['String']['output']>;
};

export type PickupStoreInfo = {
  /** PickupStoreInfo additional information. */
  additionalInfo: Maybe<Scalars['String']['output']>;
  /** PickupStoreInfo address. */
  address: Maybe<PickupAddress>;
  /** PickupStoreInfo dock id. */
  dockId: Maybe<Scalars['String']['output']>;
  /** PickupStoreInfo friendly name. */
  friendlyName: Maybe<Scalars['String']['output']>;
  /** Information if the store has pickup enable. */
  isPickupStore: Maybe<Scalars['Boolean']['output']>;
};

/** Process Order Authorization response. */
export type ProcessOrderAuthorizationResponse = {
  /** Indicates if authorization is pending for other authorizers. */
  isPendingForOtherAuthorizer: Scalars['Boolean']['output'];
  /** The updated rule for authorization, if any. */
  ruleForAuthorization: Maybe<ProcessOrderAuthorizationRule>;
};

/** Extended Commercial Authorization rule with additional process context. */
export type ProcessOrderAuthorizationRule = {
  /** Dimension ID. */
  dimensionId: Scalars['String']['output'];
  /** Order authorization ID. */
  orderAuthorizationId: Scalars['String']['output'];
  /** Base rule information. */
  rule: CommercialAuthorizationRule;
};

export type ProductCountResult = {
  /** Total product count. */
  total: Scalars['Int']['output'];
};

export type Profile = {
  /** Collection of user's address */
  addresses: Maybe<Array<Maybe<ProfileAddress>>>;
};

export type ProfileAddress = {
  /** ProfileAddress address name/id. */
  addressName: Maybe<Scalars['String']['output']>;
  /** ProfileAddress address type. */
  addressType: Maybe<Scalars['String']['output']>;
  /** ProfileAddress city. */
  city: Maybe<Scalars['String']['output']>;
  /** ProfileAddress complement. */
  complement: Maybe<Scalars['String']['output']>;
  /** ProfileAddress country. */
  country: Maybe<Scalars['String']['output']>;
  /** ProfileAddress geo coordinate. */
  geoCoordinate: Maybe<Array<Maybe<Scalars['Float']['output']>>>;
  /** ProfileAddress neighborhood. */
  neighborhood: Maybe<Scalars['String']['output']>;
  /** ProfileAddress number. */
  number: Maybe<Scalars['String']['output']>;
  /** ProfileAddress postal code. */
  postalCode: Maybe<Scalars['String']['output']>;
  /** ProfileAddress receiver name. */
  receiverName: Maybe<Scalars['String']['output']>;
  /** ProfileAddress reference. */
  reference: Maybe<Scalars['String']['output']>;
  /** ProfileAddress state. */
  state: Maybe<Scalars['String']['output']>;
  /** ProfileAddress street. */
  street: Maybe<Scalars['String']['output']>;
};

export type Query = {
  /** Returns the account profile information for the current authenticated user (b2b or b2c user). */
  accountProfile: StoreAccountProfile;
  /** Returns information about all collections. */
  allCollections: StoreCollectionConnection;
  /** Returns information about all products. */
  allProducts: StoreProductConnection;
  /**
   * Lists the commercial contracts associated with the given Organization Unit,
   * resolved to human-readable corporate names. Governed: only contracts associated
   * with the authenticated buyer's Organization Unit are returned.
   */
  availableContracts: Array<StoreContract>;
  /** Returns the details of a collection based on the collection slug. */
  collection: StoreCollection;
  /** Compares the roles of the authenticated buyer with those of a user about to be elected as Delegate. */
  compareDelegateRoles: StoreDelegateRoleComparison;
  /**
   * Whether the current user holds the ad-hoc card platform permission, which
   * gates personal card management for Unit/Contract-affiliated buyers.
   *
   * Resolved from the user's roles by License Manager — it is not a session token
   * claim. Fails open (`true`) when the permission service is unreachable, so an
   * outage never locks buyers out of their own cards.
   */
  hasAdHocCardAccess: Scalars['Boolean']['output'];
  /** Returns whether the current authenticated user belongs to a B2B organization unit. */
  isOrganizationMember: Scalars['Boolean']['output'];
  /** Returns the list of saved credit cards for the current user. */
  listCreditCards: Maybe<SavedCardListResult>;
  /**
   * Returns the users of the buyer's organization who can be elected as Delegate.
   * The authenticated buyer is never part of the result.
   */
  listDelegateCandidates: Array<StoreDelegateCandidate>;
  /**
   * Returns the delegations of the authenticated buyer: `grantee` lists who can act on their behalf
   * (only delegations where the buyer is the Original Shopper) and `granter` lists who they can act on behalf of.
   */
  listDelegations: StoreDelegationsResult;
  /** Returns the list of Orders that the User can view. */
  listUserOrders: Maybe<UserOrderListMinimalResult>;
  /** Returns the list of Quotes that the authenticated Buyer can view. */
  listUserQuotes: Maybe<UserQuoteListResult>;
  /** Returns the status of an Order Entry Service operation by its ID. */
  orderEntryOperation: Maybe<StoreOrderEntryOperationStatus>;
  /** Returns the items in an orderForm by its ID. */
  orderFormItems: Array<StoreOrderFormCartItem>;
  /** Returns pickup points that have products available for the shopper location and sales channel. */
  pickupPoints: Maybe<PickupPoints>;
  /** Returns the details of a product based on the specified locator. */
  product: StoreProduct;
  /** Returns the total product count information based on a specific location accessible through the VTEX segment cookie. */
  productCount: Maybe<ProductCountResult>;
  /** Returns information about selected products. */
  products: Array<StoreProduct>;
  /** Returns information about the profile. */
  profile: Maybe<Profile>;
  /** Returns personalized product recommendations for a given campaign. */
  recommendations: RecommendationResponse;
  /** Returns if there's a redirect for a search. */
  redirect: Maybe<StoreRedirect>;
  /** Returns the result of a product, facet, or suggestion search. */
  search: StoreSearchResult;
  /** Returns a list of sellers available for a specific localization. */
  sellers: Maybe<SellersData>;
  /** Returns information about shipping simulation. */
  shipping: Maybe<ShippingData>;
  /** Returns information about the current user details. */
  userDetails: StoreUserDetails;
  /** Returns information about the Details of an User Order. */
  userOrder: Maybe<UserOrderResult>;
  /** Returns information about the user validation. */
  validateUser: Maybe<ValidateUserData>;
};


export type QueryAllCollectionsArgs = {
  after: InputMaybe<Scalars['String']['input']>;
  first: Scalars['Int']['input'];
};


export type QueryAllProductsArgs = {
  after: InputMaybe<Scalars['String']['input']>;
  first: Scalars['Int']['input'];
};


export type QueryAvailableContractsArgs = {
  orgUnitId: Scalars['String']['input'];
};


export type QueryCollectionArgs = {
  slug: Scalars['String']['input'];
};


export type QueryCompareDelegateRolesArgs = {
  delegateUserId: Scalars['String']['input'];
};


export type QueryListUserOrdersArgs = {
  clientEmail: InputMaybe<Scalars['String']['input']>;
  dateFinal: InputMaybe<Scalars['String']['input']>;
  dateInitial: InputMaybe<Scalars['String']['input']>;
  page: InputMaybe<Scalars['Int']['input']>;
  pendingMyApproval: InputMaybe<Scalars['Boolean']['input']>;
  perPage: InputMaybe<Scalars['Int']['input']>;
  status: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
  text: InputMaybe<Scalars['String']['input']>;
};


export type QueryListUserQuotesArgs = {
  createdAtFrom: InputMaybe<Scalars['String']['input']>;
  createdAtTo: InputMaybe<Scalars['String']['input']>;
  expiresAtFrom: InputMaybe<Scalars['String']['input']>;
  expiresAtTo: InputMaybe<Scalars['String']['input']>;
  label: InputMaybe<Scalars['String']['input']>;
  page: InputMaybe<Scalars['Int']['input']>;
  perPage: InputMaybe<Scalars['Int']['input']>;
  status: InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>;
};


export type QueryOrderEntryOperationArgs = {
  operationId: Scalars['String']['input'];
};


export type QueryOrderFormItemsArgs = {
  orderFormId: Scalars['String']['input'];
};


export type QueryPickupPointsArgs = {
  channel: InputMaybe<Scalars['String']['input']>;
  country: InputMaybe<Scalars['String']['input']>;
  geoCoordinates: InputMaybe<IStoreGeoCoordinates>;
  postalCode: InputMaybe<Scalars['String']['input']>;
};


export type QueryProductArgs = {
  locator: Array<IStoreSelectedFacet>;
};


export type QueryProductCountArgs = {
  term: InputMaybe<Scalars['String']['input']>;
};


export type QueryProductsArgs = {
  productIds: Array<Scalars['String']['input']>;
};


export type QueryProfileArgs = {
  id: Scalars['String']['input'];
};


export type QueryRecommendationsArgs = {
  campaignVrn: Scalars['String']['input'];
  products: InputMaybe<Array<Scalars['String']['input']>>;
  userId: InputMaybe<Scalars['String']['input']>;
};


export type QueryRedirectArgs = {
  selectedFacets: InputMaybe<Array<IStoreSelectedFacet>>;
  term: InputMaybe<Scalars['String']['input']>;
};


export type QuerySearchArgs = {
  after: InputMaybe<Scalars['String']['input']>;
  first: Scalars['Int']['input'];
  selectedFacets: InputMaybe<Array<IStoreSelectedFacet>>;
  sort?: InputMaybe<StoreSort>;
  sponsoredCount: InputMaybe<Scalars['Int']['input']>;
  term?: InputMaybe<Scalars['String']['input']>;
};


export type QuerySellersArgs = {
  country: Scalars['String']['input'];
  geoCoordinates: InputMaybe<IGeoCoordinates>;
  postalCode: InputMaybe<Scalars['String']['input']>;
  salesChannel: InputMaybe<Scalars['String']['input']>;
};


export type QueryShippingArgs = {
  country: Scalars['String']['input'];
  items: Array<IShippingItem>;
  postalCode: Scalars['String']['input'];
};


export type QueryUserOrderArgs = {
  orderId: Scalars['String']['input'];
};

export type RecommendationCampaign = {
  id: Scalars['String']['output'];
  title: Maybe<Scalars['String']['output']>;
  type: Scalars['String']['output'];
};

export type RecommendationResponse = {
  campaign: RecommendationCampaign;
  correlationId: Scalars['String']['output'];
  products: Array<StoreProduct>;
};

export type SkuSpecificationField = {
  id: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  originalName: Maybe<Scalars['String']['output']>;
};

export type SkuSpecificationValue = {
  fieldId: Maybe<Scalars['String']['output']>;
  id: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  originalName: Maybe<Scalars['String']['output']>;
};

/** A saved payment card returned by the Saved-cards service. */
export type SavedCard = {
  /** Account identifier that owns the card. */
  accountId: Maybe<Scalars['String']['output']>;
  /** First digits of the card (BIN). */
  bin: Maybe<Scalars['String']['output']>;
  /**
   * Buyer- or admin-assigned nickname for the card (e.g. "Team lunch card"), when
   * the Saved-cards service has one on file. Absent for most cards — callers
   * should fall back to `paymentSystemName` for display.
   */
  cardLabel: Maybe<Scalars['String']['output']>;
  /** Masked card number, per PCI display rules. */
  cardNumber: Maybe<Scalars['String']['output']>;
  /** Whether this card is active. */
  isActive: Maybe<Scalars['Boolean']['output']>;
  /** Whether this card is the account default. */
  isDefault: Maybe<Scalars['Boolean']['output']>;
  /**
   * Whether this card is personally owned by the buyer or shared by their
   * Organization/Contract.
   */
  origin: CardOrigin;
  /** Numeric payment system identifier. */
  paymentSystem: Maybe<Scalars['String']['output']>;
  /** Human-readable payment system name (e.g. Visa, Mastercard). */
  paymentSystemName: Maybe<Scalars['String']['output']>;
};

/** Result of listing the current user's saved credit cards. */
export type SavedCardListResult = {
  /** The list of saved credit cards. */
  list: Maybe<Array<SavedCard>>;
};

/** Search result. */
export type SearchMetadata = {
  /** Indicates how the search engine corrected the misspelled word by using fuzzy logic. */
  fuzzy: Maybe<Scalars['String']['output']>;
  /** Indicates if the search term was misspelled. */
  isTermMisspelled: Scalars['Boolean']['output'];
  /** Logical operator used to run the search. */
  logicalOperator: Scalars['String']['output'];
};

/** Information of sellers. */
export type SellerInfo = {
  /** Identification of the seller */
  id: Maybe<Scalars['String']['output']>;
  /** Logo of the seller */
  logo: Maybe<Scalars['String']['output']>;
  /** Name of the seller */
  name: Maybe<Scalars['String']['output']>;
};

/** Regionalization with sellers information. */
export type SellersData = {
  /** Identification of region. */
  id: Maybe<Scalars['String']['output']>;
  /** List of sellers. */
  sellers: Maybe<Array<Maybe<SellerInfo>>>;
};

/** Response type for setting a new password. */
export type SetPasswordResponse = {
  /** Message providing additional information about the operation. */
  message: Maybe<Scalars['String']['output']>;
  /** Indicates whether the password was successfully set. */
  success: Scalars['Boolean']['output'];
};

/** Shipping Simulation information. */
export type ShippingData = {
  /** Address information. */
  address: Maybe<Address>;
  /** List of LogisticsItem. */
  items: Maybe<Array<Maybe<LogisticsItem>>>;
  /** List of LogisticsInfo. */
  logisticsInfo: Maybe<Array<Maybe<LogisticsInfo>>>;
  /** List of MessageInfo. */
  messages: Maybe<Array<Maybe<MessageInfo>>>;
};

export type ShippingSla = {
  /** ShippingSLA available delivery windows. */
  availableDeliveryWindows: Maybe<Array<Maybe<AvailableDeliveryWindows>>>;
  /** ShippingSLA carrier. */
  carrier: Maybe<Scalars['String']['output']>;
  /** ShippingSLA delivery channel. */
  deliveryChannel: Maybe<Scalars['String']['output']>;
  /** List of ShippingSLA delivery ids. */
  deliveryIds: Maybe<Array<Maybe<DeliveryIds>>>;
  /** ShippingSLA friendly name. */
  friendlyName: Maybe<Scalars['String']['output']>;
  /** ShippingSLA id. */
  id: Maybe<Scalars['String']['output']>;
  /**
   * ShippingSLA localized shipping estimate.
   * Note: this will always return a localized string for locale `en-US`.
   */
  localizedEstimates: Maybe<Scalars['String']['output']>;
  /** ShippingSLA name. */
  name: Maybe<Scalars['String']['output']>;
  /** ShippingSLA pickup distance. */
  pickupDistance: Maybe<Scalars['Float']['output']>;
  /** ShippingSLA pickup point id. */
  pickupPointId: Maybe<Scalars['String']['output']>;
  /** ShippingSLA pickup store info. */
  pickupStoreInfo: Maybe<PickupStoreInfo>;
  /** ShippingSLA price. */
  price: Maybe<Scalars['Float']['output']>;
  /** ShippingSLA shipping estimate. */
  shippingEstimate: Maybe<Scalars['String']['output']>;
  /** ShippingSLA shipping estimate date. */
  shippingEstimateDate: Maybe<Scalars['String']['output']>;
};

export type SkuSpecification = {
  field: SkuSpecificationField;
  values: Array<SkuSpecificationValue>;
};

export type SkuVariants = {
  /** SKU property values for the current SKU. */
  activeVariations: Maybe<Scalars['ActiveVariations']['output']>;
  /** All available options for each SKU variant property, indexed by their name. */
  allVariantProducts: Maybe<Array<StoreProduct>>;
  /** All available options for each SKU variant property, indexed by their name. */
  allVariantsByName: Maybe<Scalars['VariantsByName']['output']>;
  /**
   * Available options for each varying SKU property, taking into account the
   * `dominantVariantName` property. Returns all available options for the
   * dominant property, and only options that can be combined with its current
   * value for other properties.
   * If `dominantVariantName` is not present, the first variant will be
   * considered the dominant one.
   */
  availableVariations: Maybe<Scalars['FormattedVariants']['output']>;
  /**
   * Maps property value combinations to their respective SKU's slug. Enables
   * us to retrieve the slug for the SKU that matches the currently selected
   * variations in O(1) time.
   * If `dominantVariantName` is not present, the first variant will be
   * considered the dominant one.
   */
  slugsMap: Maybe<Scalars['SlugsMap']['output']>;
};


export type SkuVariantsAvailableVariationsArgs = {
  dominantVariantName: InputMaybe<Scalars['String']['input']>;
};


export type SkuVariantsSlugsMapArgs = {
  dominantVariantName: InputMaybe<Scalars['String']['input']>;
};

export type Specification = {
  name: Scalars['String']['output'];
  originalName: Scalars['String']['output'];
  values: Array<Scalars['String']['output']>;
};

export type SpecificationGroup = {
  name: Scalars['String']['output'];
  originalName: Scalars['String']['output'];
  specifications: Array<Specification>;
};

/** Account profile information. */
export type StoreAccountProfile = {
  email: Maybe<Scalars['String']['output']>;
  id: Maybe<Scalars['String']['output']>;
  name: Maybe<Scalars['String']['output']>;
};

/** Aggregate offer information, for a given SKU that is available to be fulfilled by multiple sellers. */
export type StoreAggregateOffer = {
  /** Highest price among all sellers. */
  highPrice: Scalars['Float']['output'];
  /** Lowest price among all sellers. */
  lowPrice: Scalars['Float']['output'];
  /** Lowest price among all sellers with current taxes. */
  lowPriceWithTaxes: Scalars['Float']['output'];
  /** Number of sellers selling this SKU. */
  offerCount: Scalars['Int']['output'];
  /** Array with information on each available offer. */
  offers: Array<StoreOffer>;
  /** ISO code of the currency used for the offer prices. */
  priceCurrency: Scalars['String']['output'];
};

/** Average rating, based on multiple ratings or reviews. */
export type StoreAggregateRating = {
  /** Value of the aggregate rating. */
  ratingValue: Scalars['Float']['output'];
  /** Total number of ratings. */
  reviewCount: Scalars['Int']['output'];
};

/** information about the author of a product review or rating. */
export type StoreAuthor = {
  /** Author name. */
  name: Scalars['String']['output'];
};

export type StoreB2B = {
  /** Kind of actor, e.g. `buyer-delegate`. `null` outside an impersonation session. */
  actType: Maybe<Scalars['String']['output']>;
  /** Identifier of the Delegate acting on behalf of this user. `null` outside an impersonation session. */
  actorId: Maybe<Scalars['String']['output']>;
  /** Username or email of the Delegate. `null` outside an impersonation session. */
  actorIdentifier: Maybe<Scalars['String']['output']>;
  contractName: Maybe<Scalars['String']['output']>;
  customerId: Scalars['String']['output'];
  firstName: Maybe<Scalars['String']['output']>;
  /** @deprecated Always true when `b2b` is set: a B2B session is identified by `unitId` and `customerId`. Check that `b2b` is not null instead. Scheduled for removal in the next major. */
  isRepresentative: Maybe<Scalars['Boolean']['output']>;
  lastName: Maybe<Scalars['String']['output']>;
  organizationManager: Maybe<Scalars['Boolean']['output']>;
  savedPostalCode: Maybe<Scalars['String']['output']>;
  unitId: Maybe<Scalars['String']['output']>;
  unitName: Maybe<Scalars['String']['output']>;
  userEmail: Maybe<Scalars['String']['output']>;
  userName: Maybe<Scalars['String']['output']>;
};

/** Brand of a given product. */
export type StoreBrand = {
  /** Brand name. */
  name: Scalars['String']['output'];
};

/** List of items consisting of chain linked web pages, ending with the current page. */
export type StoreBreadcrumbList = {
  /** Array with breadcrumb elements. */
  itemListElement: Array<StoreListItem>;
  /** Number of breadcrumbs in the list. */
  numberOfItems: Scalars['Int']['output'];
};

/** Shopping cart information. */
export type StoreCart = {
  /** List of shopping cart messages. */
  messages: Array<StoreCartMessage>;
  /** Order information, including `orderNumber`, `acceptedOffer` and `shouldSplitItem`. */
  order: StoreOrder;
};

/** Shopping cart message. */
export type StoreCartMessage = {
  /** Shopping cart message status, which can be `INFO`, `WARNING` or `ERROR`. */
  status: StoreStatus;
  /** Shopping cart message text. */
  text: Scalars['String']['output'];
};

/** Product collection information. */
export type StoreCollection = {
  /** List of items consisting of chain linked web pages, ending with the current page. */
  breadcrumbList: StoreBreadcrumbList;
  /**
   * Slug the catalog resolves for the requested locale, lowercased.
   * Meant for the page's canonical URL: `slug` echoes the path the shopper
   * visited, and by-linkid matches case-insensitively, so without this every
   * casing variant would claim to be canonical. Unlike `otherLocales`, it may fall
   * back to a slug registered for another locale, so it must never be used to
   * build hreflang annotations.
   */
  canonicalSlug: Maybe<Scalars['String']['output']>;
  /** Collection ID. */
  id: Scalars['ID']['output'];
  /** Collection meta information. Used for search. */
  meta: StoreCollectionMeta;
  /**
   * Localized versions of this collection for all available locales.
   * Only announces slugs the catalog has registered for each locale, so it is safe
   * to build hreflang annotations from. Only populated when localization is
   * enabled.
   */
  otherLocales: Maybe<Array<StoreCollectionLocale>>;
  /** Meta tag data. */
  seo: StoreSeo;
  /** Corresponding collection URL slug, with which to retrieve this entity. */
  slug: Scalars['String']['output'];
  /** Collection type. */
  type: StoreCollectionType;
};

/** Collection connections, including pagination information and collections returned by the query. */
export type StoreCollectionConnection = {
  /** Array with collection connection page edges, each containing a collection and a corresponding cursor.. */
  edges: Array<StoreCollectionEdge>;
  /** Collection pagination information. */
  pageInfo: StorePageInfo;
};

/** Each collection edge contains a `node`, with product collection information, and a `cursor`, that can be used as a reference for pagination. */
export type StoreCollectionEdge = {
  /** Collection cursor. Used as pagination reference. */
  cursor: Scalars['String']['output'];
  /** Each collection node contains the information of a product collection returned by the query. */
  node: StoreCollection;
};

/** Product collection facet, used for search. */
export type StoreCollectionFacet = {
  /** Facet key. */
  key: Scalars['String']['output'];
  /** Facet value. */
  value: Scalars['String']['output'];
};

/** Localized collection data for a specific locale. */
export type StoreCollectionLocale = {
  /** Locale code (e.g. "pt-BR", "it-IT"). */
  locale: Scalars['String']['output'];
  /** Localized collection slug (e.g. "vestuario/camisetas"). */
  slug: Scalars['String']['output'];
};

/** Collection meta information. Used for search. */
export type StoreCollectionMeta = {
  /** List of selected collection facets. */
  selectedFacets: Array<StoreCollectionFacet>;
};

/**
 * Product collection type. Possible values are `Department`, `Category`, `Brand` or `Collection`.
 *
 * `SubCategory` and `Cluster` are still declared for backward compatibility but are
 * deprecated and never returned.
 */
export type StoreCollectionType =
  /** Product brand. */
  | 'Brand'
  /** Second level of product categorization. */
  | 'Category'
  /**
   * Product cluster.
   *
   * Deprecated: never returned — clusters resolve as `Collection`.
   */
  | 'Cluster'
  /** Product collection. */
  | 'Collection'
  /** First level of product categorization. */
  | 'Department'
  /**
   * Third level of product categorization.
   *
   * Deprecated: never returned — third-level categories resolve as `Category`.
   */
  | 'SubCategory';

/** A commercial contract available to a buyer's Organization Unit. */
export type StoreContract = {
  /** Human-readable corporate name of the contract (resolved from MasterData). */
  corporateName: Scalars['String']['output'];
  /** Contract identifier (the contract/scope ID associated with the Organization Unit). */
  id: Scalars['ID']['output'];
  /** Indicates whether this contract is the one currently active in the session. */
  isActive: Scalars['Boolean']['output'];
  /** Indicates whether this contract is the Organization Unit's default contract. */
  isDefault: Scalars['Boolean']['output'];
};

/** Currency information. */
export type StoreCurrency = {
  /** Currency code (e.g: USD). */
  code: Scalars['String']['output'];
  /** Currency symbol (e.g: $). */
  symbol: Scalars['String']['output'];
};

/** A user of the buyer's organization who can be elected as Delegate. */
export type StoreDelegateCandidate = {
  /** Email of the user, when available. */
  email: Maybe<Scalars['String']['output']>;
  /** User identifier. */
  userId: Scalars['String']['output'];
  /** Username of the user, when available. */
  username: Maybe<Scalars['String']['output']>;
};

/** Result of comparing the roles of the authenticated buyer with those of a user elected as Delegate. */
export type StoreDelegateRoleComparison = {
  /**
   * Whether the Delegate holds strictly fewer roles than the buyer, so the delegation grants access beyond
   * their usual permissions. It is `false` when the roles cannot be read: it only drives a non-blocking warning.
   */
  hasFewerRoles: Scalars['Boolean']['output'];
  /**
   * Whether the roles of both users could be read. When `false`, `hasFewerRoles` is not conclusive, so it
   * must not be read as "same roles".
   */
  roleCheckAvailable: Scalars['Boolean']['output'];
};

/** A delegation granted by the authenticated buyer (the Original Shopper) to another user (the Delegate). */
export type StoreDelegation = {
  /** Last day of the delegation (`YYYY-MM-DD`). `null` means open-ended. */
  endDate: Maybe<Scalars['String']['output']>;
  /** Email of the Delegate, when available. */
  granteeEmail: Maybe<Scalars['String']['output']>;
  /** Identifier of the user who can act on behalf of the buyer (the Delegate). */
  granteeUserId: Scalars['String']['output'];
  /** Username of the Delegate, when available. */
  granteeUsername: Maybe<Scalars['String']['output']>;
  /** Delegation identifier. */
  id: Scalars['ID']['output'];
  /** First day of the delegation (`YYYY-MM-DD`). */
  startDate: Scalars['String']['output'];
};

/** Both sides of the authenticated buyer's delegations. */
export type StoreDelegationsResult = {
  /** Delegations granted by the buyer: who can act on their behalf. */
  grantee: Array<StoreDelegation>;
  /** Delegations granted to the buyer: who they can act on behalf of. */
  granter: Array<StoreGrantedDelegation>;
};

/** Delivery mode information. */
export type StoreDeliveryMode = {
  /** The delivery channel information of the session. */
  deliveryChannel: Scalars['String']['output'];
  /** The delivery method information of the session. */
  deliveryMethod: Scalars['String']['output'];
  /** The delivery window information of the session. */
  deliveryWindow: Maybe<StoreDeliveryWindow>;
};

/** Delivery window information. */
export type StoreDeliveryWindow = {
  /** The delivery window end date information. */
  endDate: Scalars['String']['output'];
  /** The delivery window start date information. */
  startDate: Scalars['String']['output'];
};

export type StoreFacet = StoreFacetBoolean | StoreFacetRange;

/** Search facet boolean information. */
export type StoreFacetBoolean = {
  /** Facet key. */
  key: Scalars['String']['output'];
  /** Facet label. */
  label: Scalars['String']['output'];
  /** Array with information on each facet value. */
  values: Array<StoreFacetValueBoolean>;
};

/** Search facet range information. */
export type StoreFacetRange = {
  /** Facet key. */
  key: Scalars['String']['output'];
  /** Facet label. */
  label: Scalars['String']['output'];
  /** Maximum facet range value. */
  max: StoreFacetValueRange;
  /** Minimum facet range value. */
  min: StoreFacetValueRange;
};

/** Search facet type. */
export type StoreFacetType =
  /** Indicates boolean search facet. */
  | 'BOOLEAN'
  /** Indicates range type search facet. */
  | 'RANGE';

/** Information of a specific facet value. */
export type StoreFacetValueBoolean = {
  /** Facet value label. */
  label: Scalars['String']['output'];
  /** Number of items with this facet. */
  quantity: Maybe<Scalars['Int']['output']>;
  /** Indicates whether facet is selected. */
  selected: Scalars['Boolean']['output'];
  /** Facet value. */
  value: Scalars['String']['output'];
};

/** Search facet range value information. Used for minimum and maximum range values. */
export type StoreFacetValueRange = {
  /** Search facet range absolute value. */
  absolute: Scalars['Float']['output'];
  /** Search facet range selected value. */
  selected: Scalars['Float']['output'];
};

/** Geographic coordinates information. */
export type StoreGeoCoordinates = {
  /** The latitude of the geographic coordinates. */
  latitude: Scalars['Float']['output'];
  /** The longitude of the geographic coordinates. */
  longitude: Scalars['Float']['output'];
};

/** A delegation granted to the authenticated buyer by another user: the buyer can act on behalf of the granter. */
export type StoreGrantedDelegation = {
  /** Last day of the delegation (`YYYY-MM-DD`). `null` means open-ended. */
  endDate: Maybe<Scalars['String']['output']>;
  /** Email of the granter, when available. */
  granterEmail: Maybe<Scalars['String']['output']>;
  /** Identifier of the user the buyer can act on behalf of. */
  granterUserId: Scalars['String']['output'];
  /** Username of the granter, when available. */
  granterUsername: Maybe<Scalars['String']['output']>;
  /** Delegation identifier. */
  id: Scalars['ID']['output'];
  /** First day of the delegation (`YYYY-MM-DD`). */
  startDate: Scalars['String']['output'];
};

/** Image. */
export type StoreImage = {
  /** Alias for the image. */
  alternateName: Scalars['String']['output'];
  /** Image URL. */
  url: Scalars['String']['output'];
};

/** Item of a list. */
export type StoreListItem = {
  /** List item value. */
  item: Scalars['String']['output'];
  /** Name of the list item. */
  name: Scalars['String']['output'];
  /** Position of the item in the list. */
  position: Scalars['Int']['output'];
};

/** Marketing information. */
export type StoreMarketingData = {
  utmCampaign: Maybe<Scalars['String']['output']>;
  utmMedium: Maybe<Scalars['String']['output']>;
  utmSource: Maybe<Scalars['String']['output']>;
  utmiCampaign: Maybe<Scalars['String']['output']>;
  utmiPage: Maybe<Scalars['String']['output']>;
  utmiPart: Maybe<Scalars['String']['output']>;
};

/** Offer information. */
export type StoreOffer = {
  /** Offer item availability. */
  availability: Scalars['String']['output'];
  /** Whether this offer is a gift (e.g. free promotional item). */
  isGift: Maybe<Scalars['Boolean']['output']>;
  /** Offer item condition. */
  itemCondition: Scalars['String']['output'];
  /** Information on the item being offered. */
  itemOffered: StoreProduct;
  /** This is displayed as the "from" price in the context of promotions' price comparison. This may change before it reaches the shelf. */
  listPrice: Scalars['Float']['output'];
  /** List price among with current taxes. */
  listPriceWithTaxes: Scalars['Float']['output'];
  /** Also known as spot price. */
  price: Scalars['Float']['output'];
  /** ISO code of the currency used for the offer prices. */
  priceCurrency: Scalars['String']['output'];
  /**
   * Signed price token (JWT) used by the Pricing Fallback feature. When present, it should be
   * forwarded to Checkout on add-to-cart so the platform can trust the offer's price even if
   * the Pricing System is unavailable. May be null when the signing step fails or the feature is disabled.
   */
  priceToken: Maybe<Scalars['String']['output']>;
  /** Next date in which price is scheduled to change. If there is no scheduled change, this will be set a year in the future from current time. */
  priceValidUntil: Scalars['String']['output'];
  /** Also known as spot price with taxes. */
  priceWithTaxes: Scalars['Float']['output'];
  /** Number of items offered. */
  quantity: Scalars['Int']['output'];
  /** Seller responsible for the offer. */
  seller: StoreOrganization;
  /** Computed price before applying coupons, taxes or benefits. This may change before it reaches the shelf. */
  sellingPrice: Scalars['Float']['output'];
};

/** Information of a specific order. */
export type StoreOrder = {
  /** Array with information on each accepted offer. */
  acceptedOffer: Array<StoreOffer>;
  /** ID of the order in [VTEX order management](https://help.vtex.com/en/tutorial/license-manager-resources-oms--60QcBsvWeum02cFi3GjBzg#). */
  orderNumber: Scalars['String']['output'];
  /**
   * Sales channel of the underlying orderForm when FastStore adopted it because
   * the browser session was stale (e.g. after Quick Order). Clients should align
   * `session.channel` to this value. Null when no SC adoption happened.
   */
  salesChannel: Maybe<Scalars['String']['output']>;
  /** Indicates whether or not items with attachments should be split. */
  shouldSplitItem: Maybe<Scalars['Boolean']['output']>;
};

export type StoreOrderEntryMissingItem = {
  itemId: Scalars['String']['output'];
  itemName: Maybe<Scalars['String']['output']>;
  reason: Scalars['String']['output'];
};

export type StoreOrderEntryOperationResult = {
  operationId: Scalars['String']['output'];
};

export type StoreOrderEntryOperationStatus = {
  entityId: Maybe<Scalars['String']['output']>;
  message: Maybe<Scalars['String']['output']>;
  missingItems: Maybe<Array<StoreOrderEntryMissingItem>>;
  status: Scalars['String']['output'];
};

/** Result returned after uploading a file to the Order Entry Service. */
export type StoreOrderEntryUploadResult = {
  objectKey: Scalars['String']['output'];
};

export type StoreOrderFormCartItem = {
  availability: Scalars['String']['output'];
  id: Scalars['String']['output'];
  imageUrl: Maybe<Scalars['String']['output']>;
  listPrice: Scalars['Int']['output'];
  name: Scalars['String']['output'];
  price: Scalars['Int']['output'];
  quantity: Scalars['Int']['output'];
  seller: Scalars['String']['output'];
  unitMultiplier: Maybe<Scalars['Float']['output']>;
};

/** Organization. */
export type StoreOrganization = {
  /** Organization ID. */
  identifier: Scalars['String']['output'];
};

/** Whenever you make a query that allows for pagination, such as `allProducts` or `allCollections`, you can check `StorePageInfo` to learn more about the complete set of items and use it to paginate your queries. */
export type StorePageInfo = {
  /** Cursor corresponding to the last possible item. */
  endCursor: Scalars['String']['output'];
  /** Indicates whether there is at least one more page with items after the ones returned in the current query. */
  hasNextPage: Scalars['Boolean']['output'];
  /** Indicates whether there is at least one more page with items before the ones returned in the current query. */
  hasPreviousPage: Scalars['Boolean']['output'];
  /** Cursor corresponding to the first possible item. */
  startCursor: Scalars['String']['output'];
  /** Total number of items (products or collections), not pages. */
  totalCount: Scalars['Int']['output'];
};

/** Client profile data. */
export type StorePerson = {
  /** Client email. */
  email: Scalars['String']['output'];
  /** Client last name. */
  familyName: Scalars['String']['output'];
  /** Client first name. */
  givenName: Scalars['String']['output'];
  /** Client ID. */
  id: Scalars['String']['output'];
};

/** Product information. Products are variants within product groups, equivalent to VTEX [SKUs](https://help.vtex.com/en/tutorial/what-is-an-sku--1K75s4RXAQyOuGUYKMM68u#). For example, you may have a **Shirt** product group with associated products such as **Blue shirt size L**, **Green shirt size XL** and so on. */
export type StoreProduct = {
  /** Array of additional properties. */
  additionalProperty: Array<StorePropertyValue>;
  /** Advertisement information about the product. */
  advertisement: Maybe<Advertisement>;
  /** Aggregate ratings data. */
  aggregateRating: StoreAggregateRating;
  /** Product brand. */
  brand: StoreBrand;
  /** List of items consisting of chain linked web pages, ending with the current page. */
  breadcrumbList: StoreBreadcrumbList;
  /**
   * Slug for the store's default locale, including the SKU ID suffix.
   * Navigation fallback for the locale selector when the target locale is absent
   * from `otherLocales`. Best-effort: it may point at a slug the catalog has not
   * registered for the default locale, so it must never be used to build hreflang
   * annotations. Only populated when localization is enabled.
   */
  defaultLocaleSlug: Maybe<Scalars['String']['output']>;
  /** Delivery Promise product's badge. */
  deliveryPromiseBadges: Maybe<Array<Maybe<DeliveryPromiseBadge>>>;
  /** Product description. */
  description: Scalars['String']['output'];
  /** Global Trade Item Number. */
  gtin: Scalars['String']['output'];
  /** Indicates whether the product has specifications. */
  hasSpecifications: Maybe<Scalars['Boolean']['output']>;
  /** Array of images. */
  image: Array<StoreImage>;
  /** Indicates product group related to this product. */
  isVariantOf: StoreProductGroup;
  /** Manufacturer Part Number. Identifies the product to its manufacturer. */
  mpn: Scalars['String']['output'];
  /** Product name. */
  name: Scalars['String']['output'];
  /** Aggregate offer information. */
  offers: StoreAggregateOffer;
  /**
   * Localized versions of this product for all available locales.
   * Only populated when localization is enabled.
   */
  otherLocales: Maybe<Array<StoreProductLocale>>;
  /** Product ID, such as [ISBN](https://www.isbn-international.org/content/what-isbn) or similar global IDs. */
  productID: Scalars['String']['output'];
  /** The product's release date, passed through exactly as the catalog returns it, without validation or normalization. Usually epoch milliseconds (e.g. "1774224000000"), but some accounts store an ISO 8601 string, and the value may be empty. Parse and validate it before use. */
  releaseDate: Scalars['String']['output'];
  /** Array with review information. */
  review: Array<StoreReview>;
  /** Meta tag data. */
  seo: StoreSeo;
  /** Stock Keeping Unit. Merchant-specific ID for the product. */
  sku: Scalars['String']['output'];
  /** Indicate the specifications of a product. */
  skuSpecifications: Array<SkuSpecification>;
  /** Corresponding collection URL slug, with which to retrieve this entity. */
  slug: Scalars['String']['output'];
  /** Indicate the specifications of a group of SKUs. */
  specificationGroups: Array<SpecificationGroup>;
  /** Sku Unit Multiplier */
  unitMultiplier: Maybe<Scalars['Float']['output']>;
};


/** Product information. Products are variants within product groups, equivalent to VTEX [SKUs](https://help.vtex.com/en/tutorial/what-is-an-sku--1K75s4RXAQyOuGUYKMM68u#). For example, you may have a **Shirt** product group with associated products such as **Blue shirt size L**, **Green shirt size XL** and so on. */
export type StoreProductImageArgs = {
  context?: InputMaybe<Scalars['String']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
};

/** A product cluster (collection) associated with a product group. */
export type StoreProductCluster = {
  /** Product cluster ID. */
  id: Scalars['String']['output'];
  /** Product cluster name. */
  name: Scalars['String']['output'];
};

/** Product connections, including pagination information and products returned by the query. */
export type StoreProductConnection = {
  /** Array with product connection edges, each containing a product and a corresponding cursor. */
  edges: Array<StoreProductEdge>;
  /** Product pagination information. */
  pageInfo: StorePageInfo;
};

/** Each product edge contains a `node`, with product information, and a `cursor`, that can be used as a reference for pagination. */
export type StoreProductEdge = {
  /** Product cursor. Used as pagination reference. */
  cursor: Scalars['String']['output'];
  /** Each product node contains the information of a product returned by the query. */
  node: StoreProduct;
};

/** Product group information. Product groups are catalog entities that may contain variants. They are equivalent to VTEX [Products](https://help.vtex.com/en/tutorial/what-is-a-product--2zrB2gFCHyQokCKKE8kuAw#), whereas each variant is equivalent to a VTEX [SKU](https://help.vtex.com/en/tutorial/what-is-an-sku--1K75s4RXAQyOuGUYKMM68u#). For example, you may have a **Shirt** product group with associated products such as **Blue shirt size L**, **Green shirt size XL** and so on. */
export type StoreProductGroup = {
  /** Array of additional properties. */
  additionalProperty: Array<StorePropertyValue>;
  /** Array of variants related to product group. Variants are equivalent to VTEX [SKUs](https://help.vtex.com/en/tutorial/what-is-an-sku--1K75s4RXAQyOuGUYKMM68u#). */
  hasVariant: Array<StoreProduct>;
  /** Product group name. */
  name: Scalars['String']['output'];
  /** Product clusters (collections) the product group belongs to. */
  productClusters: Array<StoreProductCluster>;
  /** Product group ID. */
  productGroupID: Scalars['String']['output'];
  /**
   * Object containing data structures to facilitate handling different SKU
   * variant properties. Specially useful for implementing SKU selection
   * components.
   */
  skuVariants: Maybe<SkuVariants>;
};

/** Localized product data for a specific locale. */
export type StoreProductLocale = {
  /** Locale code (e.g. "pt-BR", "it-IT"). */
  locale: Scalars['String']['output'];
  /** Localized product slug including the SKU ID suffix (e.g. "adidas-polo-uomo-65"). */
  slug: Scalars['String']['output'];
};

/** Properties that can be associated with products and products groups. */
export type StorePropertyValue = {
  /** Property name. */
  name: Scalars['String']['output'];
  /** Property id. This propert changes according to the content of the object. */
  propertyID: Scalars['String']['output'];
  /** Property value. May hold a string or the string representation of an object. */
  value: Scalars['ObjectOrString']['output'];
  /** Specifies the nature of the value */
  valueReference: Scalars['ObjectOrString']['output'];
};

/**
 * Redirect informations, including url returned by the query.
 * https://schema.org/Thing
 */
export type StoreRedirect = {
  /** URL to redirect */
  url: Maybe<Scalars['String']['output']>;
};

/** Information of a given review. */
export type StoreReview = {
  /** Review author. */
  author: StoreAuthor;
  /** Review rating information. */
  reviewRating: StoreReviewRating;
};

/** Information of a given review rating. */
export type StoreReviewRating = {
  /** Best rating value. */
  bestRating: Scalars['Float']['output'];
  /** Rating value. */
  ratingValue: Scalars['Float']['output'];
};

/** Search result. */
export type StoreSearchResult = {
  /** Array of search result facets. */
  facets: Array<StoreFacet>;
  /** Search result metadata. Additional data can be used to send analytics events. */
  metadata: Maybe<SearchMetadata>;
  /** Search result products. */
  products: StoreProductConnection;
  /** Search result searchId. Unique identifier for the search query can be used to correlate search analytics events. */
  searchId: Scalars['String']['output'];
  /** Search result suggestions. */
  suggestions: StoreSuggestions;
};

/** Search Engine Optimization (SEO) tags data. */
export type StoreSeo = {
  /** Canonical tag. */
  canonical: Scalars['String']['output'];
  /** Description tag. */
  description: Scalars['String']['output'];
  /** Title tag. */
  title: Scalars['String']['output'];
  /** Title template tag. */
  titleTemplate: Scalars['String']['output'];
};

/** Session information. */
export type StoreSession = {
  /** Session address type. */
  addressType: Maybe<Scalars['String']['output']>;
  /** B2B Information. */
  b2b: Maybe<StoreB2B>;
  /** Session channel. */
  channel: Maybe<Scalars['String']['output']>;
  /** Session city. */
  city: Maybe<Scalars['String']['output']>;
  /** Session country. */
  country: Scalars['String']['output'];
  /** Session currency. */
  currency: StoreCurrency;
  /** Session delivery mode. */
  deliveryMode: Maybe<StoreDeliveryMode>;
  /** Session input geoCoordinates. */
  geoCoordinates: Maybe<StoreGeoCoordinates>;
  /** Session locale. */
  locale: Scalars['String']['output'];
  /** Marketing information. */
  marketingData: Maybe<StoreMarketingData>;
  /** Session input person. */
  person: Maybe<StorePerson>;
  /** Session postal code. */
  postalCode: Maybe<Scalars['String']['output']>;
  /** Refresh token after Information. */
  refreshAfter: Maybe<Scalars['String']['output']>;
};

/** Product search results sorting options. */
export type StoreSort =
  /** Sort by discount value, from highest to lowest. */
  | 'discount_desc'
  /** Sort by name, in alphabetical order. */
  | 'name_asc'
  /** Sort by name, in reverse alphabetical order. */
  | 'name_desc'
  /** Sort by orders, from highest to lowest. */
  | 'orders_desc'
  /** Sort by price, from lowest to highest. */
  | 'price_asc'
  /** Sort by price, from highest to lowest. */
  | 'price_desc'
  /** Sort by release date, from  highest to lowest. */
  | 'release_desc'
  /** Sort by product score, from highest to lowest. */
  | 'score_desc';

/** Status used to indicate a message type. For instance, a shopping cart informative or error message. */
export type StoreStatus =
  | 'ERROR'
  | 'INFO'
  | 'WARNING';

/** Suggestion term. */
export type StoreSuggestionTerm = {
  /** Its occurrences count. */
  count: Scalars['Int']['output'];
  /** The term. */
  value: Scalars['String']['output'];
};

/** Suggestions information. */
export type StoreSuggestions = {
  /** Array with suggestion products' information. */
  products: Array<StoreProduct>;
  /** Array with suggestion terms. */
  terms: Array<StoreSuggestionTerm>;
};

/** User details information. */
export type StoreUserDetails = {
  /** User's email. */
  email: Maybe<Scalars['String']['output']>;
  /** User's name. */
  name: Maybe<Scalars['String']['output']>;
  /** User's organizational unit. */
  orgUnit: Maybe<Scalars['String']['output']>;
  /** User's phone number. */
  phone: Maybe<Scalars['String']['output']>;
  /** User's role. */
  role: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  /** User's username (login). May differ from email when Alternative Login is enabled. */
  username: Maybe<Scalars['String']['output']>;
};

export type UserOrder = {
  affiliateId: Maybe<Scalars['String']['output']>;
  allowCancellation: Maybe<Scalars['Boolean']['output']>;
  allowEdition: Maybe<Scalars['Boolean']['output']>;
  authorizedDate: Maybe<Scalars['String']['output']>;
  budgetData: Maybe<UserOrderBudgetData>;
  callCenterOperatorData: Maybe<Scalars['String']['output']>;
  canProcessOrderAuthorization: Maybe<Scalars['Boolean']['output']>;
  cancelReason: Maybe<Scalars['String']['output']>;
  cancellationData: Maybe<UserOrderCancellationData>;
  cancellationRequests: Maybe<Array<Maybe<UserOrderCancellationRequest>>>;
  changesAttachment: Maybe<Scalars['String']['output']>;
  checkedInPickupPointId: Maybe<Scalars['String']['output']>;
  clientPreferencesData: Maybe<UserOrderClientPreferencesData>;
  clientProfileData: Maybe<UserOrderClientProfileData>;
  commercialConditionData: Maybe<Scalars['String']['output']>;
  creationDate: Maybe<Scalars['String']['output']>;
  customData: Maybe<UserOrderCustomData>;
  customFields: Maybe<Array<Maybe<UserOrderCustomFieldsGrouped>>>;
  deliveryOptionsData: Maybe<UserOrderDeliveryOptionsData>;
  followUpEmail: Maybe<Scalars['String']['output']>;
  giftRegistryData: Maybe<Scalars['String']['output']>;
  hostname: Maybe<Scalars['String']['output']>;
  invoiceData: Maybe<Scalars['String']['output']>;
  invoicedDate: Maybe<Scalars['String']['output']>;
  isCheckedIn: Maybe<Scalars['Boolean']['output']>;
  isCompleted: Maybe<Scalars['Boolean']['output']>;
  itemMetadata: Maybe<UserOrderItemMetadata>;
  items: Maybe<Array<Maybe<UserOrderItems>>>;
  lastChange: Maybe<Scalars['String']['output']>;
  lastMessage: Maybe<Scalars['String']['output']>;
  marketingData: Maybe<Scalars['String']['output']>;
  marketplace: Maybe<UserOrderMarketplace>;
  marketplaceItems: Maybe<Array<Maybe<UserOrderItems>>>;
  marketplaceOrderId: Maybe<Scalars['String']['output']>;
  marketplaceServicesEndpoint: Maybe<Scalars['String']['output']>;
  merchantName: Maybe<Scalars['String']['output']>;
  openTextField: Maybe<Scalars['String']['output']>;
  orderFormId: Maybe<Scalars['String']['output']>;
  orderGroup: Maybe<Scalars['String']['output']>;
  orderId: Maybe<Scalars['String']['output']>;
  origin: Maybe<Scalars['String']['output']>;
  packageAttachment: Maybe<UserOrderPackageAttachment>;
  paymentData: Maybe<UserOrderPaymentData>;
  purchaseAgentData: Maybe<UserOrderPurchaseAgentData>;
  ratesAndBenefitsData: Maybe<UserOrderRatesAndBenefitsData>;
  roundingError: Maybe<Scalars['Int']['output']>;
  ruleForAuthorization: Maybe<ProcessOrderAuthorizationRule>;
  salesChannel: Maybe<Scalars['String']['output']>;
  sellerOrderId: Maybe<Scalars['String']['output']>;
  sellers: Maybe<Array<Maybe<UserOrderStoreSellers>>>;
  sequence: Maybe<Scalars['String']['output']>;
  shippingData: Maybe<UserOrderShippingData>;
  status: Maybe<Scalars['String']['output']>;
  statusDescription: Maybe<Scalars['String']['output']>;
  storePreferencesData: Maybe<UserOrderStorePreferencesData>;
  subscriptionData: Maybe<Scalars['String']['output']>;
  taxData: Maybe<Scalars['String']['output']>;
  totals: Maybe<Array<Maybe<UserOrderTotals>>>;
  value: Maybe<Scalars['Float']['output']>;
  workflowIsInError: Maybe<Scalars['Boolean']['output']>;
};

export type UserOrderAdditionalInfo = {
  brandId: Maybe<Scalars['String']['output']>;
  brandName: Maybe<Scalars['String']['output']>;
  categories: Maybe<Array<Maybe<UserOrderCategories>>>;
  categoriesIds: Maybe<Scalars['String']['output']>;
  commercialConditionId: Maybe<Scalars['String']['output']>;
  dimension: Maybe<UserOrderDimension>;
  offeringInfo: Maybe<Scalars['String']['output']>;
  offeringType: Maybe<Scalars['String']['output']>;
  offeringTypeId: Maybe<Scalars['String']['output']>;
  productClusterId: Maybe<Scalars['String']['output']>;
};

export type UserOrderAddress = {
  addressId: Maybe<Scalars['String']['output']>;
  addressType: Maybe<Scalars['String']['output']>;
  city: Maybe<Scalars['String']['output']>;
  complement: Maybe<Scalars['String']['output']>;
  country: Maybe<Scalars['String']['output']>;
  entityId: Maybe<Scalars['String']['output']>;
  geoCoordinates: Maybe<Array<Maybe<Scalars['Float']['output']>>>;
  neighborhood: Maybe<Scalars['String']['output']>;
  number: Maybe<Scalars['String']['output']>;
  postalCode: Maybe<Scalars['String']['output']>;
  receiverName: Maybe<Scalars['String']['output']>;
  reference: Maybe<Scalars['String']['output']>;
  state: Maybe<Scalars['String']['output']>;
  street: Maybe<Scalars['String']['output']>;
  versionId: Maybe<Scalars['String']['output']>;
};

export type UserOrderAssemblyOptions = {
  Id: Maybe<Scalars['String']['output']>;
  Name: Maybe<Scalars['String']['output']>;
  Required: Maybe<Scalars['Boolean']['output']>;
};

export type UserOrderAttachmentOfferings = {
  name: Maybe<Scalars['String']['output']>;
  required: Maybe<Scalars['Boolean']['output']>;
};

export type UserOrderAttachments = {
  content: Maybe<Scalars['JSONObject']['output']>;
  name: Maybe<Scalars['String']['output']>;
};

export type UserOrderBudget = {
  allocations: Maybe<Array<Maybe<UserOrderBudgetAllocation>>>;
  balance: Maybe<UserOrderBudgetBalance>;
  cycleConfiguration: Maybe<UserOrderBudgetCycleConfiguration>;
  id: Maybe<Scalars['String']['output']>;
  name: Maybe<Scalars['String']['output']>;
  unitId: Maybe<Scalars['String']['output']>;
};

export type UserOrderBudgetAllocation = {
  ToBeSpent: Maybe<Scalars['Float']['output']>;
  balance: Maybe<UserOrderBudgetBalance>;
  id: Maybe<Scalars['String']['output']>;
  linkedEntity: Maybe<UserOrderBudgetAllocationLinkedEntity>;
  reservations: Maybe<Scalars['JSONObject']['output']>;
};

export type UserOrderBudgetAllocationLinkedEntity = {
  id: Maybe<Scalars['String']['output']>;
  type: Maybe<Scalars['String']['output']>;
};

export type UserOrderBudgetBalance = {
  amount: Maybe<Scalars['Float']['output']>;
  balanceAdjustment: Maybe<Scalars['Float']['output']>;
  remaining: Maybe<Scalars['Float']['output']>;
};

export type UserOrderBudgetCycleConfiguration = {
  autoResetOnPeriodEnd: Maybe<Scalars['Boolean']['output']>;
  carryOverBalance: Maybe<Scalars['Boolean']['output']>;
  endDate: Maybe<Scalars['String']['output']>;
  startDate: Maybe<Scalars['String']['output']>;
};

export type UserOrderBudgetData = {
  budgets: Maybe<Array<Maybe<UserOrderBudget>>>;
};

export type UserOrderCancel = {
  data: Maybe<Scalars['String']['output']>;
};

export type UserOrderCancellationData = {
  CancellationDate: Maybe<Scalars['String']['output']>;
  Reason: Maybe<Scalars['String']['output']>;
  RequestedByPaymentNotification: Maybe<Scalars['Boolean']['output']>;
  RequestedBySellerNotification: Maybe<Scalars['Boolean']['output']>;
  RequestedBySystem: Maybe<Scalars['Boolean']['output']>;
  RequestedByUser: Maybe<Scalars['Boolean']['output']>;
};

export type UserOrderCancellationRequest = {
  cancellationRequestDate: Maybe<Scalars['String']['output']>;
  cancellationRequestDenyDate: Maybe<Scalars['String']['output']>;
  deniedBySeller: Maybe<Scalars['Boolean']['output']>;
  deniedBySellerReason: Maybe<Scalars['String']['output']>;
  id: Maybe<Scalars['String']['output']>;
  reason: Maybe<Scalars['String']['output']>;
  requestedByUser: Maybe<Scalars['Boolean']['output']>;
};

export type UserOrderCategories = {
  id: Maybe<Scalars['Int']['output']>;
  name: Maybe<Scalars['String']['output']>;
};

export type UserOrderClientPreferencesData = {
  locale: Maybe<Scalars['String']['output']>;
  optinNewsLetter: Maybe<Scalars['Boolean']['output']>;
};

export type UserOrderClientProfileData = {
  corporateDocument: Maybe<Scalars['String']['output']>;
  corporateName: Maybe<Scalars['String']['output']>;
  corporatePhone: Maybe<Scalars['String']['output']>;
  customerClass: Maybe<Scalars['String']['output']>;
  customerCode: Maybe<Scalars['String']['output']>;
  document: Maybe<Scalars['String']['output']>;
  documentType: Maybe<Scalars['String']['output']>;
  email: Maybe<Scalars['String']['output']>;
  firstName: Maybe<Scalars['String']['output']>;
  id: Maybe<Scalars['String']['output']>;
  isCorporate: Maybe<Scalars['Boolean']['output']>;
  lastName: Maybe<Scalars['String']['output']>;
  phone: Maybe<Scalars['String']['output']>;
  stateInscription: Maybe<Scalars['String']['output']>;
  tradeName: Maybe<Scalars['String']['output']>;
  userProfileId: Maybe<Scalars['String']['output']>;
  userProfileVersion: Maybe<Scalars['String']['output']>;
};

export type UserOrderContactInformation = {
  document: Maybe<Scalars['String']['output']>;
  documentType: Maybe<Scalars['String']['output']>;
  email: Maybe<Scalars['String']['output']>;
  firstName: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  lastName: Maybe<Scalars['String']['output']>;
  phone: Maybe<Scalars['String']['output']>;
};

export type UserOrderCourierStatus = {
  data: Maybe<Array<UserOrderTrackingInformation>>;
  finished: Maybe<Scalars['Boolean']['output']>;
  status: Maybe<Scalars['String']['output']>;
};

export type UserOrderCurrencyFormatInfo = {
  CurrencyDecimalDigits: Maybe<Scalars['Int']['output']>;
  CurrencyDecimalSeparator: Maybe<Scalars['String']['output']>;
  CurrencyGroupSeparator: Maybe<Scalars['String']['output']>;
  CurrencyGroupSize: Maybe<Scalars['Int']['output']>;
  StartsWithCurrencySymbol: Maybe<Scalars['Boolean']['output']>;
};

export type UserOrderCustomApp = {
  fields: Maybe<UserOrderFields>;
  id: Maybe<Scalars['String']['output']>;
  major: Maybe<Scalars['Int']['output']>;
};

export type UserOrderCustomData = {
  customApps: Maybe<Array<Maybe<UserOrderCustomApp>>>;
  customFields: Maybe<Array<Maybe<UserOrderCustomField>>>;
};

export type UserOrderCustomField = {
  fields: Array<UserOrderCustomFieldField>;
  linkedEntity: UserOrderCustomFieldLinkedEntity;
};

export type UserOrderCustomFieldField = {
  name: Scalars['String']['output'];
  refId: Maybe<Scalars['String']['output']>;
  value: Scalars['String']['output'];
};

export type UserOrderCustomFieldLinkedEntity = {
  id: Maybe<Scalars['String']['output']>;
  type: Scalars['String']['output'];
};

export type UserOrderCustomFieldsGrouped = {
  fields: Maybe<Array<Maybe<UserOrderCustomFieldField>>>;
  id: Maybe<Scalars['String']['output']>;
  type: Scalars['String']['output'];
};

export type UserOrderDeliveryChannels = {
  id: Maybe<Scalars['String']['output']>;
  stockBalance: Maybe<Scalars['Int']['output']>;
};

export type UserOrderDeliveryIds = {
  accountCarrierName: Maybe<Scalars['String']['output']>;
  courierId: Maybe<Scalars['String']['output']>;
  courierName: Maybe<Scalars['String']['output']>;
  dockId: Maybe<Scalars['String']['output']>;
  kitItemDetails: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  quantity: Maybe<Scalars['Int']['output']>;
  warehouseId: Maybe<Scalars['String']['output']>;
};

export type UserOrderDeliveryOption = {
  address: Maybe<UserOrderAddress>;
  deliveryChannel: Maybe<Scalars['String']['output']>;
  deliveryCompany: Maybe<Scalars['String']['output']>;
  deliveryWindow: Maybe<UserOrderDeliveryWindow>;
  friendlyDeliveryOptionName: Maybe<Scalars['String']['output']>;
  friendlyShippingEstimate: Maybe<Scalars['String']['output']>;
  items: Maybe<Array<Maybe<UserOrderDeliveryOptionsItems>>>;
  pickupStoreInfo: Maybe<UserOrderPickupStoreInfo>;
  quantityOfDifferentItems: Maybe<Scalars['Int']['output']>;
  selectedSla: Maybe<Scalars['String']['output']>;
  seller: Maybe<Scalars['String']['output']>;
  shippingEstimate: Maybe<Scalars['String']['output']>;
  shippingEstimateDate: Maybe<Scalars['String']['output']>;
  total: Maybe<Scalars['Int']['output']>;
};

export type UserOrderDeliveryOptionsContact = {
  email: Maybe<Scalars['String']['output']>;
  name: Maybe<Scalars['String']['output']>;
  phone: Maybe<Scalars['String']['output']>;
};

export type UserOrderDeliveryOptionsData = {
  contact: Maybe<UserOrderDeliveryOptionsContact>;
  deliveryOptions: Maybe<Array<Maybe<UserOrderDeliveryOption>>>;
};

export type UserOrderDeliveryOptionsItems = {
  id: Maybe<Scalars['String']['output']>;
  imageUrl: Maybe<Scalars['String']['output']>;
  name: Maybe<Scalars['String']['output']>;
  price: Maybe<Scalars['Float']['output']>;
  quantity: Maybe<Scalars['Int']['output']>;
  sellingPrice: Maybe<Scalars['Float']['output']>;
  tax: Maybe<Scalars['Float']['output']>;
  taxPriceTags: Maybe<Array<Maybe<UserOrderPriceTag>>>;
  taxPriceTagsTotal: Maybe<Scalars['Float']['output']>;
  total: Maybe<Scalars['Float']['output']>;
  uniqueId: Maybe<Scalars['String']['output']>;
};

export type UserOrderDeliveryWindow = {
  endDateUtc: Maybe<Scalars['String']['output']>;
  price: Maybe<Scalars['Float']['output']>;
  startDateUtc: Maybe<Scalars['String']['output']>;
};

export type UserOrderDimension = {
  cubicweight: Maybe<Scalars['Float']['output']>;
  height: Maybe<Scalars['Int']['output']>;
  length: Maybe<Scalars['Int']['output']>;
  weight: Maybe<Scalars['Int']['output']>;
  width: Maybe<Scalars['Int']['output']>;
};

export type UserOrderFields = {
  cartEtag: Maybe<Scalars['String']['output']>;
};

export type UserOrderFromList = {
  ShippingEstimatedDate: Maybe<Scalars['String']['output']>;
  ShippingEstimatedDateMax: Maybe<Scalars['String']['output']>;
  ShippingEstimatedDateMin: Maybe<Scalars['String']['output']>;
  affiliateId: Maybe<Scalars['String']['output']>;
  authorizedDate: Maybe<Scalars['String']['output']>;
  callCenterOperatorName: Maybe<Scalars['String']['output']>;
  clientName: Maybe<Scalars['String']['output']>;
  creationDate: Maybe<Scalars['String']['output']>;
  currencyCode: Maybe<Scalars['String']['output']>;
  customFields: Maybe<Array<Maybe<UserOrderFromListCustomFields>>>;
  deliveryDates: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  giftCardProviders: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  hostname: Maybe<Scalars['String']['output']>;
  invoiceInput: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  invoiceOutput: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  isAllDelivered: Maybe<Scalars['Boolean']['output']>;
  isAnyDelivered: Maybe<Scalars['Boolean']['output']>;
  items: Maybe<Array<Maybe<UserOrderItemsSummarized>>>;
  lastChange: Maybe<Scalars['String']['output']>;
  lastMessageUnread: Maybe<Scalars['String']['output']>;
  listId: Maybe<Scalars['String']['output']>;
  listType: Maybe<Scalars['String']['output']>;
  marketPlaceOrderId: Maybe<Scalars['String']['output']>;
  orderFormId: Maybe<Scalars['String']['output']>;
  orderId: Maybe<Scalars['String']['output']>;
  orderIsComplete: Maybe<Scalars['Boolean']['output']>;
  origin: Maybe<Scalars['String']['output']>;
  paymentApprovedDate: Maybe<Scalars['String']['output']>;
  paymentNames: Maybe<Scalars['String']['output']>;
  readyForHandlingDate: Maybe<Scalars['String']['output']>;
  salesChannel: Maybe<Scalars['String']['output']>;
  sequence: Maybe<Scalars['String']['output']>;
  status: Maybe<Scalars['String']['output']>;
  statusDescription: Maybe<Scalars['String']['output']>;
  totalItems: Maybe<Scalars['Int']['output']>;
  totalValue: Maybe<Scalars['Float']['output']>;
  workflowInErrorState: Maybe<Scalars['Boolean']['output']>;
  workflowInRetry: Maybe<Scalars['Boolean']['output']>;
};

export type UserOrderFromListCustomFields = {
  type: Maybe<Scalars['String']['output']>;
  value: Maybe<Array<Maybe<Scalars['String']['output']>>>;
};

export type UserOrderFromListMinimal = {
  ShippingEstimatedDate: Maybe<Scalars['String']['output']>;
  clientName: Maybe<Scalars['String']['output']>;
  creationDate: Maybe<Scalars['String']['output']>;
  currencyCode: Maybe<Scalars['String']['output']>;
  customFields: Maybe<Array<Maybe<UserOrderFromListCustomFields>>>;
  items: Maybe<Array<Maybe<UserOrderItemsSummarized>>>;
  orderId: Maybe<Scalars['String']['output']>;
  status: Maybe<Scalars['String']['output']>;
  statusDescription: Maybe<Scalars['String']['output']>;
  totalValue: Maybe<Scalars['Float']['output']>;
};

export type UserOrderInvoiceType =
  | 'Input'
  | 'Output';

export type UserOrderItemAttachment = {
  name: Maybe<Scalars['String']['output']>;
};

export type UserOrderItemMetadata = {
  Items: Maybe<Array<Maybe<UserOrderItemMetadataItem>>>;
};

export type UserOrderItemMetadataItem = {
  AssemblyOptions: Maybe<Array<Maybe<UserOrderAssemblyOptions>>>;
  DetailUrl: Maybe<Scalars['String']['output']>;
  Ean: Maybe<Scalars['String']['output']>;
  Id: Maybe<Scalars['String']['output']>;
  ImageUrl: Maybe<Scalars['String']['output']>;
  Name: Maybe<Scalars['String']['output']>;
  ProductId: Maybe<Scalars['String']['output']>;
  RefId: Maybe<Scalars['String']['output']>;
  Seller: Maybe<Scalars['String']['output']>;
  SkuName: Maybe<Scalars['String']['output']>;
};

export type UserOrderItems = {
  additionalInfo: Maybe<UserOrderAdditionalInfo>;
  assemblies: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  attachmentOfferings: Maybe<Array<Maybe<UserOrderAttachmentOfferings>>>;
  attachments: Maybe<Array<Maybe<UserOrderAttachments>>>;
  bundleItems: Maybe<Array<Maybe<UserOrderItems>>>;
  callCenterOperator: Maybe<Scalars['String']['output']>;
  commission: Maybe<Scalars['Float']['output']>;
  components: Maybe<Array<Maybe<UserOrderItems>>>;
  costPrice: Maybe<Scalars['Float']['output']>;
  detailUrl: Maybe<Scalars['String']['output']>;
  ean: Maybe<Scalars['String']['output']>;
  freightCommission: Maybe<Scalars['Float']['output']>;
  id: Maybe<Scalars['String']['output']>;
  imageUrl: Maybe<Scalars['String']['output']>;
  isGift: Maybe<Scalars['Boolean']['output']>;
  itemAttachment: Maybe<UserOrderItemAttachment>;
  listPrice: Maybe<Scalars['Float']['output']>;
  lockId: Maybe<Scalars['String']['output']>;
  manualPrice: Maybe<Scalars['String']['output']>;
  manualPriceAppliedBy: Maybe<Scalars['String']['output']>;
  measurementUnit: Maybe<Scalars['String']['output']>;
  name: Maybe<Scalars['String']['output']>;
  offerings: Maybe<Array<Maybe<UserOrderOfferings>>>;
  params: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  parentAssemblyBinding: Maybe<Scalars['String']['output']>;
  parentItemIndex: Maybe<Scalars['String']['output']>;
  preSaleDate: Maybe<Scalars['String']['output']>;
  price: Maybe<Scalars['Float']['output']>;
  priceDefinition: Maybe<UserOrderPriceDefinition>;
  priceTags: Maybe<Array<Maybe<UserOrderPriceTag>>>;
  priceValidUntil: Maybe<Scalars['String']['output']>;
  productId: Maybe<Scalars['String']['output']>;
  quantity: Maybe<Scalars['Int']['output']>;
  refId: Maybe<Scalars['String']['output']>;
  rewardValue: Maybe<Scalars['Float']['output']>;
  seller: Maybe<Scalars['String']['output']>;
  sellerSku: Maybe<Scalars['String']['output']>;
  sellingPrice: Maybe<Scalars['Float']['output']>;
  serialNumbers: Maybe<Scalars['String']['output']>;
  shippingPrice: Maybe<Scalars['String']['output']>;
  tax: Maybe<Scalars['Float']['output']>;
  taxCode: Maybe<Scalars['String']['output']>;
  uniqueId: Maybe<Scalars['String']['output']>;
  unitMultiplier: Maybe<Scalars['Float']['output']>;
};

export type UserOrderItemsSummarized = {
  description: Maybe<Scalars['String']['output']>;
  ean: Maybe<Scalars['String']['output']>;
  id: Maybe<Scalars['String']['output']>;
  price: Maybe<Scalars['Float']['output']>;
  productId: Maybe<Scalars['String']['output']>;
  quantity: Maybe<Scalars['Int']['output']>;
  refId: Maybe<Scalars['String']['output']>;
  seller: Maybe<Scalars['String']['output']>;
  sellingPrice: Maybe<Scalars['Float']['output']>;
};

export type UserOrderListMinimalResult = {
  list: Maybe<Array<Maybe<UserOrderFromListMinimal>>>;
  paging: Maybe<UserOrderListPaging>;
};

export type UserOrderListPaging = {
  currentPage: Maybe<Scalars['Int']['output']>;
  pages: Maybe<Scalars['Int']['output']>;
  perPage: Maybe<Scalars['Int']['output']>;
  total: Maybe<Scalars['Int']['output']>;
};

export type UserOrderListResult = {
  facets: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  list: Maybe<Array<UserOrderFromList>>;
  paging: Maybe<UserOrderListPaging>;
  reportRecordsLimit: Maybe<Scalars['Int']['output']>;
  stats: Maybe<UserOrderListStats>;
};

export type UserOrderListStats = {
  stats: Maybe<UserOrderListStatsData>;
};

export type UserOrderListStatsData = {
  totalItems: Maybe<UserOrderListStatsValue>;
  totalValue: Maybe<UserOrderListStatsValue>;
};

export type UserOrderListStatsValue = {
  Count: Maybe<Scalars['Int']['output']>;
  Facets: Maybe<Scalars['JSONObject']['output']>;
  Max: Maybe<Scalars['Float']['output']>;
  Mean: Maybe<Scalars['Float']['output']>;
  Min: Maybe<Scalars['Float']['output']>;
  Missing: Maybe<Scalars['Int']['output']>;
  StdDev: Maybe<Scalars['Float']['output']>;
  Sum: Maybe<Scalars['Float']['output']>;
  SumOfSquares: Maybe<Scalars['Float']['output']>;
};

export type UserOrderLogisticsInfo = {
  addressId: Maybe<Scalars['String']['output']>;
  deliveryChannel: Maybe<Scalars['String']['output']>;
  deliveryChannels: Maybe<Array<Maybe<UserOrderDeliveryChannels>>>;
  deliveryCompany: Maybe<Scalars['String']['output']>;
  deliveryIds: Maybe<Array<Maybe<UserOrderDeliveryIds>>>;
  deliveryWindow: Maybe<UserOrderDeliveryWindow>;
  entityId: Maybe<Scalars['String']['output']>;
  itemId: Maybe<Scalars['String']['output']>;
  itemIndex: Maybe<Scalars['Int']['output']>;
  listPrice: Maybe<Scalars['Float']['output']>;
  lockTTL: Maybe<Scalars['String']['output']>;
  pickupPointId: Maybe<Scalars['String']['output']>;
  pickupStoreInfo: Maybe<UserOrderPickupStoreInfo>;
  polygonName: Maybe<Scalars['String']['output']>;
  price: Maybe<Scalars['Float']['output']>;
  selectedDeliveryChannel: Maybe<Scalars['String']['output']>;
  selectedSla: Maybe<Scalars['String']['output']>;
  sellingPrice: Maybe<Scalars['Float']['output']>;
  shippingEstimate: Maybe<Scalars['String']['output']>;
  shippingEstimateDate: Maybe<Scalars['String']['output']>;
  shipsTo: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  slas: Maybe<Array<Maybe<UserOrderSlas>>>;
  transitTime: Maybe<Scalars['String']['output']>;
  versionId: Maybe<Scalars['String']['output']>;
};

export type UserOrderMarketplace = {
  baseURL: Maybe<Scalars['String']['output']>;
  isCertified: Maybe<Scalars['String']['output']>;
  name: Maybe<Scalars['String']['output']>;
};

export type UserOrderOfferings = {
  id: Maybe<Scalars['String']['output']>;
  name: Maybe<Scalars['String']['output']>;
  price: Maybe<Scalars['Float']['output']>;
  type: Maybe<Scalars['String']['output']>;
};

export type UserOrderPackage = {
  courier: Maybe<Scalars['String']['output']>;
  courierStatus: Maybe<UserOrderCourierStatus>;
  extraValue: Maybe<Scalars['Float']['output']>;
  invoiceKey: Maybe<Scalars['String']['output']>;
  invoiceNumber: Scalars['String']['output'];
  invoiceUrl: Maybe<Scalars['String']['output']>;
  invoiceValue: Scalars['Float']['output'];
  issuanceDate: Maybe<Scalars['String']['output']>;
  items: Maybe<Array<UserOrderPackageItem>>;
  restitutions: Maybe<UserOrderRestitutions>;
  trackingNumber: Maybe<Scalars['String']['output']>;
  trackingUrl: Maybe<Scalars['String']['output']>;
  type: Maybe<UserOrderInvoiceType>;
};

export type UserOrderPackageAttachment = {
  packages: Maybe<Array<Maybe<UserOrderPackage>>>;
};

export type UserOrderPackageItem = {
  description: Maybe<Scalars['String']['output']>;
  itemIndex: Maybe<Scalars['Int']['output']>;
  price: Maybe<Scalars['Int']['output']>;
  quantity: Maybe<Scalars['Int']['output']>;
};

export type UserOrderPaymentConnectorResponses = {
  Message: Maybe<Scalars['String']['output']>;
  ReturnCode: Maybe<Scalars['String']['output']>;
  Tid: Maybe<Scalars['String']['output']>;
  authId: Maybe<Scalars['String']['output']>;
};

export type UserOrderPaymentData = {
  giftCards: Maybe<Array<Maybe<Scalars['String']['output']>>>;
  transactions: Maybe<Array<Maybe<UserOrderTransactions>>>;
};

export type UserOrderPayments = {
  accountId: Maybe<Scalars['String']['output']>;
  bankIssuedInvoiceBarCodeNumber: Maybe<Scalars['String']['output']>;
  bankIssuedInvoiceBarCodeType: Maybe<Scalars['String']['output']>;
  bankIssuedInvoiceIdentificationNumber: Maybe<Scalars['String']['output']>;
  bankIssuedInvoiceIdentificationNumberFormatted: Maybe<Scalars['String']['output']>;
  billingAddress: Maybe<Scalars['String']['output']>;
  cardHolder: Maybe<Scalars['String']['output']>;
  cardNumber: Maybe<Scalars['String']['output']>;
  connectorResponses: Maybe<UserOrderPaymentConnectorResponses>;
  cvv2: Maybe<Scalars['String']['output']>;
  dueDate: Maybe<Scalars['String']['output']>;
  expireMonth: Maybe<Scalars['String']['output']>;
  expireYear: Maybe<Scalars['String']['output']>;
  firstDigits: Maybe<Scalars['String']['output']>;
  giftCardAsDiscount: Maybe<Scalars['String']['output']>;
  giftCardCaption: Maybe<Scalars['String']['output']>;
  giftCardId: Maybe<Scalars['String']['output']>;
  giftCardName: Maybe<Scalars['String']['output']>;
  giftCardProvider: Maybe<Scalars['String']['output']>;
  group: Maybe<Scalars['String']['output']>;
  id: Maybe<Scalars['String']['output']>;
  installments: Maybe<Scalars['Int']['output']>;
  koinUrl: Maybe<Scalars['String']['output']>;
  lastDigits: Maybe<Scalars['String']['output']>;
  parentAccountId: Maybe<Scalars['String']['output']>;
  paymentOrigin: Maybe<Scalars['String']['output']>;
  paymentSystem: Maybe<Scalars['String']['output']>;
  paymentSystemName: Maybe<Scalars['String']['output']>;
  redemptionCode: Maybe<Scalars['String']['output']>;
  referenceValue: Maybe<Scalars['Int']['output']>;
  tid: Maybe<Scalars['String']['output']>;
  url: Maybe<Scalars['String']['output']>;
  value: Maybe<Scalars['Int']['output']>;
};

export type UserOrderPickupStoreInfo = {
  additionalInfo: Maybe<Scalars['String']['output']>;
  address: Maybe<UserOrderAddress>;
  dockId: Maybe<Scalars['String']['output']>;
  friendlyName: Maybe<Scalars['String']['output']>;
  isPickupStore: Maybe<Scalars['Boolean']['output']>;
};

export type UserOrderPriceDefinition = {
  calculatedSellingPrice: Maybe<Scalars['Float']['output']>;
  reason: Maybe<Scalars['String']['output']>;
  sellingPrices: Maybe<Array<Maybe<UserOrderSellingPrices>>>;
  total: Maybe<Scalars['Float']['output']>;
};

export type UserOrderPriceTag = {
  identifier: Maybe<Scalars['String']['output']>;
  isPercentual: Maybe<Scalars['Boolean']['output']>;
  jurisCode: Maybe<Scalars['String']['output']>;
  jurisName: Maybe<Scalars['String']['output']>;
  jurisType: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  owner: Maybe<Scalars['String']['output']>;
  rate: Maybe<Scalars['Float']['output']>;
  rawValue: Scalars['Float']['output'];
  value: Maybe<Scalars['Float']['output']>;
};

export type UserOrderPurchaseAgent = {
  persona: Maybe<Scalars['String']['output']>;
  unitId: Maybe<Scalars['String']['output']>;
  userId: Maybe<Scalars['String']['output']>;
  versionId: Maybe<Scalars['String']['output']>;
};

export type UserOrderPurchaseAgentData = {
  purchaseAgents: Maybe<Array<Maybe<UserOrderPurchaseAgent>>>;
};

export type UserOrderRateAndBenefitsIdentifier = {
  additionalInfo: Maybe<Scalars['String']['output']>;
  description: Maybe<Scalars['String']['output']>;
  featured: Maybe<Scalars['Boolean']['output']>;
  id: Maybe<Scalars['ID']['output']>;
  name: Maybe<Scalars['String']['output']>;
};

export type UserOrderRatesAndBenefitsData = {
  id: Maybe<Scalars['String']['output']>;
  rateAndBenefitsIdentifiers: Maybe<Array<Maybe<UserOrderRateAndBenefitsIdentifier>>>;
};

export type UserOrderRestitutionItem = {
  compensationValue: Maybe<Scalars['Float']['output']>;
  description: Maybe<Scalars['String']['output']>;
  id: Maybe<Scalars['ID']['output']>;
  isCompensation: Maybe<Scalars['Boolean']['output']>;
  itemIndex: Maybe<Scalars['Int']['output']>;
  price: Maybe<Scalars['Float']['output']>;
  quantity: Maybe<Scalars['Int']['output']>;
  unitMultiplier: Maybe<Scalars['Float']['output']>;
  useFreight: Maybe<Scalars['Boolean']['output']>;
};

export type UserOrderRestitutionOption = {
  items: Maybe<Array<UserOrderRestitutionItem>>;
  value: Maybe<Scalars['Float']['output']>;
};

export type UserOrderRestitutions = {
  GiftCard: Maybe<UserOrderRestitutionOption>;
  Refund: Maybe<UserOrderRestitutionOption>;
};

export type UserOrderResult = {
  allowCancellation: Maybe<Scalars['Boolean']['output']>;
  budgetData: Maybe<UserOrderBudgetData>;
  canProcessOrderAuthorization: Maybe<Scalars['Boolean']['output']>;
  clientProfileData: Maybe<UserOrderClientProfileData>;
  creationDate: Maybe<Scalars['String']['output']>;
  customData: Maybe<UserOrderCustomData>;
  customFields: Maybe<Array<Maybe<UserOrderCustomFieldsGrouped>>>;
  deliveryOptionsData: Maybe<UserOrderDeliveryOptionsData>;
  items: Maybe<Array<Maybe<UserOrderItems>>>;
  orderId: Maybe<Scalars['String']['output']>;
  paymentData: Maybe<UserOrderPaymentData>;
  ruleForAuthorization: Maybe<ProcessOrderAuthorizationRule>;
  shippingData: Maybe<UserOrderShippingData>;
  shopper: Maybe<UserOrderShopper>;
  status: Maybe<Scalars['String']['output']>;
  statusDescription: Maybe<Scalars['String']['output']>;
  storePreferencesData: Maybe<UserOrderStorePreferencesData>;
  totals: Maybe<Array<Maybe<UserOrderTotals>>>;
};

export type UserOrderSellingPrices = {
  quantity: Maybe<Scalars['Int']['output']>;
  value: Maybe<Scalars['Float']['output']>;
};

export type UserOrderShippingData = {
  address: Maybe<UserOrderAddress>;
  availableAddresses: Maybe<Array<Maybe<UserOrderAddress>>>;
  contactInformation: Maybe<Array<Maybe<UserOrderContactInformation>>>;
  id: Maybe<Scalars['String']['output']>;
  logisticsInfo: Maybe<Array<Maybe<UserOrderLogisticsInfo>>>;
  selectedAddresses: Maybe<Array<Maybe<UserOrderAddress>>>;
  trackingHints: Maybe<Scalars['String']['output']>;
};

export type UserOrderShopper = {
  email: Maybe<Scalars['String']['output']>;
  firstName: Maybe<Scalars['String']['output']>;
  lastName: Maybe<Scalars['String']['output']>;
  phone: Maybe<Scalars['String']['output']>;
};

export type UserOrderSlas = {
  availableDeliveryWindows: Maybe<Array<Maybe<UserOrderDeliveryWindow>>>;
  deliveryChannel: Maybe<Scalars['String']['output']>;
  deliveryIds: Maybe<Array<Maybe<UserOrderDeliveryIds>>>;
  deliveryWindow: Maybe<UserOrderDeliveryWindow>;
  id: Maybe<Scalars['String']['output']>;
  listPrice: Maybe<Scalars['Float']['output']>;
  lockTTL: Maybe<Scalars['String']['output']>;
  name: Maybe<Scalars['String']['output']>;
  pickupDistance: Maybe<Scalars['Int']['output']>;
  pickupPointId: Maybe<Scalars['String']['output']>;
  pickupStoreInfo: Maybe<UserOrderPickupStoreInfo>;
  polygonName: Maybe<Scalars['String']['output']>;
  price: Maybe<Scalars['Float']['output']>;
  shippingEstimate: Maybe<Scalars['String']['output']>;
  shippingEstimateDate: Maybe<Scalars['String']['output']>;
  transitTime: Maybe<Scalars['String']['output']>;
};

export type UserOrderStorePreferencesData = {
  countryCode: Maybe<Scalars['String']['output']>;
  currencyCode: Maybe<Scalars['String']['output']>;
  currencyFormatInfo: Maybe<UserOrderCurrencyFormatInfo>;
  currencyLocale: Maybe<Scalars['Int']['output']>;
  currencySymbol: Maybe<Scalars['String']['output']>;
  timeZone: Maybe<Scalars['String']['output']>;
};

export type UserOrderStoreSellers = {
  fulfillmentEndpoint: Maybe<Scalars['String']['output']>;
  id: Maybe<Scalars['String']['output']>;
  logo: Maybe<Scalars['String']['output']>;
  name: Maybe<Scalars['String']['output']>;
};

export type UserOrderTotals = {
  id: Maybe<Scalars['String']['output']>;
  name: Maybe<Scalars['String']['output']>;
  value: Maybe<Scalars['Float']['output']>;
};

export type UserOrderTrackingInformation = {
  city: Maybe<Scalars['String']['output']>;
  description: Maybe<Scalars['String']['output']>;
  lastChange: Maybe<Scalars['String']['output']>;
  state: Maybe<Scalars['String']['output']>;
};

export type UserOrderTransactions = {
  isActive: Maybe<Scalars['Boolean']['output']>;
  merchantName: Maybe<Scalars['String']['output']>;
  payments: Maybe<Array<Maybe<UserOrderPayments>>>;
  transactionId: Maybe<Scalars['String']['output']>;
};

/** Pagination metadata for the quotes list. */
export type UserQuoteListPaging = {
  /** Current page number (1-based). */
  currentPage: Scalars['Int']['output'];
  /** Number of items per page. */
  perPage: Scalars['Int']['output'];
  /** Total number of quotes matching the query. */
  total: Scalars['Int']['output'];
};

/** Result returned by the listUserQuotes query. */
export type UserQuoteListResult = {
  /** Array of quote summaries for the current page. */
  list: Array<UserQuoteSummary>;
  /** Pagination information. */
  paging: UserQuoteListPaging;
};

/** Summary of a quote returned in list results. */
export type UserQuoteSummary = {
  /** Total amount of the quote. */
  amount: Scalars['Float']['output'];
  /** ISO 8601 date-time when the quote was created. */
  createdAt: Scalars['String']['output'];
  /** Name or email of the user who created the quote. */
  createdBy: Maybe<Scalars['String']['output']>;
  /** ISO 8601 date-time when the quote expires. */
  expiresAt: Scalars['String']['output'];
  /** Unique identifier of the quote. */
  id: Scalars['String']['output'];
  /** Optional label assigned to the quote. */
  label: Maybe<Scalars['String']['output']>;
  /** Status of the quote. */
  status: Scalars['String']['output'];
};

export type ValidateUserData = {
  /** Indicates if the user is valid. */
  isValid: Scalars['Boolean']['output'];
};

export type ProductSummary_ProductFragment = { slug: string, sku: string, name: string, gtin: string, unitMultiplier: number | null, hasSpecifications: boolean | null, id: string, brand: { name: string, brandName: string }, isVariantOf: { productGroupID: string, name: string, skuVariants: { allVariantsByName: any | null, activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ name: string, productID: string }> | null } | null }, image: Array<{ url: string, alternateName: string }>, offers: { lowPrice: number, lowPriceWithTaxes: number, offers: Array<{ availability: string, price: number, listPrice: number, listPriceWithTaxes: number, priceWithTaxes: number, quantity: number, priceToken: string | null, seller: { identifier: string } }> }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }>, advertisement: { adId: string, adResponseId: string } | null, deliveryPromiseBadges: Array<{ typeName: string | null } | null> | null };

type Filter_Facets_StoreFacetBoolean_Fragment = { __typename: 'StoreFacetBoolean', key: string, label: string, values: Array<{ label: string, value: string, selected: boolean, quantity: number | null }> };

type Filter_Facets_StoreFacetRange_Fragment = { __typename: 'StoreFacetRange', key: string, label: string, min: { selected: number, absolute: number }, max: { selected: number, absolute: number } };

export type Filter_FacetsFragment =
  | Filter_Facets_StoreFacetBoolean_Fragment
  | Filter_Facets_StoreFacetRange_Fragment
;

export type ProductDetailsFragment_ProductFragment = { sku: string, name: string, gtin: string, description: string, unitMultiplier: number | null, id: string, isVariantOf: { name: string, productGroupID: string, skuVariants: { activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ name: string, productID: string }> | null } | null }, image: Array<{ url: string, alternateName: string }>, brand: { name: string }, offers: { lowPrice: number, lowPriceWithTaxes: number, offers: Array<{ availability: string, price: number, priceWithTaxes: number, listPrice: number, listPriceWithTaxes: number, quantity: number, priceToken: string | null, seller: { identifier: string } }> }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }> };

export type ProductComparisonFragment_ProductFragment = { sku: string, slug: string, name: string, gtin: string, description: string, unitMultiplier: number | null, hasSpecifications: boolean | null, id: string, isVariantOf: { name: string, productGroupID: string, skuVariants: { activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ name: string, productID: string }> | null } | null }, image: Array<{ url: string, alternateName: string }>, brand: { name: string }, offers: { lowPrice: number, lowPriceWithTaxes: number, offers: Array<{ availability: string, price: number, priceWithTaxes: number, listPrice: number, quantity: number, listPriceWithTaxes: number, priceToken: string | null, seller: { identifier: string } }> }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }>, advertisement: { adId: string, adResponseId: string } | null, skuSpecifications: Array<{ field: { id: string | null, name: string, originalName: string | null }, values: Array<{ name: string, id: string | null, fieldId: string | null, originalName: string | null }> }>, specificationGroups: Array<{ name: string, originalName: string, specifications: Array<{ name: string, originalName: string, values: Array<string> }> }> };

export type ProductSkuMatrixSidebarFragment_ProductFragment = { id: string, isVariantOf: { name: string, productGroupID: string, skuVariants: { activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ sku: string, name: string, image: Array<{ url: string, alternateName: string }>, offers: { highPrice: number, lowPrice: number, lowPriceWithTaxes: number, offerCount: number, priceCurrency: string, offers: Array<{ listPrice: number, listPriceWithTaxes: number, sellingPrice: number, priceCurrency: string, price: number, priceWithTaxes: number, priceValidUntil: string, itemCondition: string, availability: string, quantity: number, priceToken: string | null }> }, additionalProperty: Array<{ propertyID: string, value: any, name: string, valueReference: any }> }> | null } | null } };

export type ClientManyProductsFragment = { search: { products: { pageInfo: { totalCount: number } } } };

export type ClientProductFragment = { product: { id: string } };

export type ClientProductGalleryFragment = { search: { products: { pageInfo: { totalCount: number } } } };

export type ClientSearchSuggestionsFragment = { search: { suggestions: { terms: Array<{ value: string }> } } };

export type ClientShippingSimulationFragment = { shipping: { address: { city: string | null } | null } | null };

export type ClientTopSearchSuggestionsFragment = { search: { suggestions: { terms: Array<{ value: string }> } } };

export type ServerCollectionPageFragment = { collection: { id: string } };

export type ServerProductFragment = { product: { id: string } };

export type ServerAccountPageQueryQueryVariables = Exact<{ [key: string]: never; }>;


export type ServerAccountPageQueryQuery = { accountProfile: { name: string | null } };

export type ServerCollectionPageQueryQueryVariables = Exact<{
  slug: Scalars['String']['input'];
}>;


export type ServerCollectionPageQueryQuery = { collection: { canonicalSlug: string | null, id: string, seo: { title: string, description: string }, breadcrumbList: { itemListElement: Array<{ item: string, name: string, position: number }> }, meta: { selectedFacets: Array<{ key: string, value: string }> }, otherLocales: Array<{ locale: string, slug: string }> | null } };

export type ServerProductQueryQueryVariables = Exact<{
  locator: Array<IStoreSelectedFacet> | IStoreSelectedFacet;
}>;


export type ServerProductQueryQuery = { product: { sku: string, gtin: string, mpn: string, name: string, description: string, releaseDate: string, defaultLocaleSlug: string | null, unitMultiplier: number | null, id: string, seo: { title: string, description: string, canonical: string }, brand: { name: string }, breadcrumbList: { itemListElement: Array<{ item: string, name: string, position: number }> }, image: Array<{ url: string, alternateName: string }>, offers: { lowPrice: number, highPrice: number, lowPriceWithTaxes: number, priceCurrency: string, offers: Array<{ availability: string, price: number, priceValidUntil: string, priceCurrency: string, itemCondition: string, priceToken: string | null, priceWithTaxes: number, listPrice: number, listPriceWithTaxes: number, quantity: number, seller: { identifier: string } }> }, isVariantOf: { name: string, productGroupID: string, skuVariants: { activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ name: string, productID: string }> | null } | null }, otherLocales: Array<{ locale: string, slug: string }> | null, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }> } };

export type ServerListCardsQueryQueryVariables = Exact<{ [key: string]: never; }>;


export type ServerListCardsQueryQuery = { hasAdHocCardAccess: boolean, listCreditCards: { list: Array<{ accountId: string | null, bin: string | null, cardNumber: string | null, cardLabel: string | null, paymentSystem: string | null, paymentSystemName: string | null, isDefault: boolean | null, isActive: boolean | null, origin: CardOrigin }> | null } | null, accountProfile: { name: string | null } };

export type UserOrderItemsFragmentFragment = { id: string | null, name: string | null, quantity: number | null, sellingPrice: number | null, unitMultiplier: number | null, measurementUnit: string | null, imageUrl: string | null, detailUrl: string | null, refId: string | null, rewardValue: number | null };

export type ServerOrderDetailsQueryQueryVariables = Exact<{
  orderId: Scalars['String']['input'];
}>;


export type ServerOrderDetailsQueryQuery = { userOrder: { orderId: string | null, creationDate: string | null, status: string | null, canProcessOrderAuthorization: boolean | null, statusDescription: string | null, allowCancellation: boolean | null, ruleForAuthorization: { orderAuthorizationId: string, dimensionId: string, rule: { id: string, name: string, status: CommercialAuthorizationStatus, doId: string | null, authorizedEmails: Array<string>, priority: number, timeout: number, notification: boolean, isUserAuthorized: boolean, isUserNextAuthorizer: boolean, trigger: { condition: { conditionType: number, description: string | null, lessThan: number | null, greatherThan: number | null, expression: string | null }, effect: { description: string | null, effectType: number, funcPath: string | null } }, scoreInterval: { accept: number, deny: number }, authorizationData: { requireAllApprovals: boolean, authorizers: Array<{ id: string, email: string | null, type: string, authorizationDate: string | null }> } | null } } | null, storePreferencesData: { currencyCode: string | null } | null, clientProfileData: { firstName: string | null, lastName: string | null, email: string | null, phone: string | null, corporateName: string | null, isCorporate: boolean | null } | null, customFields: Array<{ type: string, id: string | null, fields: Array<{ name: string, value: string, refId: string | null } | null> | null } | null> | null, deliveryOptionsData: { deliveryOptions: Array<{ selectedSla: string | null, deliveryChannel: string | null, deliveryCompany: string | null, shippingEstimate: string | null, shippingEstimateDate: string | null, friendlyShippingEstimate: string | null, friendlyDeliveryOptionName: string | null, seller: string | null, quantityOfDifferentItems: number | null, total: number | null, deliveryWindow: { startDateUtc: string | null, endDateUtc: string | null, price: number | null } | null, address: { addressType: string | null, receiverName: string | null, addressId: string | null, versionId: string | null, entityId: string | null, postalCode: string | null, city: string | null, state: string | null, country: string | null, street: string | null, number: string | null, neighborhood: string | null, complement: string | null, reference: string | null, geoCoordinates: Array<number | null> | null } | null, pickupStoreInfo: { additionalInfo: string | null, dockId: string | null, friendlyName: string | null, isPickupStore: boolean | null, address: { addressType: string | null, receiverName: string | null, addressId: string | null, versionId: string | null, entityId: string | null, postalCode: string | null, city: string | null, state: string | null, country: string | null, street: string | null, number: string | null, neighborhood: string | null, complement: string | null, reference: string | null, geoCoordinates: Array<number | null> | null } | null } | null, items: Array<{ id: string | null, uniqueId: string | null, name: string | null, quantity: number | null, price: number | null, sellingPrice: number | null, imageUrl: string | null, tax: number | null, taxPriceTagsTotal: number | null, total: number | null } | null> | null } | null> | null, contact: { email: string | null, phone: string | null, name: string | null } | null } | null, paymentData: { transactions: Array<{ isActive: boolean | null, payments: Array<{ id: string | null, paymentSystemName: string | null, value: number | null, installments: number | null, referenceValue: number | null, lastDigits: string | null, url: string | null, group: string | null, tid: string | null, bankIssuedInvoiceIdentificationNumber: string | null, redemptionCode: string | null, paymentOrigin: string | null, connectorResponses: { authId: string | null } | null } | null> | null } | null> | null } | null, totals: Array<{ id: string | null, name: string | null, value: number | null } | null> | null, shopper: { firstName: string | null, lastName: string | null, email: string | null, phone: string | null } | null, budgetData: { budgets: Array<{ id: string | null, name: string | null, balance: { remaining: number | null } | null, allocations: Array<{ id: string | null, reservations: any | null, linkedEntity: { id: string | null } | null } | null> | null } | null> | null } | null } | null, accountProfile: { name: string | null } };

export type ServerListOrdersQueryQueryVariables = Exact<{
  page: InputMaybe<Scalars['Int']['input']>;
  perPage: InputMaybe<Scalars['Int']['input']>;
  status: InputMaybe<Array<InputMaybe<Scalars['String']['input']>> | InputMaybe<Scalars['String']['input']>>;
  dateInitial: InputMaybe<Scalars['String']['input']>;
  dateFinal: InputMaybe<Scalars['String']['input']>;
  text: InputMaybe<Scalars['String']['input']>;
  clientEmail: InputMaybe<Scalars['String']['input']>;
  pendingMyApproval: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type ServerListOrdersQueryQuery = { listUserOrders: { list: Array<{ orderId: string | null, creationDate: string | null, clientName: string | null, totalValue: number | null, status: string | null, statusDescription: string | null, ShippingEstimatedDate: string | null, currencyCode: string | null, items: Array<{ seller: string | null, quantity: number | null, description: string | null, ean: string | null, refId: string | null, id: string | null, productId: string | null, sellingPrice: number | null, price: number | null } | null> | null, customFields: Array<{ type: string | null, value: Array<string | null> | null } | null> | null } | null> | null, paging: { total: number | null, pages: number | null, currentPage: number | null, perPage: number | null } | null } | null, accountProfile: { name: string | null } };

export type ServerProfileQueryQueryVariables = Exact<{ [key: string]: never; }>;


export type ServerProfileQueryQuery = { accountProfile: { name: string | null, email: string | null, id: string | null } };

export type ServerListQuotesQueryQueryVariables = Exact<{
  page: InputMaybe<Scalars['Int']['input']>;
  perPage: InputMaybe<Scalars['Int']['input']>;
  status: InputMaybe<Array<InputMaybe<Scalars['String']['input']>> | InputMaybe<Scalars['String']['input']>>;
  createdAtFrom: InputMaybe<Scalars['String']['input']>;
  createdAtTo: InputMaybe<Scalars['String']['input']>;
  expiresAtFrom: InputMaybe<Scalars['String']['input']>;
  expiresAtTo: InputMaybe<Scalars['String']['input']>;
  label: InputMaybe<Scalars['String']['input']>;
}>;


export type ServerListQuotesQueryQuery = { listUserQuotes: { list: Array<{ id: string, status: string, label: string | null, createdAt: string, expiresAt: string, amount: number, createdBy: string | null }>, paging: { total: number, currentPage: number, perPage: number } } | null };

export type ServerQuotesOrganizationMemberQueryQueryVariables = Exact<{ [key: string]: never; }>;


export type ServerQuotesOrganizationMemberQueryQuery = { isOrganizationMember: boolean };

export type ServerSecurityQueryVariables = Exact<{ [key: string]: never; }>;


export type ServerSecurityQuery = { accountProfile: { name: string | null }, userDetails: { email: string | null } };

export type ServerUserDetailsQueryQueryVariables = Exact<{ [key: string]: never; }>;


export type ServerUserDetailsQueryQuery = { accountProfile: { name: string | null }, userDetails: { username: string | null, name: string | null, email: string | null, phone: string | null, role: Array<string | null> | null, orgUnit: string | null } };

export type AvailableContractsQueryQueryVariables = Exact<{
  orgUnitId: Scalars['String']['input'];
}>;


export type AvailableContractsQueryQuery = { availableContracts: Array<{ id: string, corporateName: string, isActive: boolean, isDefault: boolean }> };

export type CancelOrderMutationMutationVariables = Exact<{
  data: IUserOrderCancel;
}>;


export type CancelOrderMutationMutation = { cancelOrder: { data: string | null } | null };

export type ListDelegationsQueryQueryVariables = Exact<{ [key: string]: never; }>;


export type ListDelegationsQueryQuery = { listDelegations: { grantee: Array<{ id: string, granteeUserId: string, granteeUsername: string | null, granteeEmail: string | null, startDate: string, endDate: string | null }>, granter: Array<{ id: string, granterUserId: string, granterUsername: string | null, granterEmail: string | null, startDate: string, endDate: string | null }> } };

export type ListDelegateCandidatesQueryQueryVariables = Exact<{ [key: string]: never; }>;


export type ListDelegateCandidatesQueryQuery = { listDelegateCandidates: Array<{ userId: string, username: string | null, email: string | null }> };

export type CompareDelegateRolesQueryQueryVariables = Exact<{
  delegateUserId: Scalars['String']['input'];
}>;


export type CompareDelegateRolesQueryQuery = { compareDelegateRoles: { hasFewerRoles: boolean } };

export type CreateDelegationMutationMutationVariables = Exact<{
  data: IStoreCreateDelegation;
}>;


export type CreateDelegationMutationMutation = { createDelegation: boolean };

export type UpdateDelegationMutationMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  data: IStoreUpdateDelegation;
}>;


export type UpdateDelegationMutationMutation = { updateDelegation: boolean };

export type RevokeDelegationMutationMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;


export type RevokeDelegationMutationMutation = { revokeDelegation: boolean };

export type ProcessOrderAuthorizationMutationMutationVariables = Exact<{
  data: IProcessOrderAuthorization;
}>;


export type ProcessOrderAuthorizationMutationMutation = { processOrderAuthorization: { isPendingForOtherAuthorizer: boolean, ruleForAuthorization: { orderAuthorizationId: string, dimensionId: string, rule: { id: string, name: string, status: CommercialAuthorizationStatus, doId: string | null, authorizedEmails: Array<string>, priority: number, timeout: number, notification: boolean, isUserAuthorized: boolean, isUserNextAuthorizer: boolean, trigger: { condition: { conditionType: number, description: string | null, lessThan: number | null, greatherThan: number | null, expression: string | null }, effect: { description: string | null, effectType: number, funcPath: string | null } }, scoreInterval: { accept: number, deny: number }, authorizationData: { requireAllApprovals: boolean, authorizers: Array<{ id: string, email: string | null, type: string, authorizationDate: string | null }> } | null } } | null } | null };

export type ValidateUserQueryVariables = Exact<{ [key: string]: never; }>;


export type ValidateUserQuery = { validateUser: { isValid: boolean } | null };

export type StartRecommendationSessionMutationVariables = Exact<{ [key: string]: never; }>;


export type StartRecommendationSessionMutation = { startRecommendationSession: boolean };

export type ValidateCartMutationMutationVariables = Exact<{
  cart: IStoreCart;
  session: IStoreSession;
}>;


export type ValidateCartMutationMutation = { validateCart: { order: { orderNumber: string, salesChannel: string | null, shouldSplitItem: boolean | null, acceptedOffer: Array<{ quantity: number, price: number, priceWithTaxes: number, listPrice: number, listPriceWithTaxes: number, isGift: boolean | null, priceToken: string | null, seller: { identifier: string }, itemOffered: { sku: string, name: string, unitMultiplier: number | null, gtin: string, image: Array<{ url: string, alternateName: string }>, brand: { name: string }, isVariantOf: { productGroupID: string, name: string, skuVariants: { activeVariations: any | null, slugsMap: any | null, availableVariations: any | null } | null }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }> } }> }, messages: Array<{ text: string, status: StoreStatus }> } | null };

export type CartMessageFragment = { text: string, status: StoreStatus };

export type CartItemFragment = { quantity: number, price: number, priceWithTaxes: number, listPrice: number, listPriceWithTaxes: number, isGift: boolean | null, priceToken: string | null, seller: { identifier: string }, itemOffered: { sku: string, name: string, unitMultiplier: number | null, gtin: string, image: Array<{ url: string, alternateName: string }>, brand: { name: string }, isVariantOf: { productGroupID: string, name: string, skuVariants: { activeVariations: any | null, slugsMap: any | null, availableVariations: any | null } | null }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }> } };

export type CartProductItemFragment = { sku: string, name: string, unitMultiplier: number | null, gtin: string, image: Array<{ url: string, alternateName: string }>, brand: { name: string }, isVariantOf: { productGroupID: string, name: string, skuVariants: { activeVariations: any | null, slugsMap: any | null, availableVariations: any | null } | null }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }> };

export type ClientPickupPointsQueryQueryVariables = Exact<{
  geoCoordinates: InputMaybe<IStoreGeoCoordinates>;
  postalCode: InputMaybe<Scalars['String']['input']>;
  country: InputMaybe<Scalars['String']['input']>;
  channel: InputMaybe<Scalars['String']['input']>;
}>;


export type ClientPickupPointsQueryQuery = { pickupPoints: { pickupPointDistances: Array<{ pickupId: string | null, distance: number | null, pickupName: string | null, isActive: boolean | null, address: { city: string | null, state: string | null, number: string | null, postalCode: string | null, street: string | null } | null } | null> | null } | null };

export type SubscribeToNewsletterMutationVariables = Exact<{
  data: IPersonNewsletter;
}>;


export type SubscribeToNewsletterMutation = { subscribeToNewsletter: { id: string } | null };

export type StartOrderEntryOperationMutationMutationVariables = Exact<{
  data: IOrderEntryOperation;
}>;


export type StartOrderEntryOperationMutationMutation = { startOrderEntryOperation: { operationId: string } | null };

export type OrderEntryOperationQueryQueryVariables = Exact<{
  operationId: Scalars['String']['input'];
}>;


export type OrderEntryOperationQueryQuery = { orderEntryOperation: { status: string, entityId: string | null, message: string | null, missingItems: Array<{ itemId: string, itemName: string | null, reason: string }> | null } | null };

export type UploadFileToOrderEntryMutationMutationVariables = Exact<{
  data: IOrderEntryUpload;
}>;


export type UploadFileToOrderEntryMutationMutation = { uploadFileToOrderEntry: { objectKey: string } | null };

export type OrderFormItemsQueryQueryVariables = Exact<{
  orderFormId: Scalars['String']['input'];
}>;


export type OrderFormItemsQueryQuery = { orderFormItems: Array<{ id: string, name: string, price: number, listPrice: number, quantity: number, imageUrl: string | null, availability: string, seller: string, unitMultiplier: number | null }> };

export type ClientProductCountQueryQueryVariables = Exact<{
  term: InputMaybe<Scalars['String']['input']>;
}>;


export type ClientProductCountQueryQuery = { productCount: { total: number } | null };

export type ClientAllVariantProductsQueryQueryVariables = Exact<{
  locator: Array<IStoreSelectedFacet> | IStoreSelectedFacet;
}>;


export type ClientAllVariantProductsQueryQuery = { product: { id: string, isVariantOf: { name: string, productGroupID: string, skuVariants: { activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ sku: string, name: string, image: Array<{ url: string, alternateName: string }>, offers: { highPrice: number, lowPrice: number, lowPriceWithTaxes: number, offerCount: number, priceCurrency: string, offers: Array<{ listPrice: number, listPriceWithTaxes: number, sellingPrice: number, priceCurrency: string, price: number, priceWithTaxes: number, priceValidUntil: string, itemCondition: string, availability: string, quantity: number, priceToken: string | null }> }, additionalProperty: Array<{ propertyID: string, value: any, name: string, valueReference: any }> }> | null } | null } } };

export type ClientManyProductsQueryWithSearchIdQueryVariables = Exact<{
  first: Scalars['Int']['input'];
  after: InputMaybe<Scalars['String']['input']>;
  sort: StoreSort;
  term: Scalars['String']['input'];
  selectedFacets: Array<IStoreSelectedFacet> | IStoreSelectedFacet;
  sponsoredCount: InputMaybe<Scalars['Int']['input']>;
}>;


export type ClientManyProductsQueryWithSearchIdQuery = { search: { searchId: string, products: { pageInfo: { totalCount: number }, edges: Array<{ node: { slug: string, sku: string, name: string, gtin: string, unitMultiplier: number | null, hasSpecifications: boolean | null, id: string, brand: { name: string, brandName: string }, isVariantOf: { productGroupID: string, name: string, skuVariants: { allVariantsByName: any | null, activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ name: string, productID: string }> | null } | null }, image: Array<{ url: string, alternateName: string }>, offers: { lowPrice: number, lowPriceWithTaxes: number, offers: Array<{ availability: string, price: number, listPrice: number, listPriceWithTaxes: number, priceWithTaxes: number, quantity: number, priceToken: string | null, seller: { identifier: string } }> }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }>, advertisement: { adId: string, adResponseId: string } | null, deliveryPromiseBadges: Array<{ typeName: string | null } | null> | null } }> } } };

export type ClientProductGalleryQueryQueryVariables = Exact<{
  first: Scalars['Int']['input'];
  after: Scalars['String']['input'];
  sort: StoreSort;
  term: Scalars['String']['input'];
  selectedFacets: Array<IStoreSelectedFacet> | IStoreSelectedFacet;
}>;


export type ClientProductGalleryQueryQuery = { redirect: { url: string | null } | null, search: { products: { pageInfo: { totalCount: number } }, facets: Array<
      | { __typename: 'StoreFacetBoolean', key: string, label: string, values: Array<{ label: string, value: string, selected: boolean, quantity: number | null }> }
      | { __typename: 'StoreFacetRange', key: string, label: string, min: { selected: number, absolute: number }, max: { selected: number, absolute: number } }
    >, metadata: { isTermMisspelled: boolean, logicalOperator: string, fuzzy: string | null } | null } };

export type SearchEvent_MetadataFragment = { isTermMisspelled: boolean, logicalOperator: string, fuzzy: string | null };

export type ClientProductQueryQueryVariables = Exact<{
  locator: Array<IStoreSelectedFacet> | IStoreSelectedFacet;
}>;


export type ClientProductQueryQuery = { product: { sku: string, name: string, gtin: string, description: string, unitMultiplier: number | null, id: string, isVariantOf: { name: string, productGroupID: string, skuVariants: { activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ name: string, productID: string }> | null } | null }, image: Array<{ url: string, alternateName: string }>, brand: { name: string }, offers: { lowPrice: number, lowPriceWithTaxes: number, offers: Array<{ availability: string, price: number, priceWithTaxes: number, listPrice: number, listPriceWithTaxes: number, quantity: number, priceToken: string | null, seller: { identifier: string } }> }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }> } };

export type ClientManyProductsQueryQueryVariables = Exact<{
  first: Scalars['Int']['input'];
  after: InputMaybe<Scalars['String']['input']>;
  sort: StoreSort;
  term: Scalars['String']['input'];
  selectedFacets: Array<IStoreSelectedFacet> | IStoreSelectedFacet;
  sponsoredCount: InputMaybe<Scalars['Int']['input']>;
}>;


export type ClientManyProductsQueryQuery = { search: { products: { pageInfo: { totalCount: number }, edges: Array<{ node: { slug: string, sku: string, name: string, gtin: string, unitMultiplier: number | null, hasSpecifications: boolean | null, id: string, brand: { name: string, brandName: string }, isVariantOf: { productGroupID: string, name: string, skuVariants: { allVariantsByName: any | null, activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ name: string, productID: string }> | null } | null }, image: Array<{ url: string, alternateName: string }>, offers: { lowPrice: number, lowPriceWithTaxes: number, offers: Array<{ availability: string, price: number, listPrice: number, listPriceWithTaxes: number, priceWithTaxes: number, quantity: number, priceToken: string | null, seller: { identifier: string } }> }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }>, advertisement: { adId: string, adResponseId: string } | null, deliveryPromiseBadges: Array<{ typeName: string | null } | null> | null } }> } } };

export type ClientManyProductsSelectedQueryQueryVariables = Exact<{
  productIds: Array<Scalars['String']['input']> | Scalars['String']['input'];
}>;


export type ClientManyProductsSelectedQueryQuery = { products: Array<{ sku: string, slug: string, name: string, gtin: string, description: string, unitMultiplier: number | null, hasSpecifications: boolean | null, id: string, isVariantOf: { name: string, productGroupID: string, skuVariants: { activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ name: string, productID: string }> | null } | null }, image: Array<{ url: string, alternateName: string }>, brand: { name: string }, offers: { lowPrice: number, lowPriceWithTaxes: number, offers: Array<{ availability: string, price: number, priceWithTaxes: number, listPrice: number, quantity: number, listPriceWithTaxes: number, priceToken: string | null, seller: { identifier: string } }> }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }>, advertisement: { adId: string, adResponseId: string } | null, skuSpecifications: Array<{ field: { id: string | null, name: string, originalName: string | null }, values: Array<{ name: string, id: string | null, fieldId: string | null, originalName: string | null }> }>, specificationGroups: Array<{ name: string, originalName: string, specifications: Array<{ name: string, originalName: string, values: Array<string> }> }> }> };

export type ClientProfileQueryQueryVariables = Exact<{
  id: Scalars['String']['input'];
}>;


export type ClientProfileQueryQuery = { profile: { addresses: Array<{ country: string | null, postalCode: string | null, geoCoordinate: Array<number | null> | null, city: string | null } | null> | null } | null };

export type ClientRecommendationsQueryQueryVariables = Exact<{
  campaignVrn: Scalars['String']['input'];
  userId: InputMaybe<Scalars['String']['input']>;
  products: InputMaybe<Array<Scalars['String']['input']> | Scalars['String']['input']>;
}>;


export type ClientRecommendationsQueryQuery = { recommendations: { correlationId: string, products: Array<{ slug: string, sku: string, name: string, gtin: string, unitMultiplier: number | null, hasSpecifications: boolean | null, id: string, brand: { name: string, brandName: string }, isVariantOf: { productGroupID: string, name: string, skuVariants: { allVariantsByName: any | null, activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ name: string, productID: string }> | null } | null }, image: Array<{ url: string, alternateName: string }>, offers: { lowPrice: number, lowPriceWithTaxes: number, offers: Array<{ availability: string, price: number, listPrice: number, listPriceWithTaxes: number, priceWithTaxes: number, quantity: number, priceToken: string | null, seller: { identifier: string } }> }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }>, advertisement: { adId: string, adResponseId: string } | null, deliveryPromiseBadges: Array<{ typeName: string | null } | null> | null }>, campaign: { id: string, title: string | null, type: string } } };

export type ClientSearchSuggestionsQueryQueryVariables = Exact<{
  term: Scalars['String']['input'];
  selectedFacets: InputMaybe<Array<IStoreSelectedFacet> | IStoreSelectedFacet>;
}>;


export type ClientSearchSuggestionsQueryQuery = { search: { searchId: string, suggestions: { terms: Array<{ value: string }>, products: Array<{ slug: string, sku: string, name: string, gtin: string, unitMultiplier: number | null, hasSpecifications: boolean | null, id: string, brand: { name: string, brandName: string }, isVariantOf: { productGroupID: string, name: string, skuVariants: { allVariantsByName: any | null, activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ name: string, productID: string }> | null } | null }, image: Array<{ url: string, alternateName: string }>, offers: { lowPrice: number, lowPriceWithTaxes: number, offers: Array<{ availability: string, price: number, listPrice: number, listPriceWithTaxes: number, priceWithTaxes: number, quantity: number, priceToken: string | null, seller: { identifier: string } }> }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }>, advertisement: { adId: string, adResponseId: string } | null, deliveryPromiseBadges: Array<{ typeName: string | null } | null> | null }> }, products: { pageInfo: { totalCount: number } }, metadata: { isTermMisspelled: boolean, logicalOperator: string, fuzzy: string | null } | null } };

export type ClientTopSearchSuggestionsQueryQueryVariables = Exact<{
  term: Scalars['String']['input'];
  selectedFacets: InputMaybe<Array<IStoreSelectedFacet> | IStoreSelectedFacet>;
}>;


export type ClientTopSearchSuggestionsQueryQuery = { search: { suggestions: { terms: Array<{ value: string }> } } };

export type ValidateSessionMutationVariables = Exact<{
  session: IStoreSession;
  search: Scalars['String']['input'];
}>;


export type ValidateSessionMutation = { validateSession: { locale: string, channel: string | null, country: string, addressType: string | null, postalCode: string | null, city: string | null, refreshAfter: string | null, deliveryMode: { deliveryChannel: string, deliveryMethod: string, deliveryWindow: { startDate: string, endDate: string } | null } | null, geoCoordinates: { latitude: number, longitude: number } | null, currency: { code: string, symbol: string }, person: { id: string, email: string, givenName: string, familyName: string } | null, b2b: { customerId: string, isRepresentative: boolean | null, unitName: string | null, unitId: string | null, firstName: string | null, lastName: string | null, userName: string | null, userEmail: string | null, savedPostalCode: string | null, contractName: string | null, organizationManager: boolean | null, actorId: string | null, actorIdentifier: string | null, actType: string | null } | null, marketingData: { utmCampaign: string | null, utmMedium: string | null, utmSource: string | null, utmiCampaign: string | null, utmiPage: string | null, utmiPart: string | null } | null } | null };

export type ClientShippingSimulationQueryQueryVariables = Exact<{
  postalCode: Scalars['String']['input'];
  country: Scalars['String']['input'];
  items: Array<IShippingItem> | IShippingItem;
}>;


export type ClientShippingSimulationQueryQuery = { shipping: { logisticsInfo: Array<{ slas: Array<{ carrier: string | null, price: number | null, shippingEstimate: string | null, localizedEstimates: string | null, deliveryChannel: string | null, availableDeliveryWindows: Array<{ startDateUtc: string | null, endDateUtc: string | null, price: number | null, listPrice: number | null } | null> | null } | null> | null } | null> | null, address: { city: string | null, neighborhood: string | null, state: string | null } | null } | null };

export type ServerManyProductsQueryQueryVariables = Exact<{
  first: Scalars['Int']['input'];
  after: InputMaybe<Scalars['String']['input']>;
  sort: StoreSort;
  term: Scalars['String']['input'];
  selectedFacets: Array<IStoreSelectedFacet> | IStoreSelectedFacet;
  sponsoredCount: InputMaybe<Scalars['Int']['input']>;
}>;


export type ServerManyProductsQueryQuery = { search: { products: { pageInfo: { totalCount: number }, edges: Array<{ node: { slug: string, sku: string, name: string, gtin: string, unitMultiplier: number | null, hasSpecifications: boolean | null, id: string, brand: { name: string, brandName: string }, isVariantOf: { productGroupID: string, name: string, skuVariants: { allVariantsByName: any | null, activeVariations: any | null, slugsMap: any | null, availableVariations: any | null, allVariantProducts: Array<{ name: string, productID: string }> | null } | null }, image: Array<{ url: string, alternateName: string }>, offers: { lowPrice: number, lowPriceWithTaxes: number, offers: Array<{ availability: string, price: number, listPrice: number, listPriceWithTaxes: number, priceWithTaxes: number, quantity: number, priceToken: string | null, seller: { identifier: string } }> }, additionalProperty: Array<{ propertyID: string, name: string, value: any, valueReference: any }>, advertisement: { adId: string, adResponseId: string } | null, deliveryPromiseBadges: Array<{ typeName: string | null } | null> | null } }> }, metadata: { isTermMisspelled: boolean, logicalOperator: string, fuzzy: string | null } | null } };

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}
export const ProductSummary_ProductFragmentDoc = new TypedDocumentString(`
    fragment ProductSummary_product on StoreProduct {
  id: productID
  slug
  sku
  brand {
    brandName: name
  }
  name
  gtin
  unitMultiplier
  isVariantOf {
    productGroupID
    name
    skuVariants {
      allVariantsByName
      activeVariations
      slugsMap
      availableVariations
    }
  }
  image {
    url
    alternateName
  }
  brand {
    name
  }
  offers {
    lowPrice
    lowPriceWithTaxes
    offers {
      availability
      price
      listPrice
      listPriceWithTaxes
      priceWithTaxes
      quantity
      priceToken
      seller {
        identifier
      }
    }
  }
  additionalProperty {
    propertyID
    name
    value
    valueReference
  }
  hasSpecifications
  unitMultiplier
  isVariantOf {
    productGroupID
    name
    skuVariants {
      activeVariations
      slugsMap
      availableVariations
      allVariantProducts {
        name
        productID
      }
    }
  }
  advertisement {
    adId
    adResponseId
  }
  deliveryPromiseBadges {
    typeName
  }
}
    `, {"fragmentName":"ProductSummary_product"}) as unknown as TypedDocumentString<ProductSummary_ProductFragment, unknown>;
export const Filter_FacetsFragmentDoc = new TypedDocumentString(`
    fragment Filter_facets on StoreFacet {
  ... on StoreFacetRange {
    key
    label
    min {
      selected
      absolute
    }
    max {
      selected
      absolute
    }
    __typename
  }
  ... on StoreFacetBoolean {
    key
    label
    values {
      label
      value
      selected
      quantity
    }
    __typename
  }
}
    `, {"fragmentName":"Filter_facets"}) as unknown as TypedDocumentString<Filter_FacetsFragment, unknown>;
export const CartProductItemFragmentDoc = new TypedDocumentString(`
    fragment CartProductItem on StoreProduct {
  sku
  name
  unitMultiplier
  image {
    url
    alternateName
  }
  brand {
    name
  }
  isVariantOf {
    productGroupID
    name
    skuVariants {
      activeVariations
      slugsMap
      availableVariations
    }
  }
  gtin
  additionalProperty {
    propertyID
    name
    value
    valueReference
  }
}
    `, {"fragmentName":"CartProductItem"}) as unknown as TypedDocumentString<CartProductItemFragment, unknown>;
export const ProductDetailsFragment_ProductFragmentDoc = new TypedDocumentString(`
    fragment ProductDetailsFragment_product on StoreProduct {
  id: productID
  sku
  name
  gtin
  description
  unitMultiplier
  isVariantOf {
    name
    productGroupID
    skuVariants {
      activeVariations
      slugsMap
      availableVariations
      allVariantProducts {
        name
        productID
      }
    }
  }
  image {
    url
    alternateName
  }
  brand {
    name
  }
  offers {
    lowPrice
    lowPriceWithTaxes
    offers {
      availability
      price
      priceWithTaxes
      listPrice
      listPriceWithTaxes
      quantity
      priceToken
      seller {
        identifier
      }
    }
  }
  additionalProperty {
    propertyID
    name
    value
    valueReference
  }
  ...CartProductItem
}
    fragment CartProductItem on StoreProduct {
  sku
  name
  unitMultiplier
  image {
    url
    alternateName
  }
  brand {
    name
  }
  isVariantOf {
    productGroupID
    name
    skuVariants {
      activeVariations
      slugsMap
      availableVariations
    }
  }
  gtin
  additionalProperty {
    propertyID
    name
    value
    valueReference
  }
}`, {"fragmentName":"ProductDetailsFragment_product"}) as unknown as TypedDocumentString<ProductDetailsFragment_ProductFragment, unknown>;
export const ProductComparisonFragment_ProductFragmentDoc = new TypedDocumentString(`
    fragment ProductComparisonFragment_product on StoreProduct {
  id: productID
  sku
  slug
  name
  gtin
  description
  unitMultiplier
  isVariantOf {
    name
    productGroupID
    skuVariants {
      activeVariations
      slugsMap
      availableVariations
      allVariantProducts {
        name
        productID
      }
    }
  }
  image {
    url
    alternateName
  }
  brand {
    name
  }
  offers {
    lowPrice
    lowPriceWithTaxes
    offers {
      availability
      price
      priceWithTaxes
      listPrice
      quantity
      listPriceWithTaxes
      priceToken
      seller {
        identifier
      }
    }
  }
  additionalProperty {
    propertyID
    name
    value
    valueReference
  }
  advertisement {
    adId
    adResponseId
  }
  hasSpecifications
  skuSpecifications {
    field {
      id
      name
      originalName
    }
    values {
      name
      id
      fieldId
      originalName
    }
  }
  specificationGroups {
    name
    originalName
    specifications {
      name
      originalName
      values
    }
  }
}
    `, {"fragmentName":"ProductComparisonFragment_product"}) as unknown as TypedDocumentString<ProductComparisonFragment_ProductFragment, unknown>;
export const ProductSkuMatrixSidebarFragment_ProductFragmentDoc = new TypedDocumentString(`
    fragment ProductSKUMatrixSidebarFragment_product on StoreProduct {
  id: productID
  isVariantOf {
    name
    productGroupID
    skuVariants {
      activeVariations
      slugsMap
      availableVariations
      allVariantProducts {
        sku
        name
        image {
          url
          alternateName
        }
        offers {
          highPrice
          lowPrice
          lowPriceWithTaxes
          offerCount
          priceCurrency
          offers {
            listPrice
            listPriceWithTaxes
            sellingPrice
            priceCurrency
            price
            priceWithTaxes
            priceValidUntil
            itemCondition
            availability
            quantity
            priceToken
          }
        }
        additionalProperty {
          propertyID
          value
          name
          valueReference
        }
      }
    }
  }
}
    `, {"fragmentName":"ProductSKUMatrixSidebarFragment_product"}) as unknown as TypedDocumentString<ProductSkuMatrixSidebarFragment_ProductFragment, unknown>;
export const ClientManyProductsFragmentDoc = new TypedDocumentString(`
    fragment ClientManyProducts on Query {
  search(
    first: $first
    after: $after
    sort: $sort
    term: $term
    selectedFacets: $selectedFacets
    sponsoredCount: $sponsoredCount
  ) {
    products {
      pageInfo {
        totalCount
      }
    }
  }
}
    `, {"fragmentName":"ClientManyProducts"}) as unknown as TypedDocumentString<ClientManyProductsFragment, unknown>;
export const ClientProductFragmentDoc = new TypedDocumentString(`
    fragment ClientProduct on Query {
  product(locator: $locator) {
    id: productID
  }
}
    `, {"fragmentName":"ClientProduct"}) as unknown as TypedDocumentString<ClientProductFragment, unknown>;
export const ClientProductGalleryFragmentDoc = new TypedDocumentString(`
    fragment ClientProductGallery on Query {
  search(
    first: $first
    after: $after
    sort: $sort
    term: $term
    selectedFacets: $selectedFacets
  ) {
    products {
      pageInfo {
        totalCount
      }
    }
  }
}
    `, {"fragmentName":"ClientProductGallery"}) as unknown as TypedDocumentString<ClientProductGalleryFragment, unknown>;
export const ClientSearchSuggestionsFragmentDoc = new TypedDocumentString(`
    fragment ClientSearchSuggestions on Query {
  search(first: 5, term: $term, selectedFacets: $selectedFacets) {
    suggestions {
      terms {
        value
      }
    }
  }
}
    `, {"fragmentName":"ClientSearchSuggestions"}) as unknown as TypedDocumentString<ClientSearchSuggestionsFragment, unknown>;
export const ClientShippingSimulationFragmentDoc = new TypedDocumentString(`
    fragment ClientShippingSimulation on Query {
  shipping(items: $items, postalCode: $postalCode, country: $country) {
    address {
      city
    }
  }
}
    `, {"fragmentName":"ClientShippingSimulation"}) as unknown as TypedDocumentString<ClientShippingSimulationFragment, unknown>;
export const ClientTopSearchSuggestionsFragmentDoc = new TypedDocumentString(`
    fragment ClientTopSearchSuggestions on Query {
  search(first: 5, term: $term, selectedFacets: $selectedFacets) {
    suggestions {
      terms {
        value
      }
    }
  }
}
    `, {"fragmentName":"ClientTopSearchSuggestions"}) as unknown as TypedDocumentString<ClientTopSearchSuggestionsFragment, unknown>;
export const ServerCollectionPageFragmentDoc = new TypedDocumentString(`
    fragment ServerCollectionPage on Query {
  collection(slug: $slug) {
    id
  }
}
    `, {"fragmentName":"ServerCollectionPage"}) as unknown as TypedDocumentString<ServerCollectionPageFragment, unknown>;
export const ServerProductFragmentDoc = new TypedDocumentString(`
    fragment ServerProduct on Query {
  product(locator: $locator) {
    id: productID
  }
}
    `, {"fragmentName":"ServerProduct"}) as unknown as TypedDocumentString<ServerProductFragment, unknown>;
export const UserOrderItemsFragmentFragmentDoc = new TypedDocumentString(`
    fragment UserOrderItemsFragment on UserOrderItems {
  id
  name
  quantity
  sellingPrice
  unitMultiplier
  measurementUnit
  imageUrl
  detailUrl
  refId
  rewardValue
}
    `, {"fragmentName":"UserOrderItemsFragment"}) as unknown as TypedDocumentString<UserOrderItemsFragmentFragment, unknown>;
export const CartMessageFragmentDoc = new TypedDocumentString(`
    fragment CartMessage on StoreCartMessage {
  text
  status
}
    `, {"fragmentName":"CartMessage"}) as unknown as TypedDocumentString<CartMessageFragment, unknown>;
export const CartItemFragmentDoc = new TypedDocumentString(`
    fragment CartItem on StoreOffer {
  seller {
    identifier
  }
  quantity
  price
  priceWithTaxes
  listPrice
  listPriceWithTaxes
  isGift
  priceToken
  itemOffered {
    ...CartProductItem
  }
}
    fragment CartProductItem on StoreProduct {
  sku
  name
  unitMultiplier
  image {
    url
    alternateName
  }
  brand {
    name
  }
  isVariantOf {
    productGroupID
    name
    skuVariants {
      activeVariations
      slugsMap
      availableVariations
    }
  }
  gtin
  additionalProperty {
    propertyID
    name
    value
    valueReference
  }
}`, {"fragmentName":"CartItem"}) as unknown as TypedDocumentString<CartItemFragment, unknown>;
export const SearchEvent_MetadataFragmentDoc = new TypedDocumentString(`
    fragment SearchEvent_metadata on SearchMetadata {
  isTermMisspelled
  logicalOperator
  fuzzy
}
    `, {"fragmentName":"SearchEvent_metadata"}) as unknown as TypedDocumentString<SearchEvent_MetadataFragment, unknown>;
export const ServerAccountPageQueryDocument = {"__meta__":{"operationName":"ServerAccountPageQuery","operationHash":"9baae331b75848a310fecb457e8c971ae27897ff"}} as unknown as TypedDocumentString<ServerAccountPageQueryQuery, ServerAccountPageQueryQueryVariables>;
export const ServerCollectionPageQueryDocument = {"__meta__":{"operationName":"ServerCollectionPageQuery","operationHash":"fa5f52d2e0c1c7905c1d8572b81ce48d62265a14"}} as unknown as TypedDocumentString<ServerCollectionPageQueryQuery, ServerCollectionPageQueryQueryVariables>;
export const ServerProductQueryDocument = {"__meta__":{"operationName":"ServerProductQuery","operationHash":"13fc9efa8628b91971e3a8aa985e6cdbed70adae"}} as unknown as TypedDocumentString<ServerProductQueryQuery, ServerProductQueryQueryVariables>;
export const ServerListCardsQueryDocument = {"__meta__":{"operationName":"ServerListCardsQuery","operationHash":"392cf85d18d66b94d6ea8d6b2a3c6ffb5c94683d"}} as unknown as TypedDocumentString<ServerListCardsQueryQuery, ServerListCardsQueryQueryVariables>;
export const ServerOrderDetailsQueryDocument = {"__meta__":{"operationName":"ServerOrderDetailsQuery","operationHash":"bdf677bbccce12186a5ef15aebdce46585a99782"}} as unknown as TypedDocumentString<ServerOrderDetailsQueryQuery, ServerOrderDetailsQueryQueryVariables>;
export const ServerListOrdersQueryDocument = {"__meta__":{"operationName":"ServerListOrdersQuery","operationHash":"70d06de1da9c11f10ebde31b66fd74eccd456af5"}} as unknown as TypedDocumentString<ServerListOrdersQueryQuery, ServerListOrdersQueryQueryVariables>;
export const ServerProfileQueryDocument = {"__meta__":{"operationName":"ServerProfileQuery","operationHash":"672fe0f00b7b710b63fc6573c0a6b2ec54812b8f"}} as unknown as TypedDocumentString<ServerProfileQueryQuery, ServerProfileQueryQueryVariables>;
export const ServerListQuotesQueryDocument = {"__meta__":{"operationName":"ServerListQuotesQuery","operationHash":"cce44921361a629c793364adb43319601cc0aa33"}} as unknown as TypedDocumentString<ServerListQuotesQueryQuery, ServerListQuotesQueryQueryVariables>;
export const ServerQuotesOrganizationMemberQueryDocument = {"__meta__":{"operationName":"ServerQuotesOrganizationMemberQuery","operationHash":"9ba9119f2a361c83af8ecc703cb28f915df10ac8"}} as unknown as TypedDocumentString<ServerQuotesOrganizationMemberQueryQuery, ServerQuotesOrganizationMemberQueryQueryVariables>;
export const ServerSecurityDocument = {"__meta__":{"operationName":"ServerSecurity","operationHash":"0890ba3456c40a426893b80b698df7a84cfdd6a1"}} as unknown as TypedDocumentString<ServerSecurityQuery, ServerSecurityQueryVariables>;
export const ServerUserDetailsQueryDocument = {"__meta__":{"operationName":"ServerUserDetailsQuery","operationHash":"630ec1f47f2710ce3d7895e9131482641f30c837"}} as unknown as TypedDocumentString<ServerUserDetailsQueryQuery, ServerUserDetailsQueryQueryVariables>;
export const AvailableContractsQueryDocument = {"__meta__":{"operationName":"AvailableContractsQuery","operationHash":"e9dd3c5b658d90cf6b6028837131273d3560cb32"}} as unknown as TypedDocumentString<AvailableContractsQueryQuery, AvailableContractsQueryQueryVariables>;
export const CancelOrderMutationDocument = {"__meta__":{"operationName":"CancelOrderMutation","operationHash":"e2b06da6840614d3c72768e56579b9d3b8e80802"}} as unknown as TypedDocumentString<CancelOrderMutationMutation, CancelOrderMutationMutationVariables>;
export const ListDelegationsQueryDocument = {"__meta__":{"operationName":"ListDelegationsQuery","operationHash":"01b9d1b5c4e341588b665dec16f728c685b7dd9f"}} as unknown as TypedDocumentString<ListDelegationsQueryQuery, ListDelegationsQueryQueryVariables>;
export const ListDelegateCandidatesQueryDocument = {"__meta__":{"operationName":"ListDelegateCandidatesQuery","operationHash":"11e5461bc84eaaa2cc0f8d0f03ed6f9395152e88"}} as unknown as TypedDocumentString<ListDelegateCandidatesQueryQuery, ListDelegateCandidatesQueryQueryVariables>;
export const CompareDelegateRolesQueryDocument = {"__meta__":{"operationName":"CompareDelegateRolesQuery","operationHash":"c7b3681314955f4ca2e445a75d4bf71d9a07eec4"}} as unknown as TypedDocumentString<CompareDelegateRolesQueryQuery, CompareDelegateRolesQueryQueryVariables>;
export const CreateDelegationMutationDocument = {"__meta__":{"operationName":"CreateDelegationMutation","operationHash":"6ca8a28e2ff089b103b35c132ec8f40b2a81319d"}} as unknown as TypedDocumentString<CreateDelegationMutationMutation, CreateDelegationMutationMutationVariables>;
export const UpdateDelegationMutationDocument = {"__meta__":{"operationName":"UpdateDelegationMutation","operationHash":"dfb7c1bb721b6ec6a89926f7729b444cc8ad747a"}} as unknown as TypedDocumentString<UpdateDelegationMutationMutation, UpdateDelegationMutationMutationVariables>;
export const RevokeDelegationMutationDocument = {"__meta__":{"operationName":"RevokeDelegationMutation","operationHash":"855c23e5409b2a250e285f3475b738e501a577ab"}} as unknown as TypedDocumentString<RevokeDelegationMutationMutation, RevokeDelegationMutationMutationVariables>;
export const ProcessOrderAuthorizationMutationDocument = {"__meta__":{"operationName":"ProcessOrderAuthorizationMutation","operationHash":"8c25d37c8d6e7c20ab21bb8a4f4e6a2fe320ea8d"}} as unknown as TypedDocumentString<ProcessOrderAuthorizationMutationMutation, ProcessOrderAuthorizationMutationMutationVariables>;
export const ValidateUserDocument = {"__meta__":{"operationName":"ValidateUser","operationHash":"32f99c73c3de958b64d6bece1afe800469f54548"}} as unknown as TypedDocumentString<ValidateUserQuery, ValidateUserQueryVariables>;
export const StartRecommendationSessionDocument = {"__meta__":{"operationName":"StartRecommendationSession","operationHash":"1def6438c0cd87b85002411ac7326c221f192583"}} as unknown as TypedDocumentString<StartRecommendationSessionMutation, StartRecommendationSessionMutationVariables>;
export const ValidateCartMutationDocument = {"__meta__":{"operationName":"ValidateCartMutation","operationHash":"3c71b0d3fc2bade14df68abfa271858beb361b12"}} as unknown as TypedDocumentString<ValidateCartMutationMutation, ValidateCartMutationMutationVariables>;
export const ClientPickupPointsQueryDocument = {"__meta__":{"operationName":"ClientPickupPointsQuery","operationHash":"0f70fea0ad598b50c0ca9c086860907881a68e4f"}} as unknown as TypedDocumentString<ClientPickupPointsQueryQuery, ClientPickupPointsQueryQueryVariables>;
export const SubscribeToNewsletterDocument = {"__meta__":{"operationName":"SubscribeToNewsletter","operationHash":"feb7005103a859e2bc8cf2360d568806fd88deba"}} as unknown as TypedDocumentString<SubscribeToNewsletterMutation, SubscribeToNewsletterMutationVariables>;
export const StartOrderEntryOperationMutationDocument = {"__meta__":{"operationName":"StartOrderEntryOperationMutation","operationHash":"78c50fbf9b85d03dbeac9b05b06405217f2ec440"}} as unknown as TypedDocumentString<StartOrderEntryOperationMutationMutation, StartOrderEntryOperationMutationMutationVariables>;
export const OrderEntryOperationQueryDocument = {"__meta__":{"operationName":"OrderEntryOperationQuery","operationHash":"93fc6c5c593dd4c82686fdf063fe419760297e54"}} as unknown as TypedDocumentString<OrderEntryOperationQueryQuery, OrderEntryOperationQueryQueryVariables>;
export const UploadFileToOrderEntryMutationDocument = {"__meta__":{"operationName":"UploadFileToOrderEntryMutation","operationHash":"fdf0f46d99da60e78dc0095928f2262440fd7c15"}} as unknown as TypedDocumentString<UploadFileToOrderEntryMutationMutation, UploadFileToOrderEntryMutationMutationVariables>;
export const OrderFormItemsQueryDocument = {"__meta__":{"operationName":"OrderFormItemsQuery","operationHash":"f79941638f18e16cce62e936fcf055b1f995d7cf"}} as unknown as TypedDocumentString<OrderFormItemsQueryQuery, OrderFormItemsQueryQueryVariables>;
export const ClientProductCountQueryDocument = {"__meta__":{"operationName":"ClientProductCountQuery","operationHash":"dc912e7272e3d9f5ced206837df87f544d39d0a5"}} as unknown as TypedDocumentString<ClientProductCountQueryQuery, ClientProductCountQueryQueryVariables>;
export const ClientAllVariantProductsQueryDocument = {"__meta__":{"operationName":"ClientAllVariantProductsQuery","operationHash":"379a1550d6dbab80da46a9023240982d6dda2607"}} as unknown as TypedDocumentString<ClientAllVariantProductsQueryQuery, ClientAllVariantProductsQueryQueryVariables>;
export const ClientManyProductsQueryWithSearchIdDocument = {"__meta__":{"operationName":"ClientManyProductsQueryWithSearchId","operationHash":"abf1bb140fef9c63dec66074a947a895b2e3f1b4"}} as unknown as TypedDocumentString<ClientManyProductsQueryWithSearchIdQuery, ClientManyProductsQueryWithSearchIdQueryVariables>;
export const ClientProductGalleryQueryDocument = {"__meta__":{"operationName":"ClientProductGalleryQuery","operationHash":"bfc40da32b60f9404a4adb96b0856e3fbb04b076"}} as unknown as TypedDocumentString<ClientProductGalleryQueryQuery, ClientProductGalleryQueryQueryVariables>;
export const ClientProductQueryDocument = {"__meta__":{"operationName":"ClientProductQuery","operationHash":"868ebcac6fbf00cd3428c7c6faae7d7a33c94672"}} as unknown as TypedDocumentString<ClientProductQueryQuery, ClientProductQueryQueryVariables>;
export const ClientManyProductsQueryDocument = {"__meta__":{"operationName":"ClientManyProductsQuery","operationHash":"ee14fd92b4a04fc3751efcbfcb60b3886d912253"}} as unknown as TypedDocumentString<ClientManyProductsQueryQuery, ClientManyProductsQueryQueryVariables>;
export const ClientManyProductsSelectedQueryDocument = {"__meta__":{"operationName":"ClientManyProductsSelectedQuery","operationHash":"7e1b06c167e411905ceac9db11c1a6a7892cfdd6"}} as unknown as TypedDocumentString<ClientManyProductsSelectedQueryQuery, ClientManyProductsSelectedQueryQueryVariables>;
export const ClientProfileQueryDocument = {"__meta__":{"operationName":"ClientProfileQuery","operationHash":"34ea14c0d4a57ddf9bc11e4be0cd2b5a6506d3d4"}} as unknown as TypedDocumentString<ClientProfileQueryQuery, ClientProfileQueryQueryVariables>;
export const ClientRecommendationsQueryDocument = {"__meta__":{"operationName":"ClientRecommendationsQuery","operationHash":"b227071b0388469d7b90d04cff4cbc11f8f134d4"}} as unknown as TypedDocumentString<ClientRecommendationsQueryQuery, ClientRecommendationsQueryQueryVariables>;
export const ClientSearchSuggestionsQueryDocument = {"__meta__":{"operationName":"ClientSearchSuggestionsQuery","operationHash":"ee57cd392fdfde90620787c9954e2ecae47881f9"}} as unknown as TypedDocumentString<ClientSearchSuggestionsQueryQuery, ClientSearchSuggestionsQueryQueryVariables>;
export const ClientTopSearchSuggestionsQueryDocument = {"__meta__":{"operationName":"ClientTopSearchSuggestionsQuery","operationHash":"e2385b0f11726d0068f96548f57a8dd441c064e3"}} as unknown as TypedDocumentString<ClientTopSearchSuggestionsQueryQuery, ClientTopSearchSuggestionsQueryQueryVariables>;
export const ValidateSessionDocument = {"__meta__":{"operationName":"ValidateSession","operationHash":"92977fe0f4d2b5ef3f432d88c8f542eb9551422a"}} as unknown as TypedDocumentString<ValidateSessionMutation, ValidateSessionMutationVariables>;
export const ClientShippingSimulationQueryDocument = {"__meta__":{"operationName":"ClientShippingSimulationQuery","operationHash":"c35bad22f67f3eb34fea52bb49efa6b1da6b728d"}} as unknown as TypedDocumentString<ClientShippingSimulationQueryQuery, ClientShippingSimulationQueryQueryVariables>;
export const ServerManyProductsQueryDocument = {"__meta__":{"operationName":"ServerManyProductsQuery","operationHash":"70b17c9c9952b20b6f11da3593f4bde185f72f16"}} as unknown as TypedDocumentString<ServerManyProductsQueryQuery, ServerManyProductsQueryQueryVariables>;