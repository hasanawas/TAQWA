import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { KidScene } from '../../components/KidScene';
import { Known } from '../../components/kids';
import { Page, Press, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { STORIES } from '../../lib/kids.ts';
import { useTheme } from '../../theme';

export default function Stories() {
  const { c } = useTheme();
  return (
    <Page title={t('Stories')}>
      <Txt>{t('True stories from the Quran and the hadith, to read together.')}</Txt>
      <Txt kind="small" style={{ marginTop: 6 }}>{t('After the name of a prophet we say: peace be upon him.')}</Txt>
      {STORIES.map((s, i) => (
        <Press key={s.id} onPress={() => router.push(`/kids/story/${s.id}` as Href)} style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}>
          <KidScene scene={s.pages[Math.min(4, s.pages.length - 2)].scene} width={84} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt kind="heading">{t(s.title)}</Txt>
            <Txt kind="small">{t(s.about)}</Txt>
          </View>
          <Known id={`story/${s.id}`} />
        </Press>
      ))}
    </Page>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14 } });
