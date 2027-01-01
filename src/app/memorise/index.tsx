import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { Lattice } from '../../components/Lattice';
import { Btn, Choice, Note, Page, Progress, Press, Row, Section, Sheet, Stepper, Txt } from '../../components/ui';
import { count, t } from '../../i18n';
import { useToday } from '../../state/clock';
import { dueAyahs, knownIn, learnedOn, nextToLearn } from '../../state/memorise';
import { refText, surahName, surahs } from '../../state/quran';
import { patch, useApp } from '../../state/store';
import { useTheme } from '../../theme';

/** Learning the Quran by heart: what is to be said again today, the next ayah, and the surahs someone is learning. */
export default function Memorise() {
  const { c } = useTheme();
  const m = useApp((s) => s.memorise);
  const { key } = useToday();
  const [settings, setSettings] = useState(false);
  const due = dueAyahs(m, key).length;
  const next = nextToLearn(m);
  const all = Object.keys(m.ayahs).length;
  const begun = all > 0 || m.surahs.length > 0;
  const enough = learnedOn(m, key) >= m.daily;
  const learn = () => next && router.push(`/memorise/learn?s=${next.s}&a=${next.a}`);
  return (
    <Page title={t('Learn by heart')}>
      <View style={[styles.wall, { backgroundColor: c.wall }]}>
        <Lattice height={210} />
        {!begun ? (
          <>
            <Txt kind="heading" size={22} color={c.onWall}>{t('One ayah at a time')}</Txt>
            <Txt color={c.onWallSoft}>{t('Listen to an ayah. Then its words fade away, a few at a time, until you say it from memory.')}</Txt>
            <Btn title={t('Choose a surah')} kind="gold" onPress={() => router.push('/memorise/choose')} style={styles.go} />
          </>
        ) : due ? (
          <>
            <Txt kind="heading" size={22} color={c.onWall}>{count(due, '1 ayah to review', '{n} ayahs to review')}</Txt>
            <Txt color={c.onWallSoft}>{t('Say them from memory before they slip away.')}</Txt>
            <Btn title={t('Review')} kind="gold" onPress={() => router.push('/memorise/review')} style={styles.go} />
          </>
        ) : next ? (
          <>
            <Txt kind="heading" size={22} color={c.onWall}>{enough ? t('That is enough for today') : refText(next)}</Txt>
            <Txt color={c.onWallSoft}>{enough ? t('What is learned slowly stays longer. You can go on if you like.') : t('Your next ayah')}</Txt>
            <Btn title={enough ? t('One more ayah') : t('Learn this ayah')} kind={enough ? 'wall' : 'gold'} onPress={learn} style={styles.go} />
          </>
        ) : (
          <>
            <Txt kind="heading" size={22} color={c.onWall}>{t('You know all of it')}</Txt>
            <Txt color={c.onWallSoft}>{t('Choose the next surah, or rest until something is to be reviewed.')}</Txt>
            <Btn title={t('Choose a surah')} kind="gold" onPress={() => router.push('/memorise/choose')} style={styles.go} />
          </>
        )}
      </View>
      {due > 0 && next && <Row first icon="plus" title={enough ? t('One more ayah') : t('Learn the next ayah')} hint={refText(next)} onPress={learn} />}

      {m.surahs.length > 0 && (
        <Section title={t('Your surahs')}>
          {m.surahs.map((s, i) => {
            const known = knownIn(m, s);
            const of = surahs[s - 1].count;
            return (
              <Press key={s} onPress={() => router.push(`/memorise/surah?s=${s}`)} accessibilityLabel={`${surahName(s)}. ${t('{n} of {all} ayahs', { n: known, all: of })}`} style={[styles.surah, { borderTopColor: c.line, borderTopWidth: i ? StyleSheet.hairlineWidth : 0 }]}>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Txt kind="strong" style={{ flex: 1 }}>{surahName(s)}</Txt>
                    <Txt kind="small">{t('{n} of {all} ayahs', { n: known, all: of })}</Txt>
                  </View>
                  <Progress value={known / of} color={known === of ? c.gold : undefined} />
                </View>
                <Icon name="caret-right" size={16} color={c.faint} />
              </Press>
            );
          })}
          <Row icon="plus" title={t('Add a surah')} hint={t('Also one you know already')} onPress={() => router.push('/memorise/choose')} />
        </Section>
      )}

      <Section title={begun ? undefined : t('How it works')}>
        {!begun && (
          <>
            <Row first icon="play" title={t('Listen')} hint={t('In the voice you like, as often as you like')} />
            <Row icon="eye-slash" title={t('The words fade away')} hint={t('Tap a line when you need to see its word')} />
            <Row icon="repeat" title={t('It comes back')} hint={t('After 1, 3, 7, 14, 30 and 60 days. Sooner if you forgot it')} />
          </>
        )}
        <Row first={begun} icon="sliders-horizontal" title={t('Your pace and a reminder')} hint={count(m.daily, '1 new ayah a day', '{n} new ayahs a day')} onPress={() => setSettings(true)} />
      </Section>
      <Txt kind="small" style={{ marginTop: 16 }}>{t('The Prophet ﷺ said: “Keep going over the Quran. By the One in whose hand my soul is, it escapes faster than camels from their ropes.”')}</Txt>
      <Txt kind="tiny" style={{ marginTop: 4 }}>{t('Sahih al-Bukhari 5033')}</Txt>
      <Note>{t('The app does not listen to you. You decide yourself how well it went. Recite to a teacher when you can, so that no mistake is learned by heart.')}</Note>
      <Sheet open={settings} onClose={() => setSettings(false)} title={t('Your pace and a reminder')}>
        <Row first title={t('New ayahs a day')} hint={t('A few that stay are better than many that go')} right={<Stepper label={t('New ayahs a day')} value={m.daily} min={1} max={30} onChange={(daily) => patch('memorise', { daily })} />} />
        <Txt style={{ marginTop: 10, marginBottom: 8 }}>{t('Hear a new ayah')}</Txt>
        <Choice label={t('Hear a new ayah')} options={[{ id: 1, label: t('Once') }, { id: 3, label: t('3 times') }, { id: 5, label: t('5 times') }, { id: 10, label: t('10 times') }]} value={m.hear} onChange={(hear) => patch('memorise', { hear })} />
        <View style={{ height: 12 }} />
        <Row icon="bell" title={t('Remind me to review')} hint={t('Off until you switch it on')} onPress={() => { setSettings(false); router.push('/reminder/memorise'); }} />
      </Sheet>
    </Page>
  );
}

const styles = StyleSheet.create({
  wall: { borderRadius: 22, padding: 20, gap: 6, marginTop: 8, marginBottom: 6, overflow: 'hidden' },
  go: { marginTop: 12 },
  surah: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 12 },
});
