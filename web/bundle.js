// Bundles a browser script with everything it imports into one string.
import { build } from 'esbuild';
import { dirname } from 'node:path';
import { filesIn } from './folder.js';

// A browser can't read folders, so each all.js becomes a plain list of imports.
const folders = { name: 'folders', setup: b => b.onLoad({ filter: /[\\/]all\.js$/ }, ({ path }) => {
  const files = filesIn(dirname(path));
  return { contents: files.map((f, i) => `import m${i} from './${f}.js';`).join('\n') + `\nexport default { ${files.map((f, i) => `'${f}': m${i}`).join(', ')} };` };
}) };

export async function bundle(entry) {
  const out = await build({ entryPoints: [entry], absWorkingDir: import.meta.dirname, bundle: true, minify: true, format: 'iife', write: false, logLevel: 'warning', plugins: [folders] });
  return out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
}
