// next.config.ts
import type { NextConfig } from 'next';
import path from 'path';
import CopyWebpackPlugin from 'copy-webpack-plugin';

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: [
    'puppeteer-core',
    '@sparticuz/chromium',
    'sharp',
    '@techstark/opencv-js',
    'js-clipper',
  ],
  transpilePackages: [
    'onnxruntime-web'
  ],
  // The OCR engine loads these by path, so Next.js does not notice that it needs them and
  // Vercel would leave them out.
  outputFileTracingIncludes: {
    '/api/readTextAndReplace': [
      './node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs',
      './node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm',
    ],
  },
  turbopack: {},
  experimental: {
    optimizeCss: true,
    optimizePackageImports: ['lucide-react'],
  },
  // Images are served by app/api/img. This makes sure nothing can fall back to the
  // Vercel image optimizer and its monthly transformation limit.
  images: { unoptimized: true },

  // Crawlers get the title and preview in the first HTML they receive, and a real 404 for
  // manga that do not exist. Everyone else gets the page at once and these follow.
  htmlLimitedBots: /bot\b|crawler|spider|-Google|Google-|Lighthouse|Slurp|facebookexternalhit|facebookcatalog|WhatsApp|SkypeUriPreview|BingPreview|Yeti|baidu|yandex|sogou|ia_archiver|embed|preview/i,

  // Add performance headers
  async headers() {
    return [
      {
        // API routes set their own cache headers, so that errors are never cached.
        source: '/flags/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/:file(logo.svg|placeholder.jpg|og.png|.*icon-.*\\.png)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
        ],
      },
    ];
  },

  webpack: (config, { isServer }) => {
    if (isServer) {
      config.plugins.push(
        new CopyWebpackPlugin({
          patterns: [
            {
              from: path.join(process.cwd(), 'node_modules/onnxruntime-web/dist/*.wasm'),
              to: 'wasm/[name][ext]',
              noErrorOnMissing: true,
            },
            {
              from: path.join(process.cwd(), 'node_modules/onnxruntime-web/dist/*.mjs'),
              to: 'wasm/[name][ext]',
              noErrorOnMissing: true,
            },
            {
              from: path.join(process.cwd(), 'scripts/models/*.onnx'),
              to: 'scripts/models/[name][ext]',
              noErrorOnMissing: true,
            },
            {
              from: path.join(process.cwd(), 'scripts/models/*.txt'),
              to: 'scripts/models/[name][ext]',
              noErrorOnMissing: true,
            },
          ],
        })
      );
    }
    return config;
  },
};

export default nextConfig;