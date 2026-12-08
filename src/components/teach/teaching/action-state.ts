/** What a teaching form's server action reports back: a problem, or what was done. */
export type ActionState = { error?: string; done?: string } | undefined
