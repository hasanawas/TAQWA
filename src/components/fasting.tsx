import { router } from 'expo-router';
import { t } from '../i18n';
import { nameOf, repeatText, whenText, type Reminder } from '../lib/reminders.ts';
import { askToNotify } from '../native/sync';
import { use24, useNames } from '../state/clock';
import { editReminder, useApp } from '../state/store';
import { Row, Section, Toggle } from './ui';

const ofRamadan = (r: Reminder) => r.repeat.type === 'ramadan' || r.repeat.type === 'lastTen';

/** The reminders about fasting, each with its switch. Near Ramadan, those of Ramadan come first. */
export function Reminding({ ramadan, first }: { /** Only those of Ramadan. */ ramadan?: boolean; /** Those of Ramadan first. */ first?: boolean }) {
  const names = useNames();
  const h24 = use24();
  const all = useApp((s) => s.reminders).filter((r) => r.group === 'fasting' && (!ramadan || ofRamadan(r)));
  const list = first ? [...all.filter(ofRamadan), ...all.filter((r) => !ofRamadan(r))] : all;
  return (
    <Section title={t('Remind me')}>
      {list.map((r, i) => (
        <Row key={r.id} first={i === 0} title={t(nameOf(r, names))} hint={`${repeatText(r.repeat, r.dayBefore)}, ${whenText(r.when, names, h24).toLowerCase().replace(/\b(fajr|maghrib|isha)\b/g, (x) => names[x as 'fajr'])}`} onPress={() => router.push(`/reminder/${r.id}`)} right={<Toggle label={t(nameOf(r, names))} on={r.on} onChange={(on) => { editReminder(r.id, { on }); if (on) void askToNotify(); }} />} />
      ))}
    </Section>
  );
}
