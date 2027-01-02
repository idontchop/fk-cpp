// Builds the game twice: ../hayward_modern.html is one offline file, and public/ is what the server hosts.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { bundle } from './bundle.js';

const at = p => new URL(p, import.meta.url), js = await bundle('main.js'), shell = readFileSync(at('shell.html'), 'utf8');
writeFileSync(at('../hayward_modern.html'), shell.replace('/*BUNDLE*/', () => js));
mkdirSync(at('public'), { recursive: true });
writeFileSync(at('public/game.js'), js);
writeFileSync(at('public/index.html'), shell.replace('<script>/*BUNDLE*/</script>', '<script src="game.js"></script>'));
