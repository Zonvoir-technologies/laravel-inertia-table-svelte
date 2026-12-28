import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

import { JSDOM } from 'jsdom';
const dom = new JSDOM('', { url: 'http://localhost/' });
globalThis.document = dom.window.document;
globalThis.CustomEvent = dom.window.CustomEvent;

const server = await createServer({
  configFile: false,
  ssr: { noExternal: ['@inertiajs/svelte'] },
  plugins: [svelte()],
  server: { middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
});
try {
  const { router } = await server.ssrLoadModule('@inertiajs/svelte');
  const { render } = await server.ssrLoadModule('svelte/server');
  const { Table } = await server.ssrLoadModule('/packed/package/dist/index.js');
  const { body } = render(Table, {
    props: {
      table: {
        name: 'users',
        columns: [{ attribute: 'name', label: 'Name' }],
        rows: [{ id: 1, name: 'Ada' }],
        actions: [{ key: 'archive', label: 'Archive', bulk: true, type: 'custom' }],
      },
    },
  });
  assert.match(body, /Ada/);
  const { visitUrl } = await server.ssrLoadModule('/packed/package/dist/helpers/visitUrl.js');
  let started = false;
  let intercepted = false;
  globalThis.window = dom.window;
  const unsubscribe = router.on('before', (event) => {
    intercepted = true;
    event.preventDefault();
  });
  try {
    visitUrl('http://localhost/users', {
      onStart: () => {
        started = true;
      },
    });
    assert.ok(intercepted);
    assert.equal(started, false);
  } finally {
    unsubscribe();
  }
} finally {
  await server.close();
  dom.window.close();
}
