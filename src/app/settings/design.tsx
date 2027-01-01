import { router } from 'expo-router';
import { PageDesigns, TasbihDesign } from '../../components/design';
import { Btn, Page, Row, Section, Txt } from '../../components/ui';
import { t } from '../../i18n';
import { firstDesign } from '../../lib/design.ts';
import { set } from '../../state/store';

/** Every part of the app that comes in several designs. */
export default function DesignPage() {
  return (
    <Page title={t('Designs')}>
      <Txt style={{ marginTop: 2 }}>{t('Tap what you like. It changes at once.')}</Txt>
      <PageDesigns />
      <Section title={t('Tasbih')}><TasbihDesign /></Section>
      <Section title={t('More to choose')}>
        <Row first icon="palette" title={t('Theme and text size')} hint={t('Colors, dark mode, vibration')} onPress={() => router.push('/settings/look')} />
        <Row icon="rows" title={t('First page and buttons')} hint={t('What you see first')} onPress={() => router.push('/settings/today')} />
      </Section>
      <Btn title={t('Put everything back')} kind="soft" icon="arrow-counter-clockwise" onPress={() => set({ design: firstDesign })} style={{ marginTop: 24 }} />
    </Page>
  );
}
