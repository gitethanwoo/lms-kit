import type { CollectionConfig } from 'payload'

import { createFolderField, createTagField } from 'payload'

import { staticDir } from './static-dir'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    createFolderField({ relationTo: 'folders' }),
    createTagField({ relationTo: 'tags' }),
  ],
  upload: { staticDir: staticDir('media') },
}
