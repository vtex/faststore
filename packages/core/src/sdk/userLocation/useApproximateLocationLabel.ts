import { deliveryPromise } from 'discovery.config'
import { useSession } from 'src/sdk/session'
import { getGlobalSettings } from 'src/utils/globalSettings'
import { textToTitleCase } from 'src/utils/utilities'

const DEFAULT_APPROXIMATE_LOCATION_LABEL = 'Near %s'

/**
 * Label shown in place of the "set location" labels for an approximate
 * session: one with a location key and a city, but no postal code.
 * The CMS text uses `%s` as the placeholder for the city.
 */
export function useApproximateLocationLabel(): string | null {
  const { city, locationKey, postalCode } = useSession()
  const { regionalization } = getGlobalSettings()

  if (
    !deliveryPromise.inferredLocation?.enabled ||
    !locationKey ||
    !city ||
    postalCode
  ) {
    return null
  }

  // A CMS field saved empty would leave the region button without text
  const cmsText = regionalization?.approximateLocationLabel
  const text = cmsText?.trim() ? cmsText : DEFAULT_APPROXIMATE_LOCATION_LABEL

  return text.replaceAll('%s', textToTitleCase(city))
}
