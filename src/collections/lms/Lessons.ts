import type { Block, CollectionConfig } from 'payload'

import { isStaff } from '@/access/lms'

import { changeNoteField, courseField, courseSlugField, perCourseSlugIndex } from './fields'

const TextBlock: Block = {
  slug: 'text',
  interfaceName: 'LessonTextBlock',
  fields: [{ name: 'body', type: 'textarea', required: true }],
}

const VideoBlock: Block = {
  slug: 'video',
  interfaceName: 'LessonVideoBlock',
  fields: [{ name: 'video', type: 'relationship', relationTo: 'videos', required: true }],
}

const FileBlock: Block = {
  slug: 'file',
  interfaceName: 'LessonFileBlock',
  fields: [{ name: 'document', type: 'upload', relationTo: 'documents', required: true }],
}

/**
 * A lesson. Learners see the published version; edits stay in a draft until
 * the instructor publishes them. Every save is kept in the version history.
 */
export const Lessons: CollectionConfig = {
  slug: 'lessons',
  admin: {
    defaultColumns: ['title', 'course', 'format', '_status', 'updatedAt'],
    group: 'Courses',
    useAsTitle: 'title',
  },
  access: {
    create: isStaff,
    delete: isStaff,
    read: isStaff,
    update: isStaff,
  },
  indexes: perCourseSlugIndex,
  versions: { drafts: true, maxPerDoc: 50 },
  fields: [
    { name: 'title', type: 'text', required: true },
    courseSlugField,
    courseField,
    { name: 'intro', type: 'textarea' },
    {
      name: 'format',
      type: 'select',
      defaultValue: 'reading',
      required: true,
      options: [
        { label: 'Reading', value: 'reading' },
        { label: 'Video', value: 'video' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'blocks', type: 'blocks', blocks: [TextBlock, VideoBlock, FileBlock] },
    {
      name: 'release',
      type: 'group',
      fields: [
        {
          name: 'rule',
          type: 'select',
          defaultValue: 'immediately',
          required: true,
          options: [
            { label: 'Immediately', value: 'immediately' },
            { label: 'After another lesson is complete', value: 'after' },
          ],
        },
        {
          name: 'after',
          type: 'relationship',
          relationTo: 'lessons',
          admin: { condition: (_, sibling) => sibling?.rule === 'after' },
        },
      ],
    },
    {
      name: 'completion',
      type: 'select',
      defaultValue: 'learner-marks-complete',
      required: true,
      options: [
        { label: 'Learner marks it complete', value: 'learner-marks-complete' },
        { label: 'After the video ends', value: 'after-video' },
      ],
    },
    {
      name: 'transcript',
      type: 'array',
      labels: { singular: 'Paragraph', plural: 'Transcript' },
      admin: {
        description: 'Shown under the video. Filled from the video’s captions when left empty.',
      },
      fields: [{ name: 'text', type: 'textarea', required: true }],
    },
    {
      name: 'archived',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Archived lessons leave the course. Learners who follow an old link are told why.',
        position: 'sidebar',
      },
    },
    changeNoteField,
  ],
}
