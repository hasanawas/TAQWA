import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { dayKey, daysInMonth, MONTHS, weekday, WEEKDAYS, type Day } from '../lib/time.ts';
import { useToday, useWeekStart } from '../state/clock';
import { useTheme } from '../theme';
import { IconBtn, Press, Txt } from './ui';

/** A month in weeks of seven, beginning on the day weeks begin where the user lives. */
export function MonthGrid({ days, color, children }: { days: Day[]; color?: string; children: (day: Day) => ReactNode }) {
  const first = useWeekStart();
  const lead = (weekday(days[0]) - first + 7) % 7;
  return (
    <View>
      <View style={styles.row} aria-hidden>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <Txt key={i} kind="tiny" center color={color} style={styles.cell}>{t(WEEKDAYS[(i + first) % 7]).slice(0, 2)}</Txt>
        ))}
      </View>
      <View style={styles.row}>
        {Array.from({ length: lead }, (_, i) => <View key={i} style={styles.cell} />)}
        {days.map((d) => <View key={dayKey(d)} style={styles.cell}>{children(d)}</View>)}
      </View>
    </View>
  );
}

/** A calendar for picking one day, from today on. */
export function DatePick({ value, onChange }: { value: Day; onChange: (day: Day) => void }) {
  const { c } = useTheme();
  const { key: today } = useToday();
  const [{ y, m }, setMonth] = useState(value);
  const go = (n: number) => setMonth({ y: Math.floor((y * 12 + m - 1 + n) / 12), m: ((y * 12 + m - 1 + n) % 12) + 1, d: 1 });
  const days = Array.from({ length: daysInMonth(y, m) }, (_, i): Day => ({ y, m, d: i + 1 }));
  return (
    <View>
      <View style={styles.head}>
        <IconBtn icon="caret-left" size={18} label={t('Month before')} onPress={() => go(-1)} />
        <Txt kind="strong" center style={{ flex: 1 }}>{`${t(MONTHS[m - 1])} ${y}`}</Txt>
        <IconBtn icon="caret-right" size={18} label={t('Next month')} onPress={() => go(1)} />
      </View>
      <MonthGrid days={days}>
        {(d) => {
          const key = dayKey(d);
          const on = key === dayKey(value);
          return (
            <Press disabled={key < today} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={`${d.d} ${t(MONTHS[d.m - 1])}`} onPress={() => onChange(d)} style={[styles.pick, on && { backgroundColor: c.primary }]}>
              <Txt kind="number" size={16} color={on ? c.onPrimary : key === today ? c.primary : c.text}>{d.d}</Txt>
            </Press>
          );
        }}
      </MonthGrid>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.28%', alignItems: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  pick: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
