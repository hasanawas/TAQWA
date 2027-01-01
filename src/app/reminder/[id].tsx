import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Wall } from '../../components/Lattice';
import { DatePick } from '../../components/MonthGrid';
import { DayPicker, TimeButton } from '../../components/time';
import { Aside, Box, Btn, Chip, Choice, Field, inset, Note, Page, Pick, Row, Section, Sheet, Stepper, Toggle, Txt, goBack } from '../../components/ui';
import { t } from '../../i18n';
import { HIJRI_MONTHS } from '../../lib/hijri.ts';
import { TIMES } from '../../lib/prayer.ts';
import { defaultReminders, nameOf, prayerText, repeatText, sunnahText, whenText, type Anchor, type Reminder, type Repeat } from '../../lib/reminders.ts';
import { dayKey, parseKey } from '../../lib/time.ts';
import { tryReminder } from '../../native/sync';
import { SoundPick } from '../../screens/Reminders';
import { use24, useNames, useToday } from '../../state/clock';
import { fillFor } from '../../state/daily';
import { editReminder, hijriAdjust, set, useApp } from '../../state/store';
import { useTheme } from '../../theme';

const originals = new Map(defaultReminders().map((r) => [r.id, r]));
const blank = (): Reminder => ({
  id: `own-${Date.now().toString(36)}`, group: 'own', title: '', body: '', on: true, when: { type: 'clock', minutes: 9 * 60 }, repeat: { type: 'days', days: [] }, sound: 'default', vibrate: true, opens: '/',
});

/** Change any reminder, or write a new one. Changes to an existing one count at once. */
export default function Editor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const saved = useApp((s) => s.reminders.find((r) => r.id === id));
  const [draft, setDraft] = useState<Reminder>(blank);
  if (id !== 'new' && !saved) {
    return (
      <Page title={t('Reminder')}>
        <Txt style={{ marginTop: 20 }}>{t('This reminder was deleted.')}</Txt>
      </Page>
    );
  }
  const isNew = id === 'new';
  const r = saved ?? draft;
  const change = (x: Partial<Reminder>) => (isNew ? setDraft({ ...r, ...x }) : editReminder(r.id, x));
  const save = () => {
    set((s) => ({ reminders: [...s.reminders, { ...draft, title: draft.title.trim(), body: draft.body.trim() }] }));
    goBack();
  };
  return <Form key={r.id} r={r} change={change} isNew={isNew} save={save} />;
}

function Form({ r, change, isNew, save }: { r: Reminder; change: (x: Partial<Reminder>) => void; isNew: boolean; save: () => void }) {
  const { c } = useTheme();
  const names = useNames();
  const h24 = use24();
  const { now, day: today, hijri } = useToday();
  const adjust = useApp(hijriAdjust);
  const [tried, setTried] = useState<boolean | null>(null);
  const [special, setSpecial] = useState(false);
  const original = originals.get(r.id);
  const own = r.group === 'own';
  const auto = r.sunnah ? sunnahText(r.sunnah, names) : r.fill && now ? fillFor(adjust)(r.fill, now.day) : r.prayer && now ? prayerText(r, names, now.today[r.prayer], now.place, h24, now.day) : { title: r.title, body: r.body };
  const shown = { title: r.title || auto.title, body: r.body || auto.body };

  const w = r.when;
  const anchors: { id: Anchor; label: string }[] = [
    ...TIMES.map((k) => ({ id: k as Anchor, label: names[k] })),
    ...(r.prayer && r.prayer !== 'sunrise' ? [{ id: 'jamaah' as Anchor, label: t("My mosque's jama'ah") }] : []),
    { id: 'lastThird', label: t('Last third of the night') },
  ];
  const side = w.type === 'prayer' ? Math.sign(w.offset) : 0;
  const away = w.type === 'prayer' ? Math.abs(w.offset) : 0;
  const rep = r.repeat;
  /** What a kind of day begins with when it is picked. */
  const begin = (type: Repeat['type']): Repeat =>
    type === 'days' ? { type, days: [] } : type === 'once' ? { type, date: dayKey(today) } : type === 'hijri' ? { type, m: hijri.m, d: hijri.d } : type === 'monthly' ? { type, d: today.d } : { type };

  return (
    <Page
      title={isNew ? t('New reminder') : t(nameOf(r, names))}
      right={!isNew ? <View style={{ paddingEnd: 12 }}><Toggle label={t('This reminder')} on={r.on} onChange={(on) => change({ on })} /></View> : undefined}
      footer={isNew ? <Btn title={t('Save reminder')} disabled={!r.title.trim()} onPress={save} /> : undefined}
    >
      <Wall height={120} style={styles.preview}>
        <Txt kind="strong" color={c.onWall}>{shown.title || t('Your reminder')}</Txt>
        {shown.body ? <Txt kind="small" color={c.onWallSoft} numberOfLines={5}>{shown.body}</Txt> : null}
        <Txt kind="tiny" color={c.gold}>{`${whenText(w, names, h24, r.prayer ? names[r.prayer] : undefined)} · ${repeatText(r.repeat, r.dayBefore)}`}</Txt>
      </Wall>

      {!r.fill && (
        <Section title={t('Words')}>
          <View style={{ gap: 16 }}>
            <Field label={t('Title')} value={r.title} onChangeText={(title) => change({ title })} placeholder={own ? t('For example: Take your medicine') : auto.title} maxLength={80} />
            <Field label={t('Message, if you like')} value={r.body} onChangeText={(body) => change({ body })} placeholder={own ? '' : auto.body} multiline maxLength={240} />
          </View>
        </Section>
      )}

      <Section box title={t('When')}>
        <View style={inset}><Choice label={t('When')} options={[{ id: 'clock', label: t('At a set time') }, { id: 'prayer', label: t('Around a prayer') }]} value={w.type} onChange={(type) => type !== w.type && change({ when: type === 'clock' ? { type, minutes: 9 * 60 } : { type, anchor: r.prayer ?? 'asr', offset: 15 } })} /></View>
        {w.type === 'clock' ? (
          <Row first title={t('Time')} right={<TimeButton title={t('Time')} minutes={w.minutes} onChange={(minutes) => change({ when: { type: 'clock', minutes } })} />} />
        ) : (
          <>
            <View style={[styles.chips, { paddingHorizontal: 16 }]}>
              {anchors.map((a) => <Chip key={a.id} label={a.label} on={w.anchor === a.id} onPress={() => change({ when: { ...w, anchor: a.id } })} />)}
            </View>
            <View style={inset}><Choice label={t('Before or after')} options={[{ id: -1, label: t('Before') }, { id: 0, label: t('At the time') }, { id: 1, label: t('After') }]} value={side} onChange={(x) => change({ when: { ...w, offset: x === 0 ? 0 : x * (away || 15) } })} /></View>
            {side !== 0 && (
              <Row first title={t('How long')} right={<Stepper label={t('Minutes')} value={away} min={1} max={360} step={away >= 60 ? 15 : away > 5 || away === 5 ? 5 : 1} show={(n) => t('{n} min', { n })} onChange={(n) => change({ when: { ...w, offset: side * n } })} />} />
            )}
          </>
        )}
      </Section>

      <Section box title={t('Which days')} action={<Aside title={t('Special days')} onPress={() => setSpecial(true)} />}>
        {rep.type === 'days' ? (
          <View style={[inset, { gap: 10 }]}>
            <DayPicker days={rep.days} onChange={(days) => change({ repeat: { type: 'days', days } })} />
            <Txt kind="small">{repeatText(rep, r.dayBefore)}</Txt>
          </View>
        ) : (
          <Row first title={repeatText(rep, r.dayBefore)} onPress={() => setSpecial(true)} />
        )}
        {rep.type === 'once' && <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}><DatePick value={parseKey(rep.date)} onChange={(d) => change({ repeat: { type: 'once', date: dayKey(d) } })} /></View>}
        {rep.type === 'monthly' && <Row title={t('Day of the month')} right={<Stepper label={t('Day of the month')} value={rep.d} min={1} max={31} onChange={(d) => change({ repeat: { type: 'monthly', d } })} />} />}
        {rep.type === 'hijri' && (
          <>
            <View style={[styles.chips, { paddingHorizontal: 16, paddingBottom: 6 }]}>
              {HIJRI_MONTHS.map((name, i) => <Chip key={name} label={t(name)} on={rep.m === i + 1} onPress={() => change({ repeat: { ...rep, m: i + 1 } })} />)}
            </View>
            <Row first title={t('Day of the month')} right={<Stepper label={t('Day of the month')} value={rep.d} min={1} max={30} onChange={(d) => change({ repeat: { ...rep, d } })} />} />
          </>
        )}
        <Row title={t('Remind me the day before')} right={<Toggle label={t('Remind me the day before')} on={!!r.dayBefore} onChange={(dayBefore) => change({ dayBefore })} />} />
      </Section>

      <Section title={t('How it rings')}>
        <Box>
          <SoundPick value={r.sound} onChange={(sound) => change({ sound })} />
          {r.sound !== 'own' && <Row title={t('Vibrate')} right={<Toggle label={t('Vibrate')} on={r.vibrate} onChange={(vibrate) => change({ vibrate })} />} />}
          {r.prayer && r.prayer !== 'sunrise' && (
            <Row title={t('Stay quiet if I have prayed')} hint={t('Marking the prayer in the app stops this reminder')} right={<Toggle label={t('Stay quiet if I have prayed')} on={!!r.skipIfPrayed} onChange={(skipIfPrayed) => change({ skipIfPrayed })} />} />
          )}
        </Box>
        <Btn kind="soft" icon="bell-ringing" title={t('Try it now')} onPress={() => void tryReminder({ ...shown, sound: r.sound, vibrate: r.vibrate, opens: '/' }).then(setTried)} style={{ marginTop: 14 }} />
        {tried === false && <Note icon="device-mobile">{t('This works in the phone app, once notifications are allowed.')}</Note>}
      </Section>

      {!isNew && (own || original) && (
        <Section box>
          {own ? (
            <Row first icon="trash" danger title={t('Delete this reminder')} onPress={() => { goBack(); set((s) => ({ reminders: s.reminders.filter((x) => x.id !== r.id) })); }} />
          ) : (
            original && <Row first icon="arrow-counter-clockwise" title={t('Put back as it was')} hint={t('Time, days, words and sound')} onPress={() => change({ ...original, on: r.on })} />
          )}
        </Section>
      )}

      <Sheet open={special} onClose={() => setSpecial(false)} title={t('Which days')}>
        <Pick
          options={[
            { id: 'days', label: t('Days of the week') },
            { id: 'once', label: t('One day only'), hint: t('Pick it in a calendar') },
            { id: 'monthly', label: t('Once a month') },
            { id: 'hijri', label: t('Once a year, on an Islamic date'), hint: t('For example your zakat day') },
            { id: 'ramadan', label: t('In Ramadan') },
            { id: 'lastTen', label: t('Last ten nights of Ramadan') },
            { id: 'whiteDays', label: t('White days'), hint: t('The 13th, 14th and 15th of each Islamic month') },
            { id: 'ashura', label: t('Ashura'), hint: t('The 9th and 10th of Muharram') },
            { id: 'arafah', label: t('Day of Arafah'), hint: t('The 9th of Dhul-Hijjah') },
          ]}
          value={rep.type}
          onChange={(type) => {
            if (type !== rep.type) change({ repeat: begin(type) });
            setSpecial(false);
          }}
        />
      </Sheet>
    </Page>
  );
}

const styles = StyleSheet.create({
  preview: { gap: 5, marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
