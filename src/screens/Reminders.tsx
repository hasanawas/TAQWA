import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AppState, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lattice } from '../components/Lattice';
import { DayLine } from '../components/DayLine';
import { Icon, type IconName } from '../components/Icon';
import { StatusInk } from '../components/StatusInk';
import { TimeButton } from '../components/time';
import { AddRow, Btn, Divider, IconBtn, Note, Pick, Press, Row, Section, Sheet, Toggle, Txt, goBack } from '../components/ui';
import { count, t } from '../i18n';
import { nameOf, repeatText, whenText, type Group, type Reminder, type Sound } from '../lib/reminders.ts';
import { PRAYERS } from '../lib/prayer.ts';
import { TWELVE, TWELVE_SOURCE } from '../lib/sunnah.ts';
import { addDays, clockAt, clockText, dayKey, daysBetween, MONTHS, parseKey, weekday, WEEKDAYS, type Day } from '../lib/time.ts';
import { column } from '../native/size';
import { askToBeExact, askToNotify, mayBeExact, mayNotify, OWN_SOUND, pickOwnSound, RINGS } from '../native/sync';
import { use24, useNames, useNow, type Now } from '../state/clock';
import { comingUp, ringsOn } from '../state/plan';
import { editReminder, patch, set, useApp } from '../state/store';
import { F, useTheme } from '../theme';

const GROUPS: { id: Exclude<Group, 'prayer'>; title: string; icon: IconName; about: string }[] = [
  { id: 'sunnah', title: 'Sunnah prayers', icon: 'window', about: 'Before and after the five, Witr, duha and the night prayer' },
  { id: 'daily', title: 'Every day', icon: 'sun-horizon', about: 'Hadith, adhkar, Quran, before sleep' },
  { id: 'friday', title: 'Fridays', icon: 'mosque', about: "Al-Kahf, getting ready for Jumu'ah, salawat" },
  { id: 'fasting', title: 'Fasting', icon: 'moon', about: 'Mondays and Thursdays, white days, Ramadan' },
  { id: 'good', title: 'Good habits', icon: 'hand-heart', about: 'Charity, parents, neighbours, looking back' },
  { id: 'own', title: 'Your own', icon: 'note-pencil', about: 'Anything you want to be reminded of' },
];

export const dayText = (d: Day) => `${t(WEEKDAYS[weekday(d)])}, ${d.d} ${t(MONTHS[d.m - 1])}`;

export function Reminders({ root }: { root?: boolean }) {
  const now = useNow();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const on = useApp((s) => s.remindersOn);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 36 }}>
      <StatusInk onWall />
      <View style={[styles.above, { backgroundColor: c.wall }]} />
      <View style={{ backgroundColor: c.wall, paddingTop: insets.top + (root ? 14 : 6), paddingBottom: 20 }}>
        <Lattice height={250} />
        <View style={[styles.head, column, root && { paddingStart: 20 }]}>
          {!root && <IconBtn icon="arrow-left" label={t('Back')} onPress={goBack} color={c.onWall} />}
          <Txt kind={root ? 'title' : 'heading'} accessibilityRole="header" color={c.onWall} style={{ flex: 1 }}>{t('Reminders')}</Txt>
          <Toggle label={t('All reminders')} on={on} onChange={(remindersOn) => set({ remindersOn })} />
        </View>
        {now ? <HowBusy now={now} /> : <Txt color={c.onWallSoft} style={[column, { paddingHorizontal: 20 }]}>{t('Choose your place first, so the times can be worked out.')}</Txt>}
      </View>
      <View style={[column, { paddingHorizontal: 20 }]}>
        <Allowed />
        <Five now={now} />
        <Section box title={t('More, only if you want them')}>
          {GROUPS.map((g, i) => <GroupRow key={g.id} group={g} first={i === 0} />)}
        </Section>
        <Quiet now={now} />
        {Platform.OS !== 'ios' && (
          <Section box title={t('Rather without a sound?')}>
            <Row first icon="squares-four" title={t('Home screen widget')} hint={t('The next prayer at a glance. It never rings')} onPress={() => router.push('/settings/widget')} />
          </Section>
        )}
        {RINGS && <OnTime />}
      </View>
    </ScrollView>
  );
}

/** Says plainly how often the phone will ring, so nobody is surprised by it. */
function HowBusy({ now }: { now: Now }) {
  const { c } = useTheme();
  const h24 = use24();
  const s = useApp((x) => x);
  const rings = useMemo(() => ringsOn(s, now.day), [s, now.day]);
  const next = useMemo(() => comingUp(s, now.ms, 8, 1)[0], [s, now.ms]);
  const zone = now.place.tz;
  const minutes = (ms: number) => {
    const x = clockAt(ms, zone);
    return x.h * 60 + x.min;
  };
  const paused = s.pausedUntil && s.pausedUntil >= now.key;
  const soon = next && daysBetween(now.day, clockAt(next.at, zone));
  return (
    <View style={[column, { paddingHorizontal: 20, gap: 14 }]}>
      {!s.remindersOn ? (
        <Txt color={c.onWallSoft}>{t('Taqwa is silent. Nothing will ring until you turn reminders on again. Your choices below are kept.')}</Txt>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Txt kind="number" size={52} color={c.onWall}>{rings.length}</Txt>
            <View style={{ flex: 1 }}>
              <Txt kind="strong" color={c.onWall}>{paused ? t('Paused until {day}', { day: dayText(parseKey(s.pausedUntil!)) }) : rings.length === 1 ? t('notification today') : t('notifications today')}</Txt>
              <Txt kind="small" color={c.onWallSoft}>
                {next ? t('Next: {what}, {when}', { what: next.title.replace(/[,،] [^,،]*\d(\s?([AP]M|[صم]))?$/, ''), when: `${soon === 1 ? `${t('tomorrow')} ` : soon ? `${t(WEEKDAYS[weekday(clockAt(next.at, zone))])} ` : ''}${clockText(next.at, zone, h24).join(' ').trim()}` }) : t('Nothing is coming')}
              </Txt>
            </View>
          </View>
          <DayLine marks={rings.map((r) => ({ minutes: minutes(r.at), main: (PRAYERS as readonly string[]).includes(r.id) }))} now={minutes(now.ms)} quiet={s.quiet.on ? s.quiet : undefined} />
          <Press onPress={() => router.push('/coming')} style={styles.see}>
            <Txt kind="small" color={c.onWall} style={{ fontFamily: F.strong }}>{t('See everything that is coming')}</Txt>
            <Icon name="arrow-right" size={18} color={c.onWall} />
          </Press>
        </>
      )}
    </View>
  );
}

/** What the phone allows. It is asked again each time the person comes back from the phone's settings. */
function useAllowed(ask: () => Promise<boolean>) {
  const [may, setMay] = useState(true);
  useEffect(() => {
    const look = () => void ask().then(setMay, () => {});
    look();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && look());
    return () => sub.remove();
  }, [ask]);
  return [may, setMay] as const;
}

/** Asks for the phone's permission, or says why nothing rings. */
function Allowed() {
  const [may, setMay] = useAllowed(mayNotify);
  const [exact, setExact] = useAllowed(mayBeExact);
  const [refused, setRefused] = useState(false);
  if (!RINGS) return <Note icon="device-mobile">{t('You are looking at the web version. Reminders ring only in the phone app, but you can try every choice here.')}</Note>;
  if (!may)
    return (
      <View style={{ marginTop: 18, gap: 10 }}>
        <Txt>{refused ? t('Your phone is blocking notifications from Taqwa. Allow them in the phone settings, under Apps, Taqwa, Notifications.') : t('Your phone does not let Taqwa send notifications yet.')}</Txt>
        <Btn title={refused ? t('Open phone settings') : t('Allow notifications')} onPress={() => void (refused ? Linking.openSettings() : askToNotify().then((ok) => { setMay(ok); setRefused(!ok); }))} />
      </View>
    );
  if (!exact)
    return (
      <View style={{ marginTop: 18, gap: 10 }}>
        <Txt>{t('To save battery, your phone may ring a reminder up to an hour late. Allow exact times, and it rings on the minute.')}</Txt>
        <Btn title={t('Allow exact times')} onPress={() => void askToBeExact().then(setExact, () => Linking.openSettings())} />
      </View>
    );
  return null;
}

/** Some phones save battery by ringing late, or by stopping apps that are not opened often. */
function OnTime() {
  const [may] = useAllowed(mayBeExact);
  const alarm = useApp((s) => s.exact);
  const [help, setHelp] = useState(false);
  const android = Platform.OS === 'android';
  const tips = android
    ? [
        t('Open the phone settings of Taqwa and allow notifications.'),
        t('Under Battery, choose “Unrestricted” or “No restrictions”. On Xiaomi, Oppo, Vivo, Huawei and Samsung phones, also allow the app to start by itself, and take it off the list of sleeping apps.'),
        t('Turn off Do Not Disturb, or let Taqwa through.'),
        t('Open the app once every few weeks. It then plans the next reminders.'),
      ]
    : [
        t('Open the phone settings of Taqwa and allow notifications with sounds.'),
        t('Check that no Focus is on, or let Taqwa through.'),
        t('If notifications come in a daily summary, take Taqwa out of it.'),
        t('Open the app every few days. An iPhone only keeps the next 60 reminders.'),
      ];
  return (
    <Section box title={t('Ringing on time')}>
      {android && may && <Row first icon="clock" title={t('Ring like an alarm clock')} hint={t('Only if reminders come late. Your phone then shows a small clock at the top of the screen')} right={<Toggle label={t('Ring like an alarm clock')} on={alarm} onChange={(exact) => set({ exact })} />} />}
      <Row first={!android || !may} icon="question" title={t('A reminder did not ring?')} onPress={() => setHelp(true)} />
      <Sheet open={help} onClose={() => setHelp(false)} title={t('A reminder did not ring?')}>
        <View style={{ gap: 12 }}>
          {tips.map((tip, i) => (
            <View key={tip} style={{ flexDirection: 'row', gap: 12 }}>
              <Txt kind="number">{i + 1}</Txt>
              <Txt style={{ flex: 1 }}>{tip}</Txt>
            </View>
          ))}
          <Btn kind="soft" icon="gear-six" title={t('Open phone settings')} onPress={() => void Linking.openSettings()} style={{ marginTop: 6 }} />
        </View>
      </Sheet>
    </Section>
  );
}

/** The five daily prayers, each with what else is on for it. */
function Five({ now }: { now: Now | null }) {
  const names = useNames();
  const h24 = use24();
  const reminders = useApp((s) => s.reminders);
  return (
    <Section box title={t('The five prayers')}>
      {PRAYERS.map((p, i) => {
        const main = reminders.find((r) => r.id === p);
        const extra = reminders.filter((r) => r.prayer === p && r.id !== p && r.on).length;
        const parts = [now ? clockText(now.today[p], now.place.tz, h24).join(' ').trim() : '', extra ? count(extra, '{n} more reminder', '{n} more reminders') : ''].filter(Boolean);
        return (
          <Row
            key={p}
            first={i === 0}
            title={names[p]}
            hint={parts.join(' · ')}
            onPress={() => router.push(`/prayer/${p}`)}
            right={main ? <Toggle label={names[p]} on={main.on} onChange={(on) => editReminder(p, { on })} /> : undefined}
          />
        );
      })}
    </Section>
  );
}

function GroupRow({ group, first }: { group: (typeof GROUPS)[number]; first: boolean }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const all = useApp((s) => s.reminders);
  const note = useApp((s) => s.sunnahNote);
  const list = all.filter((r) => r.group === group.id);
  const on = list.filter((r) => r.on).length;
  return (
    <View>
      <Press feel="row" onPress={() => setOpen(!open)} accessibilityState={{ expanded: open }} aria-expanded={open} style={styles.group}>
        {!first && <Divider start={64} />}
        <View style={[styles.groupIcon, { backgroundColor: on ? c.primary : c.tint }]}><Icon name={group.icon} size={21} color={on ? c.onPrimary : c.onTint} /></View>
        <View style={{ flex: 1, gap: 1 }}>
          <Txt style={{ fontFamily: F.medium }}>{t(group.title)}</Txt>
          <Txt kind="small" color={on ? c.primary : undefined}>{on ? count(on, '{n} on', '{n} on') : t(group.about)}</Txt>
        </View>
        <Icon name={open ? 'caret-up' : 'caret-down'} size={17} color={c.soft} />
      </Press>
      {open && (
        <View style={{ backgroundColor: c.hover }}>
          {group.id === 'sunnah' && (
            <>
              <Txt kind="small" style={{ paddingHorizontal: 16, paddingVertical: 12 }}>{`${t(TWELVE)} (${TWELVE_SOURCE})`}</Txt>
              <Row title={t('Mention them in the prayer reminder')} hint={t('For example: “Sunnah: four before, two after.” No extra notification.')} right={<Toggle label={t('Mention them in the prayer reminder')} on={note} onChange={(sunnahNote) => set({ sunnahNote })} />} />
            </>
          )}
          {list.map((r) => <ReminderRow key={r.id} r={r} />)}
          {group.id === 'own' && (
            <>
              {!list.length && <Txt kind="small" style={{ paddingHorizontal: 16, paddingVertical: 12 }}>{t('Medicine, a class, visiting someone, a dua for a friend. Set the time and the words yourself.')}</Txt>}
              <AddRow title={t('Add a reminder')} onPress={() => router.push('/reminder/new')} />
            </>
          )}
        </View>
      )}
    </View>
  );
}

export function ReminderRow({ r }: { r: Reminder }) {
  const names = useNames();
  const h24 = use24();
  const name = t(nameOf(r, names));
  return (
    <Row
      title={name}
      hint={`${whenText(r.when, names, h24, r.prayer ? names[r.prayer] : undefined)} · ${repeatText(r.repeat, r.dayBefore)}`}
      onPress={() => router.push(`/reminder/${r.id}`)}
      right={<Toggle label={name} on={r.on} onChange={(on) => editReminder(r.id, { on })} />}
    />
  );
}

const PAUSES = [
  { id: '0', label: 'The rest of today' },
  { id: '2', label: 'Three days' },
  { id: '6', label: 'A week' },
  { id: '9', label: 'Ten days' },
  { id: '29', label: 'A month' },
];

/** Everything that makes the app quieter, in one place. */
function Quiet({ now }: { now: Now | null }) {
  const { c } = useTheme();
  const quiet = useApp((s) => s.quiet);
  const pausedUntil = useApp((s) => s.pausedUntil);
  const [pause, setPause] = useState(false);
  const [sound, setSound] = useState(false);
  const paused = !!now && !!pausedUntil && pausedUntil >= now.key;
  return (
    <Section box title={t('Keep it quiet')}>
      <Row first icon="moon" title={t('Quiet hours')} hint={quiet.on ? undefined : t('No sound at night or at work')} right={<Toggle label={t('Quiet hours')} on={quiet.on} onChange={(on) => patch('quiet', { on })} />} />
      {quiet.on && (
        <View style={{ backgroundColor: c.hover }}>
          <View style={styles.span}>
            <Txt kind="small">{t('From')}</Txt>
            <TimeButton title={t('Quiet from')} minutes={quiet.from} onChange={(from) => patch('quiet', { from })} />
            <Txt kind="small">{t('to')}</Txt>
            <TimeButton title={t('Quiet until')} minutes={quiet.to} onChange={(to) => patch('quiet', { to })} />
          </View>
          <Row title={t('Still ring for the prayers')} right={<Toggle label={t('Still ring for the prayers')} on={quiet.keepPrayers} onChange={(keepPrayers) => patch('quiet', { keepPrayers })} />} />
        </View>
      )}
      <Row
        icon={paused ? 'play' : 'pause'}
        title={paused ? t('Turn reminders back on') : t('Pause for some days')}
        hint={paused ? t('Quiet until the end of {day}', { day: dayText(parseKey(pausedUntil!)) }) : t('Everything starts again by itself')}
        onPress={() => (paused ? set({ pausedUntil: null }) : setPause(true))}
      />
      <Row icon="bell-ringing" title={t('Sound of all reminders')} hint={t('Or choose it for each one')} onPress={() => setSound(true)} />
      <Row icon="arrow-counter-clockwise" title={t('Only the five prayers')} hint={t('Switch every other reminder off')} onPress={() => set((s) => ({ reminders: s.reminders.map((r) => ({ ...r, on: (PRAYERS as readonly string[]).includes(r.id) })) }))} />
      <Sheet open={pause} onClose={() => setPause(false)} title={t('Pause for some days')}>
        <Txt kind="small" style={{ marginBottom: 6 }}>{t('Nothing rings, not even for the prayers. No reason needed.')}</Txt>
        {now && PAUSES.map((p, i) => (
          <Row key={p.id} first={i === 0} title={t(p.label)} value={i ? t('until {day}', { day: dayText(addDays(now.day, +p.id)) }) : undefined} onPress={() => { set({ pausedUntil: dayKey(addDays(now.day, +p.id)) }); setPause(false); }} />
        ))}
      </Sheet>
      <SoundSheet open={sound} onClose={() => setSound(false)} onPick={(x) => set((s) => ({ reminders: s.reminders.map((r) => ({ ...r, sound: x })) }))} />
    </Section>
  );
}

const SOUNDS: { id: Sound; label: string; hint: string }[] = [
  { id: 'default', label: "Your phone's sound", hint: 'The same as other notifications' },
  { id: 'soft', label: 'Soft chime', hint: 'Two gentle notes' },
  { id: 'own', label: 'A sound of your own', hint: 'Anything on your phone, for example an adhan' },
  { id: 'none', label: 'No sound', hint: 'It only shows on the screen' },
];

export function SoundPick({ value, onChange }: { value?: Sound; onChange: (s: Sound) => void }) {
  return (
    <>
      <Pick options={SOUNDS.filter((s) => s.id !== 'own' || OWN_SOUND).map((s) => ({ ...s, label: t(s.label), hint: t(s.hint) }))} value={value ?? ('' as Sound)} onChange={onChange} />
      {value === 'own' && OWN_SOUND && (
        <>
          <Btn kind="soft" icon="bell-ringing" title={t('Choose the sound')} onPress={() => void pickOwnSound()} style={{ marginTop: 6 }} />
          <Txt kind="small" style={{ marginTop: 8, marginBottom: 6 }}>{t('Your phone opens its page for this. Tap “Sound” there and pick one. Whether it vibrates is set there too.')}</Txt>
        </>
      )}
    </>
  );
}

function SoundSheet({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (s: Sound) => void }) {
  const list = useApp((s) => s.reminders);
  const same = list.every((r) => r.sound === list[0].sound) ? list[0].sound : undefined;
  return (
    <Sheet open={open} onClose={onClose} title={t('Sound of all reminders')}>
      <SoundPick value={same} onChange={(s) => { onPick(s); if (s !== 'own') onClose(); }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  above: { position: 'absolute', top: -600, left: 0, right: 0, height: 600 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingStart: 8, paddingEnd: 20, marginBottom: 10, minHeight: 48 },
  see: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  group: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingHorizontal: 16, paddingVertical: 11 },
  groupIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  span: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingStart: 64, paddingEnd: 16, paddingVertical: 10 },
});
