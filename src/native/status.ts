import { useNavigation } from 'expo-router';
import { setStatusBarHidden, setStatusBarStyle } from 'expo-status-bar';
import { useMemo } from 'react';
import { Platform } from 'react-native';

/**
 * The line of the phone with the clock and the battery. On an iPhone it belongs to the open page
 * of the stack, which does not listen to `expo-status-bar`. A tab asks the page that holds the tabs.
 */
export function useStatusLine() {
  const page = useNavigation();
  return useMemo(() => {
    // Right after the start a page cannot say yet if it is a tab, so both hear it. The other one ignores it.
    const tell = (options: object) => [page, page.getParent()].forEach((x) => x?.setOptions(options));
    return {
      ink: (style: 'light' | 'dark') => (Platform.OS === 'ios' ? tell({ statusBarStyle: style }) : setStatusBarStyle(style)),
      hide: (hidden: boolean) => (Platform.OS === 'ios' ? tell({ statusBarHidden: hidden, statusBarAnimation: 'fade' }) : setStatusBarHidden(hidden, 'fade')),
    };
  }, [page]);
}
