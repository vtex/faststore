import { type CreateStoreOptions, createStore } from './../store/composed'

export interface Currency {
  code: string // Ex: USD
  symbol: string // Ex: $
}

export interface GeoCoordinates {
  latitude: GLfloat
  longitude: GLfloat
}

export interface MarketingData {
  utmCampaign: string
  utmMedium: string
  utmSource: string
  utmiCampaign: string
  utmiPart: string
  utmiPage: string
}

export interface DeliveryWindow {
  startDate: string
  endDate: string
}

export interface DeliveryMode {
  deliveryChannel: string
  deliveryMethod: string
  deliveryWindow: DeliveryWindow | null
}

export interface Person {
  id: string
  email: string
  givenName: string
  familyName: string
}

export interface B2bInfo {
  customerId: string
  /** @deprecated Always `true` when `b2b` is set. Check that `b2b` is not null instead. */
  isRepresentative: boolean
  unitName: string
  unitId: string
  firstName: string
  lastName: string
  userName: string
  userEmail: string
  savedPostalCode: string
  contractName: string
  organizationManager: boolean
  /** Delegate acting on behalf of this user. `null` outside an impersonation session. */
  actorId?: string | null
  actorIdentifier?: string | null
  /** Kind of actor, e.g. `buyer-delegate`. */
  actType?: string | null
}

export interface Session {
  locale: string // en-US
  currency: Currency
  country: string // BRA
  channel: string | null
  deliveryMode: DeliveryMode | null
  addressType: string | null
  city: string | null
  postalCode: string | null
  geoCoordinates: GeoCoordinates | null
  person: Person | null
  b2b: B2bInfo | null
  marketingData: MarketingData | null
  refreshAfter: string | null // timestamp in seconds e.g. '1743042990'
}

export const createSessionStore = (
  defaultSession: Session,
  onValidate?: (value: Session) => Promise<Session | null>,
  namespace = 'fs::session',
  options?: CreateStoreOptions<Session>
) => createStore(defaultSession, namespace, onValidate, options)
