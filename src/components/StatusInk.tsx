import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { useStatusLine } from '../native/status';
import { useTheme } from '../theme';

/** Keeps the clock and battery readable: light on dark pages, dark on light ones. */
export function StatusInk({ onWall }: { onWall?: boolean }) {
  const { c } = useTheme();
  const { ink } = useStatusLine();
  const light = onWall || c.dark;
  useFocusEffect(
    useCallback(() => {
      ink(light ? 'light' : 'dark');
    }, [ink, light]),
  );
  return null;
}
