import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lattice } from '../../components/Lattice';
import { Door } from '../../components/Arch';
import { Icon } from '../../components/Icon';
import { NoPlace } from '../../components/NoPlace';
import { StatusInk } from '../../components/StatusInk';
import { TimeButton } from '../../components/time';
import { AddRow, Arabic, Aside, Bar, Choice, Divider, Press, Row, Section, Stepper, Toggle, Txt } from '../../components/ui';
import { rtl, source, t } from '../../i18n';
import { longestWord } from '../../lib/fit.ts';
import { jamaahAt, prayerName, TIMES, type Jamaah, type Prayer, type TimeKey } from '../../lib/prayer.ts';
import { endOf, repeatText, whenText, type Reminder } from '../../lib/reminders.ts';
import { sunnahOf, sunnahTitle } from '../../lib/sunnah.ts';
import { clockAt, clockText, inWords, weekday } from '../../lib/time.ts';
import { column } from '../../native/size';
import { FRIDAY, NAME_PRESETS, use24, useNames, useNow, type Now } from '../../state/clock';
import { markPrayer } from '../../state/log';
import { editReminder, patch, set, toggleSunnah, useApp, type Mark } from '../../state/store';
import { F, useTheme } from '../../theme';

const MARKS: { id: Mark; label: string }[] = [
  { id: 'done', label: 'Prayed' },
  { id: 'jamaah', label: "With jama'ah" },
  { id: 'late', label: 'Prayed late' },
  { id: 'missed', label: 'Missed' },
];

export default function PrayerPage() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const now = useNow();
  const k = (TIMES as readonly string[]).includes(key) ? (key as TimeKey) : 'fajr';
  const names = useNames();
  return now ? <One k={k} now={now} /> : <NoPlace title={names[k]} />;
}

function One({ k, now }: { k: TimeKey; now: Now }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const names = useNames();
  const h24 = use24();
  const isPrayer = k !== 'sunrise';
  const p = k as Prayer;
  const friday = weekday(now.day) === FRIDAY;
  const name = prayerName(names, k, now.day);
  const mark = useApp((s) => (isPrayer ? s.log[now.key]?.[p] : undefined));
  const at = now.today[k];
  const end = isPrayer ? endOf(p, now.today) : now.today.duhaEnd;
  const here = now.current.now === k && now.ms >= at;
  const text = (ms: number) => clockText(ms, now.place.tz, h24).join(' ').trim();
  const left = here ? t('{time} left', { time: inWords(end - now.ms) }) : now.ms < at ? t('in {time}', { time: inWords(at - now.ms) }) : '';
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 36 }}>
      <StatusInk onWall />
      <View style={[styles.above, { backgroundColor: c.wall }]} />
      <View style={{ backgroundColor: c.wall, paddingBottom: 24 }}>
        <Lattice height={220} />
        <Bar color={c.onWall} />
        <View style={[styles.top, column]}>
          {isPrayer ? <Door size={92} mark={mark} open={here} onWall /> : <Icon name="sun-horizon" size={64} color={c.gold} />}
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Txt kind="title" accessibilityRole="header" color={c.onWall}>{name}</Txt>
              {!rtl() && <Arabic font="arabicBold" size={22} line={1.5} color={c.onWallSoft}>{prayerName(NAME_PRESETS.arabic.names, k, now.day)}</Arabic>}
            </View>
            <Txt kind="number" size={34} color={c.onWall}>{text(at)}</Txt>
            <Txt kind="small" color={c.onWallSoft}>{isPrayer ? `${t('Until {time}', { time: text(end) })}${left ? ` · ${left}` : ''}` : t('The time for {fajr} has ended', { fajr: names.fajr })}</Txt>
          </View>
        </View>
      </View>
      <View style={[column, { paddingHorizontal: 20 }]}>
        {isPrayer && now.ms >= at && <MarkIt p={p} date={now.key} mark={mark} />}
        {isPrayer && <SunnahPart p={p} now={now} friday={friday} />}
        <Rings k={k} />
        {isPrayer && <Mosque p={p} now={now} name={name} />}
        <Section box title={t('Adjust this time')} hint={t('If your mosque uses a slightly different time, move it here.')}>
          <Row first title={name} hint={text(at)} right={<Adjust k={k} />} />
        </Section>
        <Section box>
          <Row first icon="calendar-dots" title={t('Times for the whole month')} onPress={() => router.push('/times')} />
          <Row icon="sliders-horizontal" title={t('How times are calculated')} onPress={() => router.push('/settings/times')} />
          {isPrayer && <Row icon="hands" title={t('Duas after the prayer')} onPress={() => router.push('/adhkar/prayer')} />}
        </Section>
      </View>
    </ScrollView>
  );
}

function Adjust({ k }: { k: TimeKey }) {
  const adjust = useApp((s) => s.calc.adjust);
  return <Stepper label={t('Minutes')} value={adjust[k]} min={-60} max={60} show={(n) => t('{n} min', { n: n > 0 ? `+${n}` : n })} onChange={(n) => patch('calc', { adjust: { ...adjust, [k]: n } })} />;
}

function MarkIt({ p, date, mark }: { p: Prayer; date: string; mark?: Mark }) {
  const { c, fs } = useTheme();
  // Two beside each other, as long as no word has to be broken.
  const least = Math.max(...MARKS.map((m) => longestWord(t(m.label)))) * fs(15) + 70;
  return (
    <Section title={t('How did it go?')}>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {MARKS.map((m) => {
          const on = mark === m.id;
          return (
            <Press key={m.id} feel="push" accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => markPrayer(date, p, on ? undefined : m.id)} style={[styles.mark, { minWidth: least, borderColor: on ? c.primary : c.line, backgroundColor: on ? c.tint : c.raised, boxShadow: c.shade }]}>
              <Door size={34} mark={m.id} />
              <Txt style={{ fontFamily: on ? F.strong : F.medium, flexShrink: 1 }} size={15}>{t(m.label)}</Txt>
            </Press>
          );
        })}
      </View>
      {mark === 'missed' && <Txt kind="small" style={{ marginTop: 10 }}>{t('Added to your make-up list. Pray it as soon as you can.')}</Txt>}
    </Section>
  );
}

function SunnahPart({ p, now, friday }: { p: Prayer; now: Now; friday: boolean }) {
  const { c } = useTheme();
  const names = useNames();
  const done = useApp((s) => s.sunnah[now.key]);
  const list = sunnahOf(p, friday);
  if (!list.length) return null;
  return (
    <Section box title={t('Sunnah with this prayer')} action={<Aside title={t('All of them')} onPress={() => router.push('/guide/voluntary')} />}>
      {list.map((s, i) => {
        const on = !!done?.includes(s.id);
        const name = sunnahTitle(s, names);
        return (
          <Press key={s.id} feel="row" accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => toggleSunnah(now.key, s.id)} style={styles.sunnah}>
            {i > 0 && <Divider start={56} />}
            <View style={[styles.tick, { borderColor: on ? c.primary : c.faint, backgroundColor: on ? c.primary : 'transparent' }]}>{on && <Icon name="check" size={15} color={c.onPrimary} />}</View>
            <View style={{ flex: 1 }}>
              <Txt style={{ fontFamily: F.medium }}>{name}</Txt>
              <Txt kind="small">{`${t(s.rakahs)}. ${t(s.about)} (${source(s.source)})`}</Txt>
            </View>
          </Press>
        );
      })}
    </Section>
  );
}

function Rings({ k }: { k: TimeKey }) {
  const names = useNames();
  const h24 = use24();
  const list = useApp((s) => s.reminders);
  const mine = list.filter((r) => r.prayer === k);
  const jamaah = useApp((s) => (k === 'sunrise' ? undefined : s.jamaah[k as Prayer]));
  const label = (r: Reminder) => (r.id === k ? t('When it begins') : r.skipIfPrayed ? t('If I have not marked it yet') : r.id.endsWith('-jamaah') ? t("Before the jama'ah") : r.title || t('Another reminder'));
  const more = () => {
    const id = `own-${Date.now().toString(36)}`;
    set((s) => ({ reminders: [...s.reminders, { id, group: 'prayer', prayer: k, title: '', body: '', on: true, when: { type: 'prayer', anchor: k, offset: -30 }, repeat: { type: 'days', days: [] }, sound: 'default', vibrate: true, opens: '/' }] }));
    router.push(`/reminder/${id}`);
  };
  return (
    <Section box title={t('Remind me')}>
      {mine.filter((r) => !r.id.endsWith('-jamaah') || jamaah?.on).map((r, i) => (
        <Row
          key={r.id}
          first={i === 0}
          title={r.id.endsWith('-before') ? t('Before it begins') : label(r)}
          hint={`${whenText(r.when, names, h24, names[k])}${r.repeat.type === 'days' && !r.repeat.days.length ? '' : ` · ${repeatText(r.repeat)}`}`}
          onPress={() => router.push(`/reminder/${r.id}`)}
          right={<Toggle label={label(r)} on={r.on} onChange={(on) => editReminder(r.id, { on })} />}
        />
      ))}
      <AddRow title={t('Add another')} onPress={more} />
    </Section>
  );
}

function Mosque({ p, now, name }: { p: Prayer; now: Now; name: string }) {
  const h24 = use24();
  const j: Jamaah = useApp((s) => s.jamaah[p]) ?? { on: false, mode: 'after', after: 15, clock: 0 };
  const at = now.today[p];
  const adhan = clockAt(at, now.place.tz);
  const change = (x: Partial<Jamaah>) => patch('jamaah', { [p]: { ...j, ...x } });
  return (
    <Section box title={t("Jama'ah at my mosque")}>
      <Row first title={t("Show the jama'ah time")} hint={j.on ? t('{name} is prayed at {time}', { name, time: clockText(jamaahAt(j, at, now.day, now.place.tz), now.place.tz, h24).join(' ').trim() }) : t('It appears under the prayer on the first page')} right={<Toggle label={t("Show the jama'ah time")} on={j.on} onChange={(on) => change({ on, clock: j.clock || Math.ceil((adhan.h * 60 + adhan.min + 15) / 5) * 5 })} />} />
      {j.on && (
        <>
          <View style={{ paddingHorizontal: 16, paddingBottom: 6 }}>
            <Choice label={t("Jama'ah time")} options={[{ id: 'after', label: t('Minutes after') }, { id: 'clock', label: t('Fixed time') }]} value={j.mode} onChange={(mode) => change({ mode })} />
          </View>
          {j.mode === 'after' ? (
            <Row first title={t('After {name} begins', { name })} right={<Stepper label={t('Minutes')} value={j.after} min={0} max={120} step={5} show={(n) => t('{n} min', { n })} onChange={(after) => change({ after })} />} />
          ) : (
            <Row first title={t('Every day at')} right={<TimeButton title={t("Jama'ah time")} minutes={j.clock} onChange={(clock) => change({ clock })} />} />
          )}
        </>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  above: { position: 'absolute', top: -600, left: 0, right: 0, height: 600 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingHorizontal: 24, paddingTop: 6 },
  mark: { flexGrow: 1, width: '46%', flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, minHeight: 60 },
  sunnah: { flexDirection: 'row', gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  tick: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
});
