import type { CollectionConfig, Field } from 'payload'

import { isStaff } from '@/access/lms'

const jobFields = (statuses: string[]): Field[] => [
  {
    name: 'status',
    type: 'select',
    defaultValue: 'pending',
    required: true,
    options: statuses.map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value })),
  },
  { name: 'jobId', type: 'text' },
  { name: 'error', type: 'text' },
]

/**
 * A lesson video. The original goes to the uploads bucket straight from the
 * browser; the worker then has it encoded to HLS (MediaConvert on AWS, ffmpeg
 * in the sandbox) and captioned (Transcribe on AWS, Cohere Transcribe Nano in
 * the sandbox). Both report back through the media events queue.
 *
 * Keys point into the video bucket, under `VIDEO_PATH_PREFIX/<id>/`, which is
 * what `/video/*` serves.
 */
export const Videos: CollectionConfig = {
  slug: 'videos',
  admin: {
    defaultColumns: ['title', 'course', 'status', 'updatedAt'],
    group: 'Courses',
    useAsTitle: 'title',
  },
  access: {
    create: isStaff,
    delete: isStaff,
    read: isStaff,
    update: isStaff,
  },
  versions: false,
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'course', type: 'relationship', relationTo: 'courses', required: true, index: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'uploading',
      required: true,
      index: true,
      options: [
        { label: 'Uploading', value: 'uploading' },
        { label: 'Processing', value: 'processing' },
        { label: 'Ready', value: 'ready' },
        { label: 'Failed', value: 'failed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'poster',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Shown before the video plays. Taken from the video when left empty.' },
    },
    {
      name: 'original',
      type: 'group',
      fields: [
        { name: 'key', type: 'text', required: true, admin: { readOnly: true } },
        { name: 'filename', type: 'text', required: true },
        { name: 'contentType', type: 'text' },
        { name: 'size', type: 'number' },
      ],
    },
    {
      name: 'output',
      type: 'group',
      admin: { description: 'Filled in when encoding finishes.' },
      fields: [
        { name: 'hls', type: 'text', admin: { description: 'Key of the HLS manifest.' } },
        {
          name: 'poster',
          type: 'text',
          admin: { description: 'Key of the frame taken for the poster.' },
        },
        { name: 'durationSeconds', type: 'number', min: 0 },
        { name: 'width', type: 'number' },
        { name: 'height', type: 'number' },
        { name: 'captions', type: 'text', admin: { description: 'Key of the WebVTT captions.' } },
        { name: 'transcript', type: 'textarea' },
      ],
    },
    {
      name: 'encode',
      type: 'group',
      admin: { position: 'sidebar' },
      fields: jobFields(['pending', 'running', 'complete', 'failed']),
    },
    {
      name: 'captions',
      type: 'group',
      admin: { position: 'sidebar' },
      fields: jobFields(['pending', 'running', 'complete', 'failed', 'skipped']),
    },
  ],
}
