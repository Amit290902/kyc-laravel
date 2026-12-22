import type { NextConfig } from 'next';
import path from 'path';

const isExport = process.env.NEXT_EXPORT?.trim() === 'true' || process.env.NODE_ENV === 'production';

const config: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  ...(isExport ? { output: 'export' } : {}),
  images: {
    unoptimized: true,
  },
  async rewrites() {
    if (isExport) return [];
    return [{ source: '/api/:path*', destination: `${process.env.BACKEND_URL || 'http://127.0.0.1:8000'}/api/:path*` }];
  },
};

export default config;
