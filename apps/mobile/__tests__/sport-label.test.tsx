// @ts-nocheck -- node fs access in a jest-only guard
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { render, screen } from '@testing-library/react-native';
import i18n from 'i18next';
import { sportLabel, sportText, titleCaseCode } from '../src/lib/sport';
import { SportChips } from '../src/features/persona/Views';
import { MatchScoreCard } from '../src/features/play/MatchScoreCard';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), canGoBack: () => true, back: jest.fn() } }));
jest.mock('../src/api/matches', () => ({}));
const t = i18n.t.bind(i18n);
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const f = join(d, n); return n === 'node_modules' || n === '__tests__' ? [] : statSync(f).isDirectory() ? walk(f) : /\.tsx?$/.test(n) ? [f] : []; });
const files = [...walk(join(__dirname, '..', 'app')), ...walk(join(__dirname, '..', 'src'))].filter((f) => !f.endsWith('lib/sport.ts'));

it('sportLabel gives names, never raw codes (en and hi)', async () => {
  expect(sportLabel('TABLE_TENNIS', t)).toBe('Table tennis'); expect(sportLabel('BADMINTON', t)).toBe('Badminton'); expect(sportLabel('FUTURE_SPORT', t)).toBe('Future sport'); expect(sportLabel(undefined, t)).toBe('');
  expect(titleCaseCode('PICKLEBALL')).toBe('Pickleball');
  await i18n.changeLanguage('hi'); expect(sportLabel('BADMINTON', t)).not.toMatch(/[A-Z_]{4,}/); expect(sportLabel('TABLE_TENNIS', t)).not.toContain('_'); await i18n.changeLanguage('en');
});
it('sportText cleans codes inside API strings', () => {
  expect(sportText('Kerala · VOLLEYBALL', t)).toBe('Kerala · Volleyball'); expect(sportText('Women U-23 · TABLE_TENNIS', t)).toBe('Women U-23 · Table tennis'); expect(sportText('LIVE now', t)).toBe('LIVE now'); expect(sportText(undefined, t)).toBe('');
});
it('rendered chips never show an UPPER_SNAKE sport code', async () => {
  await render(<SportChips codes={['TABLE_TENNIS', 'BADMINTON']} onPick={() => undefined} />);
  expect(screen.queryAllByText(/\b[A-Z]{3,}(_[A-Z]+)*\b/)).toHaveLength(0); expect(screen.getByText('Table tennis')).toBeTruthy();
  await render(<MatchScoreCard m={{ id: 'm', status: 'SCHEDULED', sportCode: 'TABLE_TENNIS', category: 'SINGLES', format: 'BEST_OF_3', pointsPerGame: 21, slots: [] }} onPress={() => undefined} />);
  expect(screen.queryAllByText(/TABLE_TENNIS|SINGLES|BEST_OF/)).toHaveLength(0);
});
it('no source renders a raw sport code as text', () => {
  const bad: string[] = [];
  const RAW = [/scopeLabel\}? ·? \$\{sport\}/, /\.segmentLabel \?\? sport\b/, /\.scopeLabel \?\? ''/, /\{[\w.?!]*[sS]portCode\}\s*(<\/|·|\{)/, /\$\{[\w.?!]*[sS]portCode\}`/, /label=\{[\w.?!]*sportCode( \?\? '')?\}/, /\{ sport \}\)/, /\{ sport: sport \?\? '' \}/];
  for (const f of files) for (const [i, line] of readFileSync(f, 'utf8').split('\n').entries()) {
    if (/key=\{|keyExtractor|params|query|sportCode=|accessibilityLabel/.test(line) && !/<Text/.test(line)) continue;
    if (RAW.some((r) => r.test(line)) && !/sportLabel/.test(line)) bad.push(`${f.split('/mobile/')[1]}:${i + 1}`);
  }
  expect(bad).toEqual([]);
});

it('every match card names its sport in the sport colour (multi-sport Live now)', async () => {
  const live = (id: string, sportCode: string) => ({ id, status: 'LIVE', sportCode, category: 'SINGLES', format: 'BEST_OF_3', pointsPerGame: 21, slots: [], games: [] });
  await render(<MatchScoreCard m={live('b', 'BADMINTON')} onPress={() => undefined} />);
  expect(screen.getByTestId('sport-tag')).toBeTruthy(); expect(screen.getByText('Badminton')).toBeTruthy(); expect(screen.getByTestId('sport-accent')).toBeTruthy();
  await render(<MatchScoreCard m={live('v', 'VOLLEYBALL')} onPress={() => undefined} />);
  expect(screen.getByText('Volleyball')).toBeTruthy(); expect(screen.getByTestId('live-pill')).toBeTruthy();
});
