import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    // Learners hand in photographs through server actions.
    serverActions: { bodySizeLimit: '20mb' },
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
    // Media files redirect to signed S3 URLs. In the sandbox those point at the
    // local S3 stand-in, which the optimizer refuses as a private address
    // unless told otherwise. Real S3 never needs this.
    dangerouslyAllowLocalIP: /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(
      process.env.S3_ENDPOINT ?? '',
    ),
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
