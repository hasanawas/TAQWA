import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { SUNNAH, sunnahTitle } from '../lib/sunnah.ts';
import { askToNotify } from '../native/sync';
import { useNames } from '../state/clock';
import { editReminder, useApp } from '../state/store';
import { F, useTheme } from '../theme';
import { Source } from './guide';
import { Press, Section, Toggle, Txt } from './ui';

/** The voluntary prayers of the day, each with a reminder that can be switched on right here. */
export function Voluntary() {
  const { c } = useTheme();
  const names = useNames();
  const reminders = useApp((s) => s.reminders);
  return (
    <Section title={t('Through the day')} action={<Txt kind="small">{t('Remind me')}</Txt>}>
      {SUNNAH.map((s, i) => {
        const r = reminders.find((x) => x.sunnah === s.id);
        const name = sunnahTitle(s, names);
        return (
          <View key={s.id} style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}>
            <Press disabled={!r} onPress={() => router.push(`/reminder/${r!.id}`)} accessibilityHint={t('Opens the reminder')} style={{ flex: 1, gap: 2 }}>
              <Txt style={{ fontFamily: F.strong }}>{name}</Txt>
              <Txt kind="small" color={c.text}>{t(s.rakahs)}</Txt>
              <Txt kind="small">{t(s.about)}</Txt>
              <Source>{s.source}</Source>
            </Press>
            {r && <Toggle label={t('Remind me: {what}', { what: name })} on={r.on} onChange={(on) => { editReminder(r.id, { on }); if (on) void askToNotify(); }} />}
          </View>
        );
      })}
    </Section>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 } });
