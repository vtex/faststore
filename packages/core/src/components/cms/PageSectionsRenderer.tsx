import type { Section } from '@vtex/client-cms'
import type { ReactNode } from 'react'

export type PageSectionsRendererProps = {
  /** Built-in values include home, pdp, plp, search, landingPage, and login. */
  contentType: string
  sections: Section[]
  settings?: Record<string, unknown>
  renderSections: (sections: Section[]) => ReactNode
}

export default function PageSectionsRenderer({
  contentType: _contentType,
  sections,
  settings: _settings,
  renderSections,
}: Readonly<PageSectionsRendererProps>) {
  return <>{renderSections(sections)}</>
}
