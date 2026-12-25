// The panels of the tasbih: choosing, changing and adding a dhikr.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { source, t } from '../i18n';
import type { Dhikr } from '../lib/dhikr.ts';
import { patch, useApp } from '../state/store';
import { allDhikr, choose, countedToday, startAfterPrayer } from '../state/tasbih';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { Arabic, Btn, Chip, Field, Press, Row, Section, Stepper, Txt } from './ui';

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
      <Row first icon="beads" title={t('After the prayer')} hint={t('Subhan Allah 33, Alhamdu lillah 33, Allahu akbar 34')} onPress={() => { startAfterPrayer(); onDone(); }} />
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
  const setTarget = (n: number) => patch('tasbih', { targets: { ...tasbih.targets, [d.id]: n }, count: 0, rounds: 0 });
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
        <Txt kind="small" style={{ marginTop: 14 }}>{t('After the prayer the numbers are 33, 33 and 34. Choose this dhikr from the list to count it with your own number.')}</Txt>
      ) : (
        <Section title={t('How many in a round')}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            {[3, 7, 10, 33, 34, 99, 100].map((n) => <Chip key={n} label={String(n)} on={target === n} onPress={() => setTarget(n)} />)}
            <Chip label={t('No limit')} on={target === 0} onPress={() => setTarget(0)} />
          </View>
          <Row first title={t('Another number')} right={<Stepper label={t('How many in a round')} value={target} min={0} max={9999} show={(n) => (n ? String(n) : '∞')} onChange={setTarget} />} />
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

export function DhikrForm({ d, onDone }: { d?: Dhikr; onDone: () => void }) {
  const own = useApp((s) => s.tasbih.own);
  const [tr, setTr] = useState(d?.tr ?? '');
  const [ar, setAr] = useState(d?.ar ?? '');
  const [en, setEn] = useState(d?.en ?? '');
  const [target, setTarget] = useState(d?.target ?? 33);
  const save = () => {
    const next: Dhikr = { id: d?.id ?? `own-${Date.now()}`, tr: tr.trim(), ar: ar.trim(), en: en.trim(), target, own: true };
    patch('tasbih', { own: d ? own.map((x) => (x.id === d.id ? next : x)) : [...own, next] });
    choose(next.id);
    onDone();
  };
  return (
    <View style={{ gap: 14 }}>
      <Field label={t('Words')} value={tr} onChangeText={setTr} placeholder={t('For example: Ya Rahman')} />
      <Field label={t('Arabic, if you like')} value={ar} onChangeText={setAr} style={{ textAlign: 'right', fontSize: 20 }} />
      <Field label={t('Meaning, if you like')} value={en} onChangeText={setEn} multiline />
      <Row first title={t('How many in a round')} right={<Stepper label={t('How many in a round')} value={target} min={0} max={9999} show={(n) => (n ? String(n) : '∞')} onChange={setTarget} />} />
      <Btn title={t('Save')} disabled={!tr.trim() && !ar.trim()} onPress={save} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
  totals: { flexDirection: 'row', borderRadius: 16, paddingVertical: 12, marginTop: 16 },
  hide: { flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', minHeight: 48, marginTop: 14 },
});
