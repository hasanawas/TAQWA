import { Feelings } from '../../components/feeling';
import { Page, Txt } from '../../components/ui';
import { t } from '../../i18n';

/** Choose how you feel. Nothing of it is kept. */
export default function FeelingsPage() {
  return (
    <Page title={t('How do you feel?')}>
      <Txt style={{ marginTop: 2, marginBottom: 18 }}>{t('Tap what fits this moment. You get one ayah, one dua and one small good deed.')}</Txt>
      <Feelings />
      <Txt kind="small" style={{ marginTop: 22 }}>{t('Taqwa does not remember what you tap here.')}</Txt>
    </Page>
  );
}
