// Bundles the scene into one offline file: ../hayward_modern.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const at = p => new URL(p, import.meta.url);
const out = await build({ entryPoints: ['main.js'], absWorkingDir: import.meta.dirname, bundle: true, minify: true, format: 'iife', write: false, logLevel: 'warning' });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
writeFileSync(at('../hayward_modern.html'), readFileSync(at('shell.html'), 'utf8').replace('/*BUNDLE*/', () => js));
