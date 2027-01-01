import type { Href } from 'expo-router';
import type { IconName } from './Icon';

export type PageLink = { to: Href & string; label: string; icon: IconName };
/** The parts of the app that are not in the bar at the bottom, by what people come for. */
export const PARTS: { title: string; pages: PageLink[] }[] = [
  {
    title: 'Prayer and fasting',
    pages: [
      { to: '/qibla', label: 'Qibla', icon: 'compass' },
      { to: '/times', label: 'Month of prayers', icon: 'calendar-blank' },
      { to: '/log', label: 'Prayer log', icon: 'list-checks' },
      { to: '/fasting', label: 'Fasting', icon: 'moon' },
      { to: '/ramadan', label: 'Ramadan', icon: 'moon-stars' },
      { to: '/calendar', label: 'Hijri calendar', icon: 'calendar-dots' },
    ],
  },
  {
    title: 'Learn',
    pages: [
      { to: '/guide', label: 'Guide', icon: 'steps' },
      { to: '/hadith', label: 'Hadith', icon: 'book-open' },
      { to: '/names', label: 'Names of Allah', icon: 'star-and-crescent' },
      { to: '/memorise', label: 'Learn by heart', icon: 'brain' },
      { to: '/words', label: 'Words of the prayer', icon: 'chat-text' },
      { to: '/kids', label: 'Kids', icon: 'balloon' },
    ],
  },
  {
    title: 'For special moments',
    pages: [
      { to: '/feeling', label: 'How do you feel?', icon: 'heart' },
      { to: '/zakat', label: 'Zakat', icon: 'hand-coins' },
      { to: '/flight', label: 'On a flight', icon: 'airplane-tilt' },
    ],
  },
];
