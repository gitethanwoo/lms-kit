import { RadioGroupItem } from '@/components/ui/radio-group'
import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'

/** A radio drawn as a bordered option with a title and a line of detail. */
export function ChoiceCard({
  value,
  title,
  description,
  children,
  disabled,
  className,
}: {
  value: string
  title: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  disabled?: boolean
  className?: string
}) {
  return (
    <Label
      className={cn(
        'cursor-pointer items-start gap-3 rounded-lg border p-4 leading-normal font-normal transition-colors hover:bg-muted/50 has-data-checked:border-primary has-data-checked:bg-muted/40',
        disabled && 'cursor-not-allowed opacity-60 hover:bg-transparent',
        className,
      )}
    >
      <RadioGroupItem value={value} disabled={disabled} className="mt-0.5" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-sm font-medium">{title}</span>
        {description && <span className="text-sm text-muted-foreground">{description}</span>}
        {children}
      </span>
    </Label>
  )
}
