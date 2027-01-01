// Picking a clock time and picking days of the week.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { minutesText, TINY_DAYS, WEEKDAYS } from '../lib/time.ts';
import { use24, useWeekStart } from '../state/clock';
import { F, useTheme } from '../theme';
import { Btn, Choice, IconBtn, Press, Sheet, Txt } from './ui';

function Cells({ values, chosen, onPick, show, label }: { values: number[]; chosen: number; onPick: (n: number) => void; show: (n: number) => string; label: (n: number) => string }) {
  const { c } = useTheme();
  return (
    <View style={styles.cells}>
      {values.map((v) => {
        const on = v === chosen;
        return (
          <Press key={v} onPress={() => onPick(v)} accessibilityLabel={label(v)} accessibilityState={{ selected: on }} aria-pressed={on} style={[styles.cell, { backgroundColor: on ? c.primary : c.sunken }]}>
            <Txt kind="number" size={17} color={on ? c.onPrimary : c.text}>{show(v)}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

/** A panel for choosing a time: tap the hour, tap the minutes. */
export function TimeSheet({ open, title, minutes, onChange, onClose }: { open: boolean; title: string; minutes: number; onChange: (minutes: number) => void; onClose: () => void }) {
  const { c } = useTheme();
  const h24 = use24();
  const hour = Math.floor(minutes / 60);
  const min = minutes % 60;
  const [text, half] = minutesText(minutes, h24);
  const setHour = (h: number) => onChange(h * 60 + min);
  const nudge = (by: number) => onChange((minutes + by + 1440) % 1440);
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <View style={styles.big}>
        <IconBtn icon="minus" label={t('One minute earlier')} onPress={() => nudge(-1)} />
        <Txt kind="number" size={44} center style={{ minWidth: 170 }} accessibilityLiveRegion="polite">{half ? `${text} ${half}` : text}</Txt>
        <IconBtn icon="plus" label={t('One minute later')} onPress={() => nudge(1)} />
      </View>
      {!h24 && (
        <Choice
          label={t('Morning or evening')}
          options={[{ id: 0, label: t('AM') }, { id: 1, label: t('PM') }]}
          value={hour < 12 ? 0 : 1}
          onChange={(x) => setHour((hour % 12) + x * 12)}
          style={{ marginBottom: 14 }}
        />
      )}
      <Txt kind="small" style={styles.label}>{t('Hour')}</Txt>
      {h24 ? (
        <Cells values={Array.from({ length: 24 }, (_, i) => i)} chosen={hour} onPick={setHour} show={(v) => String(v).padStart(2, '0')} label={(v) => t('{n} hours', { n: v })} />
      ) : (
        <Cells values={[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]} chosen={hour % 12 || 12} onPick={(v) => setHour((v % 12) + (hour < 12 ? 0 : 12))} show={String} label={(v) => t("{n} o'clock", { n: v })} />
      )}
      <Txt kind="small" style={styles.label}>{t('Minutes')}</Txt>
      <Cells values={[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]} chosen={min} onPick={(v) => onChange(hour * 60 + v)} show={(v) => String(v).padStart(2, '0')} label={(v) => t('{n} minutes', { n: v })} />
      <Btn title={t('Done')} onPress={onClose} style={{ marginTop: 18, backgroundColor: c.primary }} />
    </Sheet>
  );
}

/** A time shown as a button that opens the panel. */
export function TimeButton({ title, minutes, onChange }: { title: string; minutes: number; onChange: (minutes: number) => void }) {
  const { c } = useTheme();
  const h24 = use24();
  const [open, setOpen] = useState(false);
  const text = minutesText(minutes, h24).join(' ').trim();
  return (
    <>
      <Press onPress={() => setOpen(true)} accessibilityLabel={`${title}, ${text}`} style={[styles.button, { backgroundColor: c.tint }]}>
        <Txt kind="number" size={16} color={c.onTint}>{text}</Txt>
      </Press>
      <TimeSheet open={open} title={title} minutes={minutes} onChange={onChange} onClose={() => setOpen(false)} />
    </>
  );
}

/** Seven round buttons. No day chosen means every day. */
export function DayPicker({ days, onChange }: { days: number[]; onChange: (days: number[]) => void }) {
  const { c } = useTheme();
  const first = useWeekStart();
  const all = days.length === 0;
  const flip = (d: number) => {
    const now = all ? [0, 1, 2, 3, 4, 5, 6] : days;
    const next = now.includes(d) ? now.filter((x) => x !== d) : [...now, d].sort((a, b) => a - b);
    onChange(next.length === 7 || next.length === 0 ? [] : next);
  };
  return (
    <View style={styles.days}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (i + first) % 7).map((d) => {
        const on = all || days.includes(d);
        return (
          <Press key={d} accessibilityRole="checkbox" accessibilityLabel={t(WEEKDAYS[d])} accessibilityState={{ checked: on }} aria-checked={on} onPress={() => flip(d)} style={styles.dayBtn}>
            <View style={[styles.day, { backgroundColor: on ? c.primary : 'transparent', borderColor: on ? c.primary : c.line }]}>
              <Txt kind="small" color={on ? c.onPrimary : c.soft} style={{ fontFamily: F.strong }}>{t(TINY_DAYS[d])}</Txt>
            </View>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  big: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 4, marginBottom: 16 },
  label: { marginTop: 10, marginBottom: 8 },
  cells: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '14.4%', flexGrow: 1, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  dayBtn: { flex: 1, maxWidth: 56, height: 48, alignItems: 'center', justifyContent: 'center' },
  day: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
