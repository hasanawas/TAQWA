import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { KidScene } from '../../components/KidScene';
import { Known } from '../../components/kids';
import { Box, Divider, Page, Press, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { STORIES } from '../../lib/kids.ts';

export default function Stories() {
  return (
    <Page title={t('Stories')}>
      <Txt style={{ marginTop: 6 }}>{t('True stories from the Quran and the hadith, to read together.')}</Txt>
      <Txt kind="small" style={{ marginTop: 6, marginBottom: 14 }}>{t('After the name of a prophet we say: peace be upon him.')}</Txt>
      <Box>{STORIES.map((s, i) => (
        <Press key={s.id} feel="row" onPress={() => router.push(`/kids/story/${s.id}` as Href)} style={styles.row}>
          {i > 0 && <Divider start={112} />}
          <KidScene scene={s.pages[Math.min(4, s.pages.length - 2)].scene} width={80} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt kind="heading">{t(s.title)}</Txt>
            <Txt kind="small">{t(s.about)}</Txt>
          </View>
          <Known id={`story/${s.id}`} />
        </Press>
      ))}</Box>
    </Page>
  );
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, paddingVertical: 14 } });
