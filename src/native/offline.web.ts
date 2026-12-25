import { Asset } from 'expo-asset';
import { useEffect } from 'react';
import { textFile } from '../state/quran';
import { useApp } from '../state/store';
import { LETTERS } from './arabic';
import { isWebsite } from './installed';

/** On a home screen the web version works without internet too. What a person may open later is fetched here, and the service worker keeps it. */
export function useOffline() {
  const meaning = useApp((s) => s.quran.language);
  useEffect(() => {
    if (isWebsite() || !('caches' in window)) return;
    const later = setTimeout(() => {
      for (const file of [...Object.values(LETTERS), textFile('ar'), textFile(meaning)]) {
        const { uri } = Asset.fromModule(file);
        void caches.match(uri).then((kept) => kept ?? fetch(uri)).catch(() => {});
      }
    }, 4000);
    return () => clearTimeout(later);
  }, [meaning]);
}
