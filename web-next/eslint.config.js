import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const config = [
  { ignores: ['.next/**', 'node_modules/**', 'public/**', 'next-env.d.ts'] },
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      'no-console': ['warn', { allow: ['error', 'warn'] }],
      '@next/next/no-img-element': 'off',
      // React Compiler-era rule not enforced in the Vite app; keep parity as a warning.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
];

export default config;
