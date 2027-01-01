import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { NoPlace } from '../components/NoPlace';
import { Divider, Empty, inset, Page, Press, Section, Txt } from '../components/ui';
import { t } from '../i18n';
import { clockAt, clockText, dayKey, daysBetween, timeText } from '../lib/time.ts';
import { dayText } from '../screens/Reminders';
import { use24, useNow } from '../state/clock';
import { comingUp } from '../state/plan';
import { useApp } from '../state/store';
import { useTheme } from '../theme';

/** Every notification of the next days, in the words the phone will show. */
export default function Coming() {
  const now = useNow();
  const { fs } = useTheme();
  const h24 = use24();
  const s = useApp((x) => x);
  const days = useMemo(() => {
    if (!now) return [];
    const out: { key: string; title: string; items: ReturnType<typeof comingUp> }[] = [];
    for (const p of comingUp(s, now.ms, 7)) {
      const day = clockAt(p.at, now.place.tz);
      const key = dayKey(day);
      const left = daysBetween(now.day, day);
      if (left > 6) break;
      if (out.at(-1)?.key !== key) out.push({ key, title: left === 0 ? t('Today') : left === 1 ? t('Tomorrow') : dayText(day), items: [] });
      out.at(-1)!.items.push(p);
    }
    return out;
  }, [s, now]);
  if (!now) return <NoPlace title={t('What is coming')} />;
  return (
    <Page title={t('What is coming')}>
      {!days.length && <Empty icon="bell-slash">{t('Nothing will ring in the next seven days.')}</Empty>}
      {days.map((d, n) => (
        <Section key={d.key} box title={d.title} style={n ? undefined : { marginTop: 10 }}>
          {d.items.map((p, i) => (
            <Press key={`${p.at}${p.id}`} feel="row" onPress={() => router.push(p.id.includes('-') || p.opens !== '/' || !(p.id in now.today) ? `/reminder/${p.id}` : `/prayer/${p.id}`)} style={[inset, { flexDirection: 'row', gap: 14 }]}>
              {i > 0 && <Divider start={30 + fs(h24 ? 44 : 68)} />}
              <Txt kind="number" size={15} style={{ width: fs(h24 ? 44 : 68) }}>{timeText(p.at, now.place.tz, h24)}</Txt>
              <View style={{ flex: 1 }}>
                <Txt kind="strong">{p.title.replace(`, ${clockText(p.at, now.place.tz, h24).join(' ').trim()}`, '')}</Txt>
                {/* The first line is filled, so that the second sentence mostly begins at the same place in each row. */}
                <Txt kind="small" textBreakStrategy="simple">{p.body}</Txt>
              </View>
            </Press>
          ))}
        </Section>
      ))}
    </Page>
  );
}
