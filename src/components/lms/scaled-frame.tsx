'use client'

import * as React from 'react'

/**
 * Lays its content out at a desktop width and shrinks it to fit the space it
 * has, for previews of whole pages. The copy is for looking at: it's inert and
 * hidden from assistive technology, so its links and headings aren't the
 * page's own.
 */
export function ScaledFrame({
  width = 1180,
  className,
  children,
}: {
  /** The width the content is laid out at, before scaling. */
  width?: number
  className?: string
  children: React.ReactNode
}) {
  const outer = React.useRef<HTMLDivElement>(null)
  const [scale, setScale] = React.useState(0.5)

  React.useLayoutEffect(() => {
    const element = outer.current
    if (!element) return
    const measure = () => setScale(Math.min(1, element.clientWidth / width))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [width])

  return (
    <div ref={outer} className={className}>
      <div inert aria-hidden style={{ width, zoom: scale }}>
        {children}
      </div>
    </div>
  )
}
