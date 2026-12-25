import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useId } from 'react';

/** Keeps the screen on while a page is open. Some browsers refuse, and that is fine. */
export function useAwake() {
  const tag = useId();
  useEffect(() => {
    const on = activateKeepAwakeAsync(tag).then(() => true, () => false);
    return () => void on.then((yes) => (yes ? deactivateKeepAwake(tag) : undefined)).catch(() => {});
  }, [tag]);
}
