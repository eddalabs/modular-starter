// Browser shim for `isomorphic-ws`. The upstream browser build only has a
// default export, but @midnight-ntwrk/midnight-js-indexer-public-data-provider
// reads the named `WebSocket` export — which Turbopack rejects at build time.
const ws =
  typeof WebSocket !== 'undefined'
    ? WebSocket
    : typeof globalThis !== 'undefined'
      ? globalThis.WebSocket
      : undefined;

export default ws;
export { ws as WebSocket };
