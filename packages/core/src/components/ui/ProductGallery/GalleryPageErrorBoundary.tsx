import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface GalleryPageErrorBoundaryProps {
  children: ReactNode
  /** Rendered while the page's products query is failing. */
  fallback: ReactNode
  page: number
  /**
   * Clears the error when it changes, so a new search (term, sort or
   * filters) tries to load the page again.
   */
  resetKey: string
}

interface GalleryPageErrorBoundaryState {
  hasError: boolean
}

/**
 * Keeps a gallery page on its loading skeleton when its products query fails,
 * instead of letting the error reach the section boundary, which would remove
 * the whole gallery (filters, sort and pages that already loaded).
 */
class GalleryPageErrorBoundary extends Component<
  GalleryPageErrorBoundaryProps,
  GalleryPageErrorBoundaryState
> {
  public state: GalleryPageErrorBoundaryState = { hasError: false }

  public static getDerivedStateFromError(): GalleryPageErrorBoundaryState {
    return { hasError: true }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(
      `Error while loading product gallery page ${this.props.page} with:\n${error?.message} ${errorInfo.componentStack}`
    )
  }

  public componentDidUpdate(prevProps: GalleryPageErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false })
    }
  }

  public render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}

export default GalleryPageErrorBoundary
