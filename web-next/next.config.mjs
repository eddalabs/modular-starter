
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Monorepo root: lets Turbopack/webpack resolve the @eddalabs/contract workspace
// symlink and the hoisted @midnight-ntwrk packages.
const monorepoRoot = path.resolve(__dirname, '..');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@eddalabs/contract'],
  outputFileTracingRoot: monorepoRoot,
  turbopack: {
    root: monorepoRoot,
    resolveAlias: {
      // See src/shims/isomorphic-ws.js
      'isomorphic-ws': { browser: './src/shims/isomorphic-ws.js' },
    },
  },
  // Fallback when running with `--webpack` (next dev --webpack / next build --webpack).
  // The Midnight ledger/onchain-runtime packages load WASM via ESM integration
  // (`import * as wasm from "./x_bg.wasm"`), which webpack needs asyncWebAssembly for.
  webpack: (config, { isServer, webpack }) => {
    config.experiments = { ...config.experiments, asyncWebAssembly: true, layers: true };
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
        'isomorphic-ws': path.resolve(__dirname, 'src/shims/isomorphic-ws.js'),
      };
      config.resolve.fallback = {
        ...config.resolve.fallback,
        buffer: 'buffer',
        fs: false,
        path: false,
      };
      config.plugins.push(
        new webpack.ProvidePlugin({ Buffer: ['buffer', 'Buffer'] }),
      );
    }
    return config;
  },
};

export default nextConfig;
