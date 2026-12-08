/** What an authoring action tells its form: an error to show, or what it did. */
export type ActionState = {
  error?: string
  message?: string
  /** Where to go next, for actions the page calls itself (uploads). */
  next?: string
}

export const idle: ActionState = {}
