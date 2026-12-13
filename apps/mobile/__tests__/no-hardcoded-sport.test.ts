declare const require: (m: string) => any; declare const __dirname: string;
const fs = require('fs'); const path = require('path');
import en from '../../../packages/i18n/src/en.json';
import hi from '../../../packages/i18n/src/hi.json';

/** D-202: user-facing copy never names a specific sport unless it is sport data (names map) or a sport-specific screen. */
const NAME = /badminton|volleyball|cricket|football|shuttle|बैडमिंटन|वॉलीबॉल|क्रिकेट|फ़ुटबॉल|फुटबॉल/i;
const flat = (o: unknown, pre = ''): [string, string][] => Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => (typeof v === 'string' ? [[pre + k, v] as [string, string]] : v && typeof v === 'object' ? flat(v, `${pre}${k}.`) : []));
const ALLOW_KEYS = [/^sportNames\./, /\.sportsLine$/];
test.each([['en', en], ['hi', hi]])('%s strings carry no hard-coded sport name', (_l, d) => {
  const bad = flat(d).filter(([k, v]) => NAME.test(v) && !ALLOW_KEYS.some((r) => r.test(k))).map(([k]) => k);
  expect(bad).toEqual([]);
});

const ROOT = path.join(__dirname, '..');
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e: any) => (e.isDirectory() ? (e.name === 'node_modules' || e.name === '__tests__' ? [] : walk(path.join(d, e.name))) : e.name.endsWith('.tsx') ? [path.join(d, e.name)] : []));
const SPORT_SCREENS = [/features\/volleyball\//, /app\/preview\.tsx$/, /features\/scoring\//, /features\/badminton\//];
test('screens have no sport name in JSX text or label literals', () => {
  const files = [...walk(path.join(ROOT, 'app')), ...walk(path.join(ROOT, 'src'))].filter((f: string) => !SPORT_SCREENS.some((r) => r.test(f)));
  const hits = files.filter((f: string) => fs.readFileSync(f, 'utf8').split('\n').some((l: string) => /((?<![=-])>[^<>{}()=;']*|(title|label|placeholder|accessibilityLabel)=")(Badminton|Volleyball|Cricket|Football|shuttle)/i.test(l))).map((f: string) => path.relative(ROOT, f));
  expect(hits).toEqual([]);
});
