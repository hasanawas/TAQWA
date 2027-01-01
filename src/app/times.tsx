import { Fragment, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { APP_NAME } from '../brand';
import { NoPlace } from '../components/NoPlace';
import { Box, Btn, IconBtn, Page, Txt } from '../components/ui';
import { t } from '../i18n';
import { textWidth } from '../lib/fit.ts';
import { HIJRI_MONTHS, toHijri } from '../lib/hijri.ts';
import { TIMES } from '../lib/prayer.ts';
import { clockText, dayKey, daysInMonth, MONTHS, weekday, TINY_DAYS, WEEKDAYS, type Day } from '../lib/time.ts';
import { shareText } from '../native/share';
import { useSize } from '../native/size';
import { FRIDAY, use24, useNames, useNow, type Now } from '../state/clock';
import { hijriAdjust, useApp } from '../state/store';
import { placeName } from '../lib/cities.ts';
import { F, useTheme } from '../theme';

export default function TimesPage() {
  const now = useNow();
  return now ? <Month now={now} /> : <NoPlace title={t('Prayer times')} />;
}

function Month({ now }: { now: Now }) {
  const { c, fs } = useTheme();
  const { width } = useSize();
  const names = useNames();
  const h24 = use24();
  const adjust = useApp(hijriAdjust);
  const [at, setAt] = useState({ y: now.day.y, m: now.day.m });
  const [done, setDone] = useState(false);
  const go = (by: number) => setAt(({ y, m }) => {
    const n = y * 12 + (m - 1) + by;
    return { y: Math.floor(n / 12), m: (n % 12) + 1 };
  });
  const days = useMemo(
    () => Array.from({ length: daysInMonth(at.y, at.m) }, (_, i): Day => ({ ...at, d: i + 1 })).map((day) => ({ day, h: toHijri(day, adjust), times: now.on(day) })),
    [at, adjust, now],
  );
  const first = days[0].h;
  const last = days[days.length - 1].h;
  const clock = (ms: number) => clockText(ms, now.place.tz, h24)[0];
  const share = async () => {
    const lines = days.map(({ day, times }) => `${String(day.d).padStart(2)}  ${TIMES.map((k) => clock(times[k]).padStart(5)).join('  ')}`);
    const how = await shareText([`${t('Prayer times')}, ${placeName(now.place)}, ${t(MONTHS[at.m - 1])} ${at.y}`, TIMES.map((k) => names[k]).join(', '), '', ...lines, '', APP_NAME].join('\n'));
    if (how === 'copied') {
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    }
  };
  // Six times next to the date, or below it when the text is large or the phone narrow.
  const cell = (width - 62 - DATE) / TIMES.length;
  const wide = cell >= fs(14) * textWidth('00:00') + 7;
  return (
    <Page title={t('Prayer times')} right={<IconBtn icon={done ? 'check' : 'share-network'} label={done ? t('Copied') : t('Share this month')} onPress={() => void share()} />}>
      <View style={styles.month}>
        <IconBtn icon="caret-left" size={20} label={t('Month before')} onPress={() => go(-1)} style={{ marginStart: -12 }} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt kind="heading">{`${t(MONTHS[at.m - 1])} ${at.y}`}</Txt>
          <Txt kind="small" center>{`${t(HIJRI_MONTHS[first.m - 1])}${first.m === last.m ? '' : ` – ${t(HIJRI_MONTHS[last.m - 1])}`} ${last.y} · ${placeName(now.place)}`}</Txt>
        </View>
        <IconBtn icon="caret-right" size={20} label={t('Next month')} onPress={() => go(1)} style={{ marginEnd: -12 }} />
      </View>
      <Box>
        {wide && (
          <View style={[styles.line, { borderTopWidth: 0, backgroundColor: c.hover }]}>
            <View style={styles.date} />
            {TIMES.map((k) => <View key={k} style={styles.cell}><Txt kind="tiny" center fit={cell - 2}>{names[k]}</Txt></View>)}
          </View>
        )}
        {days.map(({ day, h, times }) => {
          const key = dayKey(day);
          const isToday = key === now.key;
          const friday = weekday(day) === FRIDAY;
          const said = `${t(WEEKDAYS[weekday(day)])} ${day.d}. ${TIMES.map((k) => `${names[k]} ${clock(times[k])}`).join(', ')}`;
          if (!wide) {
            return (
              <View key={key} accessible accessibilityLabel={said} style={[styles.block, { borderTopColor: c.line }, day.d === 1 && { borderTopWidth: 0 }, isToday && { backgroundColor: c.tint }]}>
                <Txt kind="strong" color={isToday ? c.onTint : friday ? c.primary : c.text}>{`${t(WEEKDAYS[weekday(day)])}, ${day.d}`}<Txt kind="small" color={isToday ? c.onTint : c.soft}>{`  ·  ${h.d}\u00a0${t(HIJRI_MONTHS[h.m - 1])}`}</Txt></Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 6 }}>
                  {TIMES.map((k) => (
                    <View key={k} style={{ width: '33.33%' }}>
                      <Txt kind="tiny" color={isToday ? c.onTint : c.soft}>{names[k]}</Txt>
                      <Txt kind="number" color={isToday ? c.onTint : k === 'sunrise' ? c.soft : c.text}>{clock(times[k])}</Txt>
                    </View>
                  ))}
                </View>
              </View>
            );
          }
          const line = (
            <View
              key={key}
              accessible
              accessibilityLabel={said}
              style={[styles.line, { borderTopColor: c.line }, isToday && { backgroundColor: c.tint }]}
            >
              <View style={styles.date}>
                <Txt kind="number" size={15} color={isToday ? c.onTint : friday ? c.primary : c.text}>{`${day.d} `}<Txt kind="tiny" color={isToday ? c.onTint : friday ? c.primary : c.soft}>{t(TINY_DAYS[weekday(day)])}</Txt></Txt>
                <Txt kind="tiny" size={12} color={isToday ? c.onTint : c.soft}>{h.d}</Txt>
              </View>
              {TIMES.map((k) => (
                <Txt key={k} kind="number" size={14} center color={isToday ? c.onTint : k === 'sunrise' ? c.soft : c.text} style={[styles.cell, isToday && { fontFamily: F.title }]}>{clock(times[k])}</Txt>
              ))}
            </View>
          );
          if (h.d !== 1) return line;
          return (
            <Fragment key={key}>
              <Txt kind="tiny" color={c.primary} style={[styles.newMonth, { borderTopColor: c.line, backgroundColor: c.hover }]}>{`${t(HIJRI_MONTHS[h.m - 1])} ${h.y}`}</Txt>
              {line}
            </Fragment>
          );
        })}
      </Box>
      {at.y !== now.day.y || at.m !== now.day.m ? <Btn title={t('Back to this month')} kind="soft" onPress={() => setAt({ y: now.day.y, m: now.day.m })} style={{ marginTop: 20 }} /> : null}
    </Page>
  );
}

const DATE = 50;
const styles = StyleSheet.create({
  month: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  line: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, paddingStart: 14, paddingEnd: 8, minHeight: 46 },
  newMonth: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingVertical: 7 },
  block: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingVertical: 14, gap: 8 },
  date: { width: DATE },
  cell: { flex: 1 },
});
