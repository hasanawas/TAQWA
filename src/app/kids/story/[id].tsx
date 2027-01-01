import { Redirect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Source } from '../../../components/guide';
import { KidScene } from '../../../components/KidScene';
import { StatusInk } from '../../../components/StatusInk';
import { Move, Turning, useArrowKeys } from '../../../components/turning';
import { Bar, Btn, goBack, Progress, Txt } from '../../../components/ui';
import { t } from '../../../i18n';
import { STORIES, type Story } from '../../../lib/kids.ts';
import { useAwake } from '../../../native/awake';
import { knock } from '../../../native/haptics';
import { column, useSize } from '../../../native/size';
import { markDone } from '../../../state/kids';
import { useTheme } from '../../../theme';

export default function StoryPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const story = STORIES.find((s) => s.id === id);
  return story ? <Tell key={story.id} story={story} /> : <Redirect href="/kids" />;
}

/** One picture and one or two sentences at a time. What the story teaches stands at the end. */
function Tell({ story }: { story: Story }) {
  useAwake();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useSize();
  const [i, setI] = useState(0);
  const all = story.pages.length;
  const go = useCallback((by: number) => setI((x) => Math.min(all, Math.max(0, x + by))), [all]);
  useArrowKeys(go);
  const page = story.pages[Math.min(i, all - 1)];
  const art = Math.min(width - 90, height < 700 ? 190 : 270);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusInk />
      <Bar title={t(story.title)} />
      <View style={[column, { paddingHorizontal: 20 }]}><Progress value={i / all} height={4} color={c.gold} /></View>
      <Turning id={String(i)} at={i} onTurn={go}>
        <View style={{ alignItems: 'center', gap: 20 }}>
          <KidScene scene={page.scene} width={i < all ? art : art * 0.7} />
          {i < all ? (
            <>
              <Txt size={21} center style={{ maxWidth: 440 }}>{t(page.text)}</Txt>
              <Source center>{page.src}</Source>
            </>
          ) : (
            <>
              <Txt kind="small" center>{t('What we learn')}</Txt>
              <Txt kind="title" size={24} center style={{ maxWidth: 440 }}>{t(story.lesson)}</Txt>
              <Btn title={t('I know this story')} onPress={() => { markDone(`story/${story.id}`); knock(); goBack(); }} style={{ alignSelf: 'stretch', marginTop: 8 }} />
              <Btn kind="plain" title={t('Once more')} onPress={() => setI(0)} />
            </>
          )}
        </View>
      </Turning>
      <View style={[styles.foot, { borderTopColor: c.line, paddingBottom: insets.bottom + 12 }]}><View style={[column, styles.turn]}>
        <Move icon="arrow-left" label={t('The page before')} off={i === 0} onPress={() => go(-1)} />
        <Txt kind="small">{i < all ? t('{n} of {all}', { n: i + 1, all }) : t('The end of the story')}</Txt>
        <Move icon="arrow-right" main label={t('Next page')} off={i === all} onPress={() => go(1)} />
      </View></View>
    </View>
  );
}
const styles = StyleSheet.create({
  foot: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 28, paddingTop: 12 },
  turn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
