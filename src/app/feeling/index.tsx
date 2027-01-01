import { Feelings } from '../../components/feeling';
import { Note, Page, Txt } from '../../components/ui';
import { t } from '../../i18n';

/** Choose how you feel. Nothing of it is kept. */
export default function FeelingsPage() {
  return (
    <Page title={t('How do you feel?')}>
      <Txt style={{ marginTop: 6, marginBottom: 20 }}>{t('Tap what fits this moment. You get one ayah, one dua and one small good deed.')}</Txt>
      <Feelings />
      <Note icon="lock-simple">{t('Taqwa does not remember what you tap here.')}</Note>
    </Page>
  );
}
