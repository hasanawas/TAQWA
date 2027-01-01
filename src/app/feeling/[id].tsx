import { Redirect, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { DeedView, PassageText } from '../../components/feeling';
import { DuaLook, DuaView } from '../../components/dua';
import { Lattice } from '../../components/Lattice';
import { Scene } from '../../components/Scene';
import { Btn, IconBtn, Note, Page, Section, Sheet, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { feelingById, momentOf, turnOn } from '../../lib/feelings.ts';
import { useToday } from '../../state/clock';
import { duaById } from '../../state/duas';
import { useTheme } from '../../theme';

const care = (kind: 'self' | 'safe') =>
  kind === 'self'
    ? t('If it becomes too much, or you think about hurting yourself, talk to someone now: a person you trust, a doctor, or the emergency number of your country. Asking for help is not against trusting Allah.')
    : t('If someone is harming you or threatens you, you have a right to be safe. Tell a person you trust, or call the emergency number of your country.');

/** One ayah, one dua and one small good deed for a feeling. */
export default function FeelingPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const { key } = useToday();
  const [more, setMore] = useState(0);
  const [look, setLook] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const f = feelingById(id);
  if (!f) return <Redirect href="/feeling" />;
  const { ayah, dua, deed } = momentOf(f, turnOn(key) + more);
  const another = () => {
    setMore(more + 1);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  return (
    <Page title={t(f.title)} scrollRef={scroll} right={<IconBtn icon="text-aa" label={t('Text size and lines')} onPress={() => setLook(true)} style={{ marginEnd: 4 }} />}>
      <View style={[styles.intro, { backgroundColor: c.wall }]}>
        <Lattice height={170} />
        <Scene scene="feeling" width={72} edge />
        <Txt kind="heading" style={{ flex: 1 }} color={c.onWall}>{t(f.intro)}</Txt>
      </View>
      <Section title={t('An ayah')}><PassageText q={ayah} /></Section>
      <Section title={t('A dua')} style={{ marginTop: 24 }}><DuaView key={dua} d={duaById(dua, [])!} first /></Section>
      <Section title={t('A small good deed')} style={{ marginTop: 8 }}><DeedView deed={deed} /></Section>
      <Btn kind="soft" icon="repeat" title={t('Show me others')} onPress={another} style={{ marginTop: 28 }} />
      {f.care && <Note icon="hand-heart">{care(f.care)}</Note>}
      <Sheet open={look} onClose={() => setLook(false)} title={t('Text')}><DuaLook /></Sheet>
    </Page>
  );
}

const styles = StyleSheet.create({ intro: { flexDirection: 'row', alignItems: 'center', gap: 16, overflow: 'hidden', borderRadius: 24, padding: 20, marginTop: 4 } });
