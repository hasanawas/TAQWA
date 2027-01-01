// The panels of the tasbih: choosing, changing and adding a dhikr.
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { source, t } from '../i18n';
import { AFTER_PRAYER, type Dhikr } from '../lib/dhikr.ts';
import { useDraft } from '../state/draft';
import { patch, useApp } from '../state/store';
import { allDhikr, choose, countedToday, dhikrById, startAfterPrayer } from '../state/tasbih';
import { F, useTheme } from '../theme';
import { Icon } from './Icon';
import { Arabic, Btn, Chip, Field, Press, Row, Section, Txt } from './ui';

export function DhikrList({ onDone, onAdd }: { onDone: () => void; onAdd: () => void }) {
  const { c } = useTheme();
  const tasbih = useApp((s) => s.tasbih);
  const today = useApp(countedToday);
  const line = (d: Dhikr) => {
    const n = today[d.id] ?? 0;
    return (
      <Press key={d.id} onPress={() => { choose(d.id); onDone(); }} style={[styles.line, { borderTopColor: c.line }]}>
        <View style={{ flex: 1, gap: 1 }}>
          <Txt kind="strong">{t(d.tr) || d.ar}</Txt>
          {d.en && t(d.en) !== t(d.tr) ? <Txt kind="small" numberOfLines={2}>{t(d.en)}</Txt> : null}
          {n ? <Txt kind="tiny" color={c.primary}>{t('{n} today', { n })}</Txt> : null}
        </View>
        {d.ar && d.ar.length < 40 ? <Arabic size={21} line={1.6} style={{ maxWidth: '42%' }}>{d.ar}</Arabic> : null}
      </Press>
    );
  };
  const all = allDhikr(tasbih);
  const hidden = all.filter((d) => tasbih.hidden.includes(d.id));
  return (
    <>
      <Row first icon="beads" title={t('After the prayer')} hint={AFTER_PRAYER.map((id, i) => `${t(dhikrById(tasbih, id).tr)} ${tasbih.after[i]}`).join(' · ')} onPress={() => { startAfterPrayer(); onDone(); }} />
      {all.filter((d) => !tasbih.hidden.includes(d.id)).map(line)}
      <Btn title={t('Add your own')} kind="soft" icon="plus" onPress={onAdd} style={{ marginTop: 14 }} />
      {hidden.length > 0 && (
        <Section title={t('Hidden')}>
          {hidden.map((d, i) => <Row key={d.id} first={i === 0} title={t(d.tr)} right={<Btn title={t('Show')} kind="plain" onPress={() => patch('tasbih', { hidden: tasbih.hidden.filter((x) => x !== d.id) })} style={{ minHeight: 44, paddingHorizontal: 8 }} />} />)}
        </Section>
      )}
    </>
  );
}

export function ThisDhikr({ d, guided, onEdit, onDone }: { d: Dhikr; guided: boolean; onEdit: () => void; onDone: () => void }) {
  const { c } = useTheme();
  const tasbih = useApp((s) => s.tasbih);
  const today = useApp(countedToday)[d.id] ?? 0;
  const ever = useApp((s) => Object.values(s.tasbih.totals).reduce((sum, day) => sum + (day[d.id] ?? 0), 0));
  const target = tasbih.targets[d.id] ?? d.target;
  const setTarget = (n: number) => patch('tasbih', { targets: { ...tasbih.targets, [d.id]: n }, ...(n && tasbih.count >= n ? { count: 0, rounds: 0 } : {}) });
  return (
    <>
      {d.ar ? <Arabic center size={26} style={{ marginBottom: 6 }}>{d.ar}</Arabic> : null}
      {d.note ? <Txt kind="small" center>{t(d.note)}</Txt> : null}
      {d.source ? <Txt kind="tiny" center color={c.primary} style={{ marginTop: 4 }}>{source(d.source)}</Txt> : null}
      <View style={[styles.totals, { backgroundColor: c.sunken }]}>
        <View style={{ flex: 1, alignItems: 'center' }}><Txt kind="number" size={26}>{String(today)}</Txt><Txt kind="tiny">{t('today')}</Txt></View>
        <View style={{ flex: 1, alignItems: 'center' }}><Txt kind="number" size={26}>{String(ever)}</Txt><Txt kind="tiny">{t('in all')}</Txt></View>
      </View>
      {guided ? (
        <AfterPrayer />
      ) : (
        <Section title={t('How many in a round')}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            {[3, 7, 10, 33, 34, 99, 100].map((n) => <Chip key={n} label={String(n)} on={target === n} onPress={() => setTarget(n)} />)}
            <Chip label={t('No limit')} on={target === 0} onPress={() => setTarget(0)} />
          </View>
          <Row first title={t('Another number')} hint={t('Type any number')} right={<NumberField label={t('How many in a round')} value={target} onChange={setTarget} />} />
        </Section>
      )}
      {d.own ? (
        <>
          <Row icon="pencil-simple" title={t('Change the words')} onPress={onEdit} />
          <Row icon="trash" danger title={t('Delete this dhikr')} onPress={() => { choose('subhanallah'); patch('tasbih', { own: tasbih.own.filter((x) => x.id !== d.id) }); onDone(); }} />
        </>
      ) : guided ? null : (
        <Press onPress={() => { choose('subhanallah'); patch('tasbih', { hidden: [...tasbih.hidden, d.id] }); onDone(); }} style={styles.hide}>
          <Icon name="eye-slash" size={19} color={c.soft} />
          <Txt kind="small">{t('Hide it from my list')}</Txt>
        </Press>
      )}
    </>
  );
}

const SETS_AFTER: number[][] = [[33, 33, 34], [33, 33, 33], [10, 10, 10]];
/** How often each of the three is said after the prayer. */
function AfterPrayer() {
  const tasbih = useApp((s) => s.tasbih);
  const { after } = tasbih;
  // A step that is already past its new number would never end.
  const change = (next: number[]) => patch('tasbih', { after: next, ...(tasbih.step >= 0 && tasbih.count > next[tasbih.step] ? { count: 0 } : {}) });
  return (
    <Section title={t('How many after the prayer')}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        {SETS_AFTER.map((x) => <Chip key={x.join()} label={x.join(' · ')} on={x.join() === after.join()} onPress={() => change(x)} />)}
      </View>
      {AFTER_PRAYER.map((id, i) => {
        const name = t(dhikrById(tasbih, id).tr);
        return <Row key={id} first={i === 0} title={name} right={<NumberField label={name} value={after[i]} onChange={(n) => change(after.map((x, k) => (k === i ? n : x)))} />} />;
      })}
      <Txt kind="small" style={{ marginTop: 8 }}>{t('33, 33 and 34 make a hundred (Sahih Muslim 596). Ten of each is narrated too (Sahih al-Bukhari 6329).')}</Txt>
    </Section>
  );
}

/** A number to type in. What is not a number yet changes nothing. */
function NumberField({ value, onChange, label, empty }: { value: number; onChange: (n: number) => void; label: string; /** Nothing typed means 0. */ empty?: boolean }) {
  const { c, fs } = useTheme();
  const [words, setWords] = useState<string | null>(null);
  const type = (s: string) => {
    const digits = s.replace(/[٠-٩]/g, (x) => String(x.charCodeAt(0) - 0x660)).replace(/\D/g, '').slice(0, 5);
    setWords(digits);
    const n = Number(digits);
    if (n > 0 || empty) onChange(n);
  };
  return (
    <TextInput
      accessibilityLabel={label} allowFontScaling={false} keyboardType="number-pad" inputMode="numeric" selectTextOnFocus
      value={words ?? (value ? String(value) : '')} placeholder="∞" placeholderTextColor={c.soft} onChangeText={type} onBlur={() => setWords(null)}
      style={[styles.number, { borderColor: c.line, backgroundColor: c.raised, color: c.text, fontFamily: F.number, fontSize: fs(19) }]}
    />
  );
}

export function DhikrForm({ d, onDone }: { d?: Dhikr; onDone: () => void }) {
  const own = useApp((s) => s.tasbih.own);
  const [{ tr, ar, en, target }, change, forget] = useDraft(d ? null : 'dhikr', d ?? { tr: '', ar: '', en: '', target: 33 });
  const save = () => {
    const next: Dhikr = { id: d?.id ?? `own-${Date.now()}`, tr: tr.trim(), ar: ar.trim(), en: en.trim(), target, own: true };
    patch('tasbih', { own: d ? own.map((x) => (x.id === d.id ? next : x)) : [...own, next] });
    choose(next.id);
    forget();
    onDone();
  };
  return (
    <View style={{ gap: 14 }}>
      <Field label={t('Words')} value={tr} onChangeText={(x) => change({ tr: x })} placeholder={t('For example: Ya Rahman')} />
      <Field label={t('Arabic, if you like')} value={ar} onChangeText={(x) => change({ ar: x })} style={{ textAlign: 'right', fontSize: 20 }} />
      <Field label={t('Meaning, if you like')} value={en} onChangeText={(x) => change({ en: x })} multiline />
      <Row first title={t('How many in a round')} hint={t('Empty counts without an end')} right={<NumberField label={t('How many in a round')} value={target} empty onChange={(x) => change({ target: x })} />} />
      <Btn title={t('Save')} disabled={!tr.trim() && !ar.trim()} onPress={save} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  totals: { flexDirection: 'row', borderRadius: 16, paddingVertical: 12, marginTop: 16 },
  number: { width: 96, minHeight: 46, borderWidth: 1, borderRadius: 14, textAlign: 'center', paddingVertical: 6 },
  hide: { flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', minHeight: 48, marginTop: 14 },
});
