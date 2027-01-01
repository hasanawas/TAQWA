import { router } from 'expo-router';
import { AppDesigns, FirstPageDesigns, QiblaDesigns, TasbihDesign } from '../../components/design';
import { QuranDesigns } from '../../components/quran-design';
import { Btn, Page, Part, Row, Section, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { firstDesign } from '../../lib/design.ts';
import { QURAN_DESIGN } from '../../lib/quran-design.ts';
import { get, patch, set } from '../../state/store';

/** Every part of the app that comes in several designs. */
export default function DesignPage() {
  const first = () => {
    set({ design: firstDesign });
    patch('quran', { design: { ...get().quran.design, ...QURAN_DESIGN } });
  };
  return (
    <Page title={t('Designs')}>
      <Txt style={{ marginTop: 6 }}>{t('Tap what you like. It changes at once.')}</Txt>
      <Section box title={t('On the first page')} style={{ marginTop: 18 }}><FirstPageDesigns /></Section>
      <Section box title={t('Tasbih')}><TasbihDesign /></Section>
      <Section box title={t('Quran')}><QuranDesigns /></Section>
      <Section box title={t('Qibla')}><Part first title={t('Look of the compass')}><QiblaDesigns /></Part></Section>
      <Section box title={t('In the whole app')}><AppDesigns /></Section>
      <Section box title={t('More to choose')}>
        <Row first icon="palette" title={t('Theme and text size')} hint={t('Colors, dark mode, vibration')} onPress={() => router.push('/settings/look')} />
        <Row icon="rows" title={t('First page and buttons')} hint={t('What you see first')} onPress={() => router.push('/settings/today')} />
        <Row icon="device-mobile" title={t('Home screen widget')} onPress={() => router.push('/settings/widget')} />
        <Row icon="pencil-simple" title={t('Prayer names')} onPress={() => router.push('/settings/names')} />
      </Section>
      <Btn title={t('Put everything back')} kind="soft" icon="arrow-counter-clockwise" onPress={first} style={{ marginTop: 24 }} />
    </Page>
  );
}
