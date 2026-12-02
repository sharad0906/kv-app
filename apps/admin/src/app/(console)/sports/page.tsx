'use client';
import { useEffect, useState } from 'react';
import { friendly, t } from '@/lib/messages';
import { Button, Card, Field } from '@/components/ui';
import { emptySport, toBody, toForm, validateSport, type SportForm } from '@/lib/sportForm';
import { CONFIG_DEFAULTS, parseConfigValue } from '@/lib/configKeys';
import { useCities, useForceEnable, useSaveConfig, useSaveSport, useSports } from '@/lib/queries';

const msg = (e: unknown) => friendly((e as { code?: string }).code);

function SportEditor({ initial, isNew, onDone }: { initial: SportForm; isNew: boolean; onDone: () => void }) {
  const [f, setF] = useState(initial); const [errs, setErrs] = useState<Record<string, string>>({}); const [status, setStatus] = useState<string>();
  const save = useSaveSport(); const cities = useCities(); const force = useForceEnable();
  useEffect(() => { setF(initial); setErrs({}); setStatus(undefined); }, [initial]);
  const up = <K extends keyof SportForm>(k: K, v: SportForm[K]) => setF((x) => ({ ...x, [k]: v }));
  const onSave = async () => {
    const e = validateSport(f); setErrs(e); if (Object.keys(e).length) return;
    try { await save.mutateAsync(toBody(f)); setStatus('Saved. Apps pick this up within 5 minutes.'); if (isNew) onDone(); } catch (x) { setStatus(msg(x)); }
  };
  const sel = 'h-10 rounded-md border border-line bg-card px-2 text-sm';
  const rm = (k: 'skills' | 'attributes' | 'venueTypes', i: number) => up(k, f[k].filter((_, j) => j !== i) as never);
  return (
    <Card className="space-y-4">
      <h2 className="text-base font-bold">{isNew ? 'New sport' : f.name}</h2>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Code" value={f.code} disabled={!isNew} onChange={(e) => up('code', e.target.value.toUpperCase())} error={errs.code} />
        <Field label="Name" value={f.name} onChange={(e) => up('name', e.target.value)} error={errs.name} />
        <Field label="Name (Hindi)" value={f.nameHi} onChange={(e) => up('nameHi', e.target.value)} />
        <Field label="Abbreviation" value={f.abbr} maxLength={3} onChange={(e) => up('abbr', e.target.value.toUpperCase())} error={errs.abbr} />
        <Field label="Colour" value={f.color} onChange={(e) => up('color', e.target.value)} error={errs.color} />
        <label className="flex items-center gap-2 pt-6 text-sm font-semibold"><input type="checkbox" checked={f.enabled} onChange={(e) => up('enabled', e.target.checked)} className="size-5" />Enabled</label>
      </div>

      <fieldset className="space-y-2"><legend className="text-sm font-bold">Skills</legend>
        {f.skills.map((s, i) => (
          <div key={i} className="flex items-end gap-2">
            <Field label={`Skill ${i + 1} code`} value={s.code} onChange={(e) => up('skills', f.skills.map((x, j) => (j === i ? { ...x, code: e.target.value.toUpperCase() } : x)))} />
            <Field label="Label" value={s.label} onChange={(e) => up('skills', f.skills.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
            <label className="flex h-12 items-center gap-1 text-xs font-semibold"><input type="checkbox" checked={s.optional} onChange={(e) => up('skills', f.skills.map((x, j) => (j === i ? { ...x, optional: e.target.checked } : x)))} />Optional</label>
            <Button variant="secondary" aria-label={`Remove skill ${i + 1}`} onClick={() => rm('skills', i)}>✕</Button>
            <div className="flex flex-col"><button aria-label="Move up" disabled={i === 0} className="h-6 px-2" onClick={() => up('skills', swap(f.skills, i, i - 1))}>↑</button><button aria-label="Move down" disabled={i === f.skills.length - 1} className="h-6 px-2" onClick={() => up('skills', swap(f.skills, i, i + 1))}>↓</button></div>
          </div>
        ))}
        {errs.skills ? <p role="alert" className="text-xs text-danger">{errs.skills}</p> : null}
        <Button variant="secondary" className="h-10" onClick={() => up('skills', [...f.skills, { code: '', label: '', optional: false }])}>Add skill</Button>
      </fieldset>

      <fieldset className="space-y-2"><legend className="text-sm font-bold">Player attributes</legend>
        {f.attributes.map((a, i) => (
          <div key={i} className="flex items-end gap-2">
            <Field label="Code" value={a.code} onChange={(e) => up('attributes', f.attributes.map((x, j) => (j === i ? { ...x, code: e.target.value.toUpperCase() } : x)))} />
            <Field label="Label" value={a.label} onChange={(e) => up('attributes', f.attributes.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
            <select aria-label="Type" className={sel} value={a.type} onChange={(e) => up('attributes', f.attributes.map((x, j) => (j === i ? { ...x, type: e.target.value as never } : x)))}><option>ENUM</option><option>TEXT</option><option>NUMBER</option></select>
            {a.type === 'ENUM' ? <Field label="Options (comma separated)" value={a.options} onChange={(e) => up('attributes', f.attributes.map((x, j) => (j === i ? { ...x, options: e.target.value } : x)))} /> : null}
            <Button variant="secondary" aria-label={`Remove attribute ${i + 1}`} onClick={() => rm('attributes', i)}>✕</Button>
          </div>
        ))}
        {errs.attributes ? <p role="alert" className="text-xs text-danger">{errs.attributes}</p> : null}
        <Button variant="secondary" className="h-10" onClick={() => up('attributes', [...f.attributes, { code: '', label: '', type: 'TEXT', options: '' }])}>Add attribute</Button>
      </fieldset>

      <fieldset className="space-y-2"><legend className="text-sm font-bold">Venue types</legend>
        {f.venueTypes.map((v, i) => (
          <div key={i} className="flex items-end gap-2">
            <Field label="Code" value={v.code} onChange={(e) => up('venueTypes', f.venueTypes.map((x, j) => (j === i ? { ...x, code: e.target.value.toUpperCase() } : x)))} />
            <Field label="Label" value={v.label} onChange={(e) => up('venueTypes', f.venueTypes.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
            <Button variant="secondary" aria-label={`Remove venue type ${i + 1}`} onClick={() => rm('venueTypes', i)}>✕</Button>
          </div>
        ))}
        {errs.venueTypes ? <p role="alert" className="text-xs text-danger">{errs.venueTypes}</p> : null}
        <Button variant="secondary" className="h-10" onClick={() => up('venueTypes', [...f.venueTypes, { code: '', label: '' }])}>Add venue type</Button>
      </fieldset>

      <div className="flex items-center gap-3">
        <Button onClick={onSave} disabled={save.isPending}>Save sport</Button>
        {status ? <span role="status" className="text-sm text-muted">{status}</span> : null}
      </div>

      {!isNew ? (
        <fieldset className="space-y-2 border-t border-line pt-4"><legend className="text-sm font-bold">City force-enable (BR-01)</legend>
          <p className="text-xs text-muted">Shows the sport in discovery for a city even below the minimum-coaches threshold.</p>
          <div className="flex flex-wrap gap-2">
            {cities.data?.map((c) => (
              <span key={c.id} className="flex items-center gap-1">
                <span className="text-sm font-semibold">{c.name}</span>
                <Button variant="secondary" className="h-10" onClick={() => force.mutate({ sportCode: f.code, cityId: c.id!, forceEnabled: true })}>Force on</Button>
                <Button variant="secondary" className="h-10" onClick={() => force.mutate({ sportCode: f.code, cityId: c.id!, forceEnabled: false })}>Off</Button>
              </span>
            ))}
          </div>
          {force.isError ? <p role="alert" className="text-xs text-danger">{msg(force.error)}</p> : force.isSuccess ? <p role="status" className="text-xs text-success">Saved</p> : null}
        </fieldset>
      ) : null}
    </Card>
  );
}
function swap<T>(a: T[], i: number, j: number): T[] { const c = [...a]; [c[i], c[j]] = [c[j], c[i]]; return c; }

function ConfigEditor() {
  const save = useSaveConfig();
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(CONFIG_DEFAULTS).map(([k, v]) => [k, JSON.stringify(v)])));
  const [errs, setErrs] = useState<Record<string, string>>({}); const [ok, setOk] = useState<string>();
  const onSave = async (k: string) => {
    const p = parseConfigValue(vals[k]); if (!p.ok) { setErrs({ ...errs, [k]: 'Not valid JSON' }); return; }
    setErrs({ ...errs, [k]: '' }); setOk(undefined);
    try { await save.mutateAsync({ key: k, value: p.value }); setOk(`${k} saved (audit-logged)`); } catch (x) { setErrs((e) => ({ ...e, [k]: msg(x) })); }
  };
  return (
    <Card className="space-y-3">
      <h2 className="text-base font-bold">Config keys</h2>
      <p className="text-xs text-muted">Every change is audit-logged. Values are JSON.</p>
      {Object.keys(CONFIG_DEFAULTS).map((k) => (
        <div key={k} className="flex items-end gap-2">
          <div className="flex-1"><Field label={k} value={vals[k]} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} error={errs[k] || undefined} /></div>
          <Button variant="secondary" aria-label={`Save ${k}`} onClick={() => onSave(k)}>Save</Button>
        </div>
      ))}
      {ok ? <p role="status" className="text-sm text-success">{ok}</p> : null}
    </Card>
  );
}

export default function SportsAdmin() {
  const sports = useSports(); const [sel, setSel] = useState<string>();
  const found = sports.data?.find((s) => s.code === sel);
  const initial = sel === '__new' ? emptySport() : found ? toForm(found) : undefined;
  return (
    <div className="space-y-4">
      <h1 className="text-[22px] font-extrabold">A04 · {t.nav.sports}</h1>
      {sports.isLoading ? <p role="status" className="text-muted">{t.loading}</p> : sports.isError ? (
        <Card><p role="alert">{msg(sports.error)}</p><Button variant="secondary" onClick={() => sports.refetch()}>{t.retry}</Button></Card>
      ) : (
        <div className="flex flex-wrap gap-2">
          {sports.data?.map((s) => (
            <button key={s.code} onClick={() => setSel(s.code)} aria-pressed={sel === s.code}
              className={`flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm font-bold ${sel === s.code ? 'border-primary bg-primary text-white' : 'border-line bg-card'}`}>
              <span className="size-2 rounded-full" style={{ background: s.color }} />{s.name}
            </button>
          ))}
          <button onClick={() => setSel('__new')} className="min-h-11 rounded-full border border-dashed border-primary px-3 text-sm font-bold text-primary">+ New sport</button>
        </div>
      )}
      {initial ? <SportEditor key={sel} initial={initial} isNew={sel === '__new'} onDone={() => setSel(undefined)} /> : null}
      <ConfigEditor />
    </div>
  );
}
