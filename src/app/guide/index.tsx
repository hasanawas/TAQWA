import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Figure } from '../../components/Figure';
import { open } from '../../components/guide';
import { Icon } from '../../components/Icon';
import { Page, Press, Row, Section, Txt } from '../../components/ui';
import { t } from '../../i18n';
import type { Picture } from '../../lib/figures.ts';
import { guideById, SHELVES } from '../../lib/guide.ts';
import { F, useTheme } from '../../theme';

const SHOW: Picture[] = ['takbir', 'ruku', 'sujud', 'pointing'];

/** All pages of the guide, as rows of windows. */
export default function GuideIndex() {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const room = Math.min(width, 560) - 40;
  const each = Math.floor((room - 2 * 16) / 3);
  return (
    <Page title={t('Guide')}>
      <Press onPress={() => open('/guide/walk?what=prayer')} style={[styles.practise, { backgroundColor: c.tint }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {SHOW.map((p) => <Figure key={p} picture={p} width={Math.floor((room - 36 - 3 * 10) / 4)} />)}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt kind="heading" color={c.onTint}>{t('Practise a prayer')}</Txt>
            <Txt kind="small" color={c.onTint}>{t('One position at a time, with the words to say')}</Txt>
          </View>
          <Icon name="arrow-right" size={24} color={c.onTint} />
        </View>
      </Press>
      <Row first icon="hand-heart" title={t('New to Islam, or starting again?')} hint={t('Begin with the basics')} onPress={() => open('/guide/basics')} />
      {SHELVES.map((s) => (
        <Section key={s.title} title={t(s.title)} style={{ marginTop: 22 }}>
          <View style={styles.shelf}>
            {s.ids.map((id) => {
              const g = guideById(id)!;
              return (
                <Press key={id} onPress={() => open(`/guide/${id}`)} accessibilityLabel={`${t(g.title)}. ${t(g.about)}`} style={{ width: each, gap: 8 }}>
                  <Figure picture={g.picture} width={each} />
                  <Txt center size={15} style={{ fontFamily: F.strong }}>{t(g.title)}</Txt>
                </Press>
              );
            })}
          </View>
        </Section>
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  practise: { borderRadius: 24, padding: 18, gap: 16, marginTop: 6, marginBottom: 10 },
  shelf: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 20, marginTop: 4 },
});
