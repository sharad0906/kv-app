// @ts-nocheck -- node fs access in a jest-only guard
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import en from '../../../packages/i18n/src/en.json';
import hi from '../../../packages/i18n/src/hi.json';

/** Guard: every literal t() key exists in en and hi, no empty strings, hi mirrors en, controls are never bare. */
type Tree = { [k: string]: string | Tree };
const leaves = (o: Tree, p = ''): [string, string][] => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[p + k, v] as [string, string]] : leaves(v, `${p}${k}.`)));
const E = new Map(leaves(en as Tree)); const H = new Map(leaves(hi as Tree));
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const f = join(d, n); return n === 'node_modules' || n === '__tests__' ? [] : statSync(f).isDirectory() ? walk(f) : /\.tsx?$/.test(n) ? [f] : []; });
const files = [...walk(join(__dirname, '..', 'app')), ...walk(join(__dirname, '..', 'src'))];
const tops = new Set(Object.keys(en));
const has = (m: Map<string, string>, k: string) => m.has(k) || m.has(`${k}_one`) || m.has(`${k}_other`);

it('every t() key exists in en and hi', () => {
  const missing: string[] = [];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    for (const line of src.split('\n')) {
      if (!/\bt\(/.test(line)) continue;
      for (const m of line.matchAll(/['"]([a-zA-Z][A-Za-z0-9]*\.[A-Za-z0-9_.]*[A-Za-z0-9_])['"]/g)) {
        const k = m[1]; if (!tops.has(k.split('.')[0])) continue;
        if (!has(E, k)) missing.push(`en ${k} (${f.split('/mobile/')[1]})`); else if (!has(H, k)) missing.push(`hi ${k} (${f.split('/mobile/')[1]})`);
      }
    }
  }
  expect(missing).toEqual([]);
});
it('no empty strings; hi has every en key', () => {
  const empty = [...E, ...H].filter(([, v]) => !v.trim()).map(([k]) => k);
  const notHi = [...E.keys()].filter((k) => !H.has(k));
  expect({ empty, notHi }).toEqual({ empty: [], notHi: [] });
});
it('no empty label props and no bare Radio/Checkbox/Toggle without visible text', () => {
  const bad: string[] = [];
  for (const f of files) for (const [i, line] of readFileSync(f, 'utf8').split('\n').entries()) {
    if (/label=(""|''|\{''\}|\{""\})/.test(line)) bad.push(`${f.split('/mobile/')[1]}:${i + 1} empty label`);
    if (/<(Radio|Checkbox|Toggle)\b[^>]*\blabel=/.test(line) && !/<Text\b/.test(line) && !/<Text\b/.test(readFileSync(f, 'utf8').split('\n').slice(Math.max(0, i - 2), i + 3).join('\n')) && !f.endsWith('preview.tsx')) bad.push(`${f.split('/mobile/')[1]}:${i + 1} control without visible text`);
  }
  expect(bad).toEqual([]);
});
