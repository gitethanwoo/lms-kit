'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import * as React from 'react'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

/**
 * A select whose value lives in a search param, for list filters. Choosing an
 * option replaces the URL; the server re-renders the filtered list. With
 * `resetOthers`, the other params are dropped (switching course).
 */
export function UrlSelect({
  name,
  label,
  value,
  options,
  className,
  resetOthers = false,
}: {
  name: string
  label: string
  value: string
  options: { value: string; label: string }[]
  className?: string
  resetOthers?: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [current, setCurrent] = React.useState(value)

  return (
    <Select
      items={options}
      value={current}
      onValueChange={(next) => {
        const chosen = String(next)
        setCurrent(chosen)
        const params = new URLSearchParams(resetOthers ? '' : searchParams.toString())
        params.set(name, chosen)
        router.replace(`${pathname}?${params.toString()}`, { scroll: false })
      }}
    >
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
