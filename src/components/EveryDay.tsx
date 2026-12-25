import { t } from '../i18n';
import { nameOf } from '../lib/reminders.ts';
import { askToNotify } from '../native/sync';
import { useNames } from '../state/clock';
import { editReminder, useApp } from '../state/store';
import { TimeButton } from './time';
import { Row, Section, Toggle } from './ui';

/** The switch for getting today's hadith or name as a notification. */
export function EveryDay({ id }: { id: 'hadith' | 'name' }) {
  const names = useNames();
  const r = useApp((s) => s.reminders.find((x) => x.id === id));
  if (!r) return null;
  return (
    <Section>
      <Row first icon="bell" title={t('Send it to me every day')} hint={r.on ? undefined : t('One notification a day, at the time you choose')} right={<Toggle label={t('Send it to me every day')} on={r.on} onChange={(on) => { editReminder(id, { on }); if (on) void askToNotify(); }} />} />
      {r.on && r.when.type === 'clock' && <Row first title={t('At')} right={<TimeButton title={t(nameOf(r, names))} minutes={r.when.minutes} onChange={(minutes) => editReminder(id, { when: { type: 'clock', minutes } })} />} />}
    </Section>
  );
}
