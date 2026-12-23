import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  devIndicators: false,
  ...(process.env.PB_NEXT_DIST_DIR === '.next-e2e' ? {
    distDir: '.next-e2e',
    typescript: { tsconfigPath: 'tsconfig.e2e.json' },
  } : {}),
  turbopack: {
    root: __dirname,
  },
}

export default nextConfig