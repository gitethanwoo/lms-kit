import { demoEnabled, demoPeople } from '@/lms/demo/people'
import { canTeach, type Viewer } from '@/lms/viewer'

/** What the shell needs to know about the viewer. */
export function shellProps(viewer: Viewer | null) {
  return {
    viewer: viewer?.person ?? null,
    canTeach: canTeach(viewer),
    demoPeople: demoEnabled()
      ? Object.entries(demoPeople).map(([key, person]) => ({ key, name: person.name }))
      : undefined,
  }
}
