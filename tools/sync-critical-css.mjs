#!/usr/bin/env node
/**
 * Copies the "critical" (above-the-fold) CSS from styles.css into index.html.
 *
 * Why: a render-blocking stylesheet costs a full network round trip before first paint. Inlining the
 * small slice the first screen needs (tokens, base, navbar, hero, marquee, reduced-motion) removes that
 * wait; the complete styles.css then loads without blocking.
 *
 * styles.css stays the single source of truth. The inlined regions are fenced there with the comment
 * markers "@critical" (start) and "@end-critical" (end).
 * 
 * Run after editing anything inside those regions (colours, nav, hero, marquee):
 *     node tools/sync-critical-css.mjs
 *
 * Nothing breaks if you forget: styles.css contains the same rules and loads right after, so the page
 * ends up correct either way (you'd just see a brief flash of the old values on first paint).
 * No dependencies, just Node 18+. Not needed to deploy.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cssPath = path.join(root, 'styles.css');
const htmlPath = path.join(root, 'index.html');

const css = fs.readFileSync(cssPath, 'utf8');
const regions = [];
const re = /\/\* @critical[^\n]*\*\/([\s\S]*?)\/\* @end-critical \*\//g;
for (let m; (m = re.exec(css));) regions.push(m[1]);
if (!regions.length) { console.error('No @critical regions found in styles.css'); process.exit(1); }

// Light minification: strip comments, collapse whitespace. (Selectors keep their spaces.)
const minified = regions.join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};])\s*/g, '$1')
  .trim();

const start = '<!-- critical-css:start (generated from styles.css by tools/sync-critical-css.mjs; do not edit by hand) -->';
const end = '<!-- critical-css:end -->';
let html = fs.readFileSync(htmlPath, 'utf8');
const block = `${start}\n  <style>${minified}</style>\n  ${end}`;
const pattern = /<!-- critical-css:start[\s\S]*?<!-- critical-css:end -->/;
if (!pattern.test(html)) { console.error('Markers <!-- critical-css:start --> / <!-- critical-css:end --> not found in index.html'); process.exit(1); }
html = html.replace(pattern, () => block);
fs.writeFileSync(htmlPath, html);
console.log(`Inlined ${regions.length} critical region(s): ${(Buffer.byteLength(minified) / 1024).toFixed(1)} KB (raw) into index.html`);
