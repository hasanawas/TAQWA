import type { TabId } from '../state/store';
import type { IconName } from './Icon';

/** Pages that can sit in the bottom bar. `route` is the file name in src/app/(tabs). */
export const TABS: Record<TabId | 'today' | 'more', { route: string; label: string; icon: IconName }> = {
  today: { route: 'index', label: 'Today', icon: 'window' },
  quran: { route: 'quran', label: 'Quran', icon: 'book-open-text' },
  tasbih: { route: 'tasbih', label: 'Tasbih', icon: 'beads' },
  duas: { route: 'duas', label: 'Duas', icon: 'hands' },
  qibla: { route: 'tab-qibla', label: 'Qibla', icon: 'compass' },
  log: { route: 'tab-log', label: 'Prayer log', icon: 'list-checks' },
  reminders: { route: 'tab-reminders', label: 'Reminders', icon: 'bell' },
  calendar: { route: 'tab-calendar', label: 'Calendar', icon: 'calendar-dots' },
  names: { route: 'tab-names', label: 'Names', icon: 'star-and-crescent' },
  hadith: { route: 'tab-hadith', label: 'Hadith', icon: 'book-open' },
  kids: { route: 'tab-kids', label: 'Kids', icon: 'balloon' },
  more: { route: 'more', label: 'More', icon: 'dots-three-circle' },
};
