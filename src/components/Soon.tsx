import { Icon, type IconName } from './Icon';
import { Page, Txt } from './ui';
import { View } from 'react-native';
import { t } from '../i18n';
import { useTheme } from '../theme';

/** Stands in for a page that is not finished. */
export function Soon({ title, icon, root }: { title: string; icon: IconName; root?: boolean }) {
  const { c } = useTheme();
  return (
    <Page root={root} title={t(title)}>
      <View style={{ alignItems: 'center', gap: 12, paddingTop: 90 }}>
        <Icon name={icon} size={44} color={c.primary} />
        <Txt kind="heading">{t('Being built')}</Txt>
        <Txt kind="small" center style={{ maxWidth: 260 }}>{t('This page comes in one of the next updates, in sha Allah.')}</Txt>
      </View>
    </Page>
  );
}
