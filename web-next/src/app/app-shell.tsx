'use client';

import dynamic from 'next/dynamic';
import { Loading } from '@/components/loading';

// The whole DApp is browser-only (injected wallets on window.midnight, WebAuthn,
// localStorage, WASM ledger). Load it client-side only — the equivalent of the
// Vite app's `lazy(() => import('./App'))` in main.tsx.
const AppRoot = dynamic(() => import('./app-root').then((m) => m.AppRoot), {
  ssr: false,
  loading: () => <Loading />,
});

export function AppShell({ children }: { children: React.ReactNode }) {
  return <AppRoot>{children}</AppRoot>;
}
