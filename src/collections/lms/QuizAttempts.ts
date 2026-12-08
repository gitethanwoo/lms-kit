import type { CollectionConfig } from 'payload'

import { isStaff, staffOrSelf } from '@/access/lms'

/** A learner's attempt at a quiz. Saved as they answer; submitted once. */
export const QuizAttempts: CollectionConfig = {
  slug: 'quiz-attempts',
  admin: { defaultColumns: ['quiz', 'learner', 'number', 'submittedAt'], group: 'Teaching' },
  access: {
    create: isStaff,
    delete: isStaff,
    read: staffOrSelf('learner'),
    update: isStaff,
  },
  indexes: [{ fields: ['quiz', 'learner', 'number'], unique: true }],
  fields: [
    { name: 'quiz', type: 'relationship', relationTo: 'quizzes', required: true, index: true },
    { name: 'learner', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'number', type: 'number', min: 1, required: true },
    {
      name: 'answers',
      type: 'json',
      required: true,
      admin: {
        description: 'The chosen choice for each question, by position; null when unanswered.',
      },
    },
    { name: 'submittedAt', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
