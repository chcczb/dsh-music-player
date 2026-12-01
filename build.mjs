// Builds the TypeScript sources into the two artifacts the Harness loads:
//   client.js — window.__ModuleLoader__.load({ id, factory(require) { ... } })
//   index.js  — ESM Host half exporting apply(ctx)
// React is NOT bundled: the shim calls the factory's require('react'), which
// resolves against the browser module table at runtime.
import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

await build({
  entryPoints: [path.join(root, 'src/client/entry.tsx')],
  outfile: path.join(root, 'client.js'),
  bundle: true,
  format: 'iife',
  globalName: '__musicPlayerPlugin',
  target: 'es2022',
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
  alias: { react: path.join(root, 'src/client/react-shim.ts') },
  banner: {
    js: "window.__ModuleLoader__.load({\n  id: '@local/music-player',\n  factory(require) {",
  },
  footer: {
    js: "return __musicPlayerPlugin.default;\n  },\n});",
  },
  legalComments: 'none',
  logLevel: 'info',
});

await build({
  entryPoints: [path.join(root, 'src/host/index.ts')],
  outfile: path.join(root, 'index.js'),
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  legalComments: 'none',
  logLevel: 'info',
});

console.log('build ok');