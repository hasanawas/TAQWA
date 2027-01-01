import { useState } from 'react';

const drafts = new Map<string, object>();

/**
 * What a person types in a form before saving it. A tap beside a panel closes it, and the words are still there when it
 * opens again. With `null` as the key nothing is kept. Gives the draft, a way to change it, and a way to forget it.
 */
export function useDraft<T extends object>(key: string | null, first: T) {
  const [draft, setDraft] = useState<T>(() => (key && (drafts.get(key) as T | undefined)) || first);
  const change = (x: Partial<T>) => {
    const next = { ...draft, ...x };
    if (key) drafts.set(key, next);
    setDraft(next);
  };
  return [draft, change, () => { if (key) drafts.delete(key); }] as const;
}
