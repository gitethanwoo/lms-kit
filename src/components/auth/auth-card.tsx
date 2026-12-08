import type { ReactNode } from 'react'

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

type Props = {
  children: ReactNode
  description?: ReactNode
  footer?: ReactNode
  title: string
}

export function AuthCard({ children, description, footer, title }: Props) {
  return (
    <main className="flex min-h-svh items-center justify-center px-6 py-12">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>{children}</CardContent>
        {footer && (
          <CardFooter className="text-muted-foreground justify-center text-sm">{footer}</CardFooter>
        )}
      </Card>
    </main>
  )
}
