# `@eddalabs/web-next`

The **Next.js 16 (App Router)** frontend for the [Midnight Starter Template](../README.md). It is a framework port of [`web/`](../web/README.md) (Vite + TanStack Router) with the same pages, wallet widget, embedded passkey wallet and `modular-sdk` — only the shell (routing, bundling, env) changed. Both frontends share the `contract/` and `node/` packages.

> 💡 Most setup steps live in the **[root README](../README.md)**. This file documents what's specific to this package.

## Stack

- Next.js 16.3 App Router, Turbopack (default bundler)
- React 19 + TypeScript
- Tailwind CSS v4 (`@tailwindcss/postcss`) + Radix UI
- pino for structured logging
- Midnight `dapp-connector-api` + `midnight-js-*` SDKs (declared explicitly in this package)

## Local development

From the **project root** (Turbo compiles the contract first):

```bash
pnpm install
pnpm build
pnpm dev:frontend-next        # http://localhost:3000
```

Or from this directory:

```bash
pnpm dev        # next dev on port 3000
pnpm build      # copies contract keys + `next build`
pnpm start      # serve the production build
pnpm lint       # ESLint (eslint-config-next)
pnpm typecheck  # tsc --noEmit
```

Use **Node 22** (`.node-version`). `next build` static-generation workers crash with SIGSEGV under Node 23.1.

## Environment

Create `.env` from [`.env.example`](./.env.example):

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | Address of the deployed Modular contract to join (required — the app is join-only). Copy it from `node/deployments/<network>.json` after running `pnpm deploy-standalone`. |

## How the port works

The DApp is 100% browser-only (wallets injected on `window.midnight`, WebAuthn passkeys, `localStorage`, WASM ledger). So:

- `src/app/layout.tsx` is the only server component (metadata, `next/font` Inter, global CSS).
- `src/app/app-shell.tsx` loads `src/app/app-root.tsx` with `next/dynamic` + `ssr: false` — the equivalent of `lazy(() => import('./App'))` in the Vite entry. `app-root.tsx` is the port of `routes/__root.tsx`: it imports `@/globals` (Buffer/process shims) **first**, then the embedded-wallet `register` side effect, then mounts the provider tree + `MainLayout`.
- Routes are App Router pages (`src/app/{,counter,tokens,wallet-ui}/page.tsx`) that render the views in `src/views/*` (renamed from `pages/` so Next doesn't treat them as the Pages Router).
- `src/layouts/layout.tsx` uses `next/link` + `usePathname`; `views/home` uses `useRouter`.
- `@midnight-ntwrk/ledger-v8` / `onchain-runtime-v3` ship WASM via ESM integration; Turbopack bundles it without extra config. A `webpack` block in `next.config.mjs` (`asyncWebAssembly`, Buffer fallback) is kept so `next dev --webpack` / `next build --webpack` also work.
- `isomorphic-ws` is aliased to `src/shims/isomorphic-ws.js` (browser only): the upstream browser build has no named `WebSocket` export, which Turbopack rejects at build time.
- `modular-sdk/api/contractController.ts` builds the `CompiledContract` lazily (it reads `window.location.origin`) so the module is importable on the server.

## Project layout

```
src/
├── app/                 # App Router: layout, app-shell (ssr:false), app-root (providers), route pages, globals.css
├── views/               # Page-level components (home, counter, tokens, wallet-ui)
├── components/          # Shared UI (theme provider, mode toggle, ui/*)
├── modules/midnight/    # Wallet widget + embedded wallet + modular-sdk hooks/contexts
├── layouts/             # Layout wrappers
├── lib/                 # Utilities
├── shims/               # Bundler shims (isomorphic-ws)
└── globals.ts           # Buffer/process runtime shims
```

The compiled contract artifacts are copied into `public/midnight/modular/{keys,zkir}` by `pnpm copy-contract-keys` (run automatically as part of `pnpm build`). They are gitignored — run a build before deploying.
