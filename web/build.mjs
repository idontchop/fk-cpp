// Bundles the scene into one offline file: ../hayward_modern.html
import { readFileSync, writeFileSync } from 'node:fs';
import { bundle } from './bundle.js';

const at = p => new URL(p, import.meta.url), js = await bundle('main.js');
writeFileSync(at('../hayward_modern.html'), readFileSync(at('shell.html'), 'utf8').replace('/*BUNDLE*/', () => js));
