import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';
import { useTheme } from '../theme';

/** Keeps the clock and battery readable: light on dark pages, dark on light ones. */
export function StatusInk({ onWall }: { onWall?: boolean }) {
  const { c } = useTheme();
  const light = onWall || c.dark;
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(light ? 'light' : 'dark');
    }, [light]),
  );
  return null;
}
