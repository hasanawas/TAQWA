import { useIsDone, toggleDone } from '../state/kids';
import { knock, tick } from '../native/haptics';
import { t } from '../i18n';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { Btn } from './ui';

/** "I know it", for a letter, a surah or a dua. */
export function KnowBtn({ id }: { id: string }) {
  const known = useIsDone(id);
  return <Btn kind={known ? 'soft' : 'main'} icon={known ? 'check' : undefined} title={known ? t('Learned') : t('I know it!')} onPress={() => { toggleDone(id); if (known) tick(); else knock(); }} />;
}
/** The sign beside something a child has learned. */
export function Known({ id }: { id: string }) {
  const { c } = useTheme();
  return useIsDone(id) ? <Icon name="check" size={20} color={c.primary} /> : <Icon name="caret-right" size={16} color={c.faint} />;
}
