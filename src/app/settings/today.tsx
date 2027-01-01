import { View } from 'react-native';
import { TABS } from '../../components/tabs';
import { OpeningChoice } from '../../components/Opening';
import { Btn, IconBtn, Page, Row, Section, Toggle, Txt } from '../../components/ui';
import { count, t } from '../../i18n';
import { initialState, set, useApp, type TabId, type TodayId } from '../../state/store';
import { useTheme } from '../../theme';

const PARTS: Record<TodayId, [title: string, hint: string]> = {
  prayers: ['Prayer times', 'The times of today, with a doorway to mark each prayer'],
  now: ['Good to do now', 'A suggestion that fits the time of day'],
  hadith: ['Hadith of the day', 'A short hadith with its source'],
  quran: ['Quran', 'Continue where you stopped'],
  week: ['Your week', 'The prayers you marked in the last seven days'],
  tasbih: ['Tasbih', 'Start counting with one tap'],
  name: ['A name of Allah', 'One of the 99 names each day'],
  next: ['Coming up', 'The next days that matter in the Islamic year'],
  learn: ['Learning', 'What you learn by heart and the word of the day, once you begin'],
};
const move = <T,>(list: T[], i: number, by: number): T[] => {
  const next = [...list];
  const [x] = next.splice(i, 1);
  next.splice(i + by, 0, x);
  return next;
};

/** Up and down buttons. They work with one finger and with a screen reader, which dragging does not. */
function Order({ i, last, name, onMove }: { i: number; last: number; name: string; onMove: (by: number) => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', marginEnd: -4 }}>
      <View style={{ opacity: i === 0 ? 0.25 : 1 }}><IconBtn icon="arrow-up" size={20} color={c.primary} label={t('Move {name} up', { name })} onPress={() => i > 0 && onMove(-1)} style={{ width: 40 }} /></View>
      <View style={{ opacity: i === last ? 0.25 : 1 }}><IconBtn icon="arrow-down" size={20} color={c.primary} label={t('Move {name} down', { name })} onPress={() => i < last && onMove(1)} style={{ width: 40 }} /></View>
    </View>
  );
}

export default function TodaySettings() {
  const today = useApp((s) => s.today);
  const tabs = useApp((s) => s.tabs);
  const all = Object.keys(TABS).filter((k): k is TabId => k !== 'today' && k !== 'more');
  const off = all.filter((k) => !tabs.includes(k));
  return (
    <Page title={t('Your first page and buttons')}>
      <Section title={t('On the first page')} style={{ marginTop: 14 }}>
        <Txt kind="small">{t('Switch off what you do not need and move what matters to the top.')}</Txt>
        {today.map((p, i) => {
          const [title, hint] = PARTS[p.id];
          return (
            <Row
              key={p.id}
              first={i === 0}
              title={t(title)}
              hint={t(hint)}
              right={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Order i={i} last={today.length - 1} name={t(title)} onMove={(by) => set({ today: move(today, i, by) })} />
                  <Toggle label={t(title)} on={p.on} onChange={(on) => set({ today: today.map((x) => (x.id === p.id ? { ...x, on } : x)) })} />
                </View>
              }
            />
          );
        })}
      </Section>
      <Section title={t('A hadith when the app opens')}>
        <Txt kind="small" style={{ marginBottom: 10 }}>{t('A different one each time. None comes twice before you have seen them all.')}</Txt>
        <OpeningChoice />
      </Section>
      <Section title={t('Buttons at the bottom')}>
        <Txt kind="small">{count(tabs.length, 'Between Today and More there is room for three. You use {n}.', 'Between Today and More there is room for three. You use {n}.')}</Txt>
        {tabs.map((id, i) => (
          <Row
            key={id}
            first={i === 0}
            icon={TABS[id].icon}
            title={t(TABS[id].label)}
            right={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Order i={i} last={tabs.length - 1} name={t(TABS[id].label)} onMove={(by) => set({ tabs: move(tabs, i, by) })} />
                <Toggle label={t(TABS[id].label)} on onChange={() => set({ tabs: tabs.filter((x) => x !== id) })} />
              </View>
            }
          />
        ))}
        {off.map((id) => (
          <Row key={id} icon={TABS[id].icon} title={t(TABS[id].label)} right={<Toggle label={t(TABS[id].label)} on={false} disabled={tabs.length >= 3} onChange={() => set({ tabs: [...tabs, id] })} />} />
        ))}
      </Section>
      <Btn title={t('Put everything back')} kind="soft" icon="arrow-counter-clockwise" onPress={() => set({ today: initialState().today, tabs: initialState().tabs })} style={{ marginTop: 24 }} />
    </Page>
  );
}
