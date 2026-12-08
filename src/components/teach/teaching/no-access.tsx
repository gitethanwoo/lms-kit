import Link from 'next/link'

import { Page } from '@/components/shell/page'
import { Topbar } from '@/components/shell/topbar'
import { buttonVariants } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'

import type { Need } from './data'

/** A teaching screen the viewer's role doesn't cover, in plain words. */
export function NoAccess({ crumb, need }: { crumb: string; need: Need }) {
  return (
    <>
      <Topbar crumbs={[{ label: crumb }]} />
      <Page>
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>You don’t have access</EmptyTitle>
            <EmptyDescription>
              {need === 'grade'
                ? 'Only instructors and graders of a course can review its work.'
                : 'Only a course’s instructors can manage this. Ask one of them if you need it.'}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/teach" className={buttonVariants({ variant: 'outline' })}>
              Back to teaching
            </Link>
          </EmptyContent>
        </Empty>
      </Page>
    </>
  )
}
