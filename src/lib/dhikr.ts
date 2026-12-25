// The phrases of the tasbih, and how a round is counted.

export type Dhikr = { id: string; ar: string; tr: string; en: string; /** 0 counts without an end. */ target: number; note?: string; source?: string; own?: boolean };

export const DHIKR: Dhikr[] = [
  { id: 'subhanallah', ar: 'سُبْحَانَ اللَّهِ', tr: 'Subhan Allah', en: 'Glory be to Allah', target: 33, note: '33 times after each prayer.', source: 'Sahih Muslim 596' },
  { id: 'alhamdulillah', ar: 'الْحَمْدُ لِلَّهِ', tr: 'Alhamdu lillah', en: 'All praise is for Allah', target: 33, note: '33 times after each prayer.', source: 'Sahih Muslim 596' },
  { id: 'allahuakbar', ar: 'اللَّهُ أَكْبَرُ', tr: 'Allahu akbar', en: 'Allah is the greatest', target: 34, note: '34 times after each prayer.', source: 'Sahih Muslim 596' },
  { id: 'tahlil', ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ', tr: 'La ilaha illallah', en: 'There is no god but Allah', target: 100, note: 'The best words of remembrance.', source: 'Jami at-Tirmidhi 3383' },
  {
    id: 'tahlil-full',
    ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    tr: "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa huwa 'ala kulli shay'in qadir",
    en: 'There is no god but Allah alone, without partner. His is the dominion and His is all praise, and He is able to do all things',
    target: 100, note: 'Whoever says it 100 times in a day has the reward of freeing ten slaves, and is protected from Shaytan until the evening.', source: 'Sahih al-Bukhari 3293',
  },
  { id: 'istighfar', ar: 'أَسْتَغْفِرُ اللَّهَ', tr: 'Astaghfirullah', en: 'I ask Allah for forgiveness', target: 100, note: 'The Prophet ﷺ asked Allah for forgiveness a hundred times a day.', source: 'Sahih Muslim 2702' },
  { id: 'salawat', ar: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ', tr: "Allahumma salli 'ala Muhammad, wa 'ala ali Muhammad", en: 'O Allah, send blessings on Muhammad and on the family of Muhammad', target: 100, note: 'Whoever asks for a blessing on him once, Allah blesses them ten times.', source: 'Sahih Muslim 408' },
  { id: 'bihamdih', ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', tr: 'Subhan Allahi wa bihamdih', en: 'Glory and praise be to Allah', target: 100, note: 'Whoever says it 100 times in a day has their sins forgiven, even if they are like the foam of the sea.', source: 'Sahih al-Bukhari 6405' },
  { id: 'azim', ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', tr: "Subhan Allahi wa bihamdih, subhan Allahil-'Azim", en: 'Glory and praise be to Allah. Glory be to Allah, the Magnificent', target: 33, note: 'Two phrases light on the tongue, heavy on the scale and dear to the Most Merciful.', source: 'Sahih al-Bukhari 6406' },
  { id: 'hawqala', ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', tr: 'La hawla wa la quwwata illa billah', en: 'There is no power and no strength except with Allah', target: 33, note: 'One of the treasures of Paradise.', source: 'Sahih al-Bukhari 6384' },
  { id: 'yunus', ar: 'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ', tr: 'La ilaha illa anta, subhanaka inni kuntu minaz-zalimin', en: 'There is no god but You, glory be to You. I have been one of the wrongdoers', target: 33, note: 'The dua of Yunus inside the whale. No Muslim calls on Allah with it for anything without being answered.', source: 'Quran 21:87, Jami at-Tirmidhi 3505' },
  { id: 'hasbuna', ar: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', tr: "Hasbunallahu wa ni'mal-wakil", en: 'Allah is enough for us, and He is the best to rely on', target: 33, note: 'Ibrahim said it when he was thrown into the fire.', source: 'Quran 3:173, Sahih al-Bukhari 4563' },
];

/** After each prayer: 33, 33 and 34 make a hundred. */
export const AFTER_PRAYER = ['subhanallah', 'alhamdulillah', 'allahuakbar'];

export type Count = { count: number; rounds: number };
/** One more. A finished round stays on show, full, until the next count starts a new one. */
export function forward({ count, rounds }: Count, target: number): Count & { full: boolean } {
  if (!target) return { count: count + 1, rounds, full: (count + 1) % 33 === 0 };
  const from = count >= target ? 0 : count;
  const full = from + 1 >= target;
  return { count: from + 1, rounds: rounds + (full ? 1 : 0), full };
}
/** One back, also over the edge of a round. */
export function backward({ count, rounds }: Count, target: number): Count {
  if (count > 0) return { count: count - 1, rounds: target && count >= target ? Math.max(0, rounds - 1) : rounds };
  return rounds > 0 && target ? { count: target - 1, rounds: rounds - 1 } : { count, rounds };
}
/** How many of the beads are lit. */
export const litBeads = (count: number, target: number, beads: number) => (target ? Math.min(beads, target <= beads ? count : Math.floor((count / target) * beads + 1e-9)) : count === 0 ? 0 : ((count - 1) % beads) + 1);
export const beadsFor = (target: number) => (target >= 3 && target <= 40 ? target : 33);
