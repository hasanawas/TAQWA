// A dua for this moment: for each feeling some ayahs, duas and small good deeds, of which one each is shown.
// The Quran, the duas and the hadith are named by their number. Their texts are in src/data.
import type { Passage } from './duas.ts';

/** `hadith` is the id of the hadith the deed comes from. `go` opens the page of the app that helps with it. */
export type Deed = { title: string; hadith: string; go?: string };
export type Feeling = {
  id: string;
  title: string;
  /** One line of company before anything else. */
  intro: string;
  ayahs: Passage[];
  /** Ids in the dua library. */
  duas: string[];
  deeds: Deed[];
  /** Shows where to turn to when a feeling becomes too much, or when someone is in danger. */
  care?: 'self' | 'safe';
};

export const FEELINGS: Feeling[] = [
  {
    id: 'worried', title: 'Worried', intro: 'Bring it to Allah first. He knows how it ends.',
    ayahs: [[13, 28, 28], [65, 3, 3], [9, 51, 51], [94, 5, 6]],
    duas: ['152', '435', '453', '154'],
    deeds: [
      { title: 'Say SubhanAllahi wa bihamdih a hundred times', hadith: 'b6405', go: '/tasbih' },
      { title: 'Do the one thing about it that you can do today', hadith: 'm2664' },
      { title: 'Pray two rak\'ahs and tell Allah about it in sujud', hadith: 'm482' },
    ],
  },
  {
    id: 'sad', title: 'Sad or down', intro: 'Sadness is not weak faith. Prophets wept too.',
    ayahs: [[12, 86, 86], [93, 3, 5], [2, 153, 153], [94, 5, 6]],
    duas: ['151', '452', '152'],
    deeds: [
      { title: 'Smile at someone, even if it is hard today', hadith: 't1956' },
      { title: 'Call someone in your family', hadith: 'b5986' },
      { title: 'Lift your hands and ask in your own words', hadith: 'd1488' },
    ],
    care: 'self',
  },
  {
    id: 'grieving', title: 'Grieving', intro: 'May Allah have mercy on the one you miss, and be gentle with you.',
    ayahs: [[2, 155, 157], [89, 27, 30], [39, 10, 10]],
    duas: ['182', '452', '151'],
    deeds: [
      { title: 'Make dua for the one you lost', hadith: 'm1631' },
      { title: 'Share with someone a good thing you learned from them', hadith: 'm1893' },
      { title: 'Be with someone who misses them too', hadith: 'b6011' },
    ],
    care: 'self',
  },
  {
    id: 'grateful', title: 'Grateful', intro: 'Alhamdulillah. Thanking Allah is worship.',
    ayahs: [[14, 7, 7], [16, 18, 18], [2, 152, 152], [55, 13, 13]],
    duas: ['430', '254', '303'],
    deeds: [
      { title: 'Thank the person who was part of it', hadith: 't1954' },
      { title: 'Share your food with someone', hadith: 'b5392' },
      { title: 'Give something small, in secret', hadith: 'b660' },
    ],
  },
  {
    id: 'happy', title: 'Happy', intro: 'Enjoy it. Joy is a gift from Allah too.',
    ayahs: [[10, 58, 58], [93, 11, 11], [16, 53, 53]],
    duas: ['254', '457', '430'],
    deeds: [
      { title: 'Pass your joy on to someone with a cheerful face', hadith: 'm2626' },
      { title: 'Give a small gift', hadith: 'b2566' },
      { title: 'Say alhamdulillah for the little things', hadith: 'm2734' },
    ],
  },
  {
    id: 'angry', title: 'Angry', intro: 'Stop for a breath. Say nothing yet.',
    ayahs: [[3, 134, 134], [41, 34, 34], [42, 43, 43]],
    duas: ['227', '466', '467'],
    deeds: [
      { title: 'Stay silent until it has passed', hadith: 'b6018' },
      { title: 'Hold back once more than you think you can', hadith: 'b6114' },
      { title: 'Let the argument go, even if you are right', hadith: 'd4800' },
    ],
  },
  {
    id: 'guilty', title: 'Guilty', intro: 'That it hurts is a good sign. The way back is open.',
    ayahs: [[39, 53, 53], [4, 110, 110], [3, 135, 135], [11, 114, 114]],
    duas: ['407', '412', '291', '480'],
    deeds: [
      { title: 'Do one good deed right now', hadith: 't1987' },
      { title: 'Ask Allah to forgive you, and believe that He can', hadith: 'm2577a' },
      { title: 'If you hurt someone, put it right today', hadith: 'b2449' },
    ],
  },
  {
    id: 'afraid', title: 'Afraid', intro: 'You are not facing it alone.',
    ayahs: [[20, 46, 46], [3, 173, 173], [9, 51, 51], [41, 30, 30]],
    duas: ['434', '153', '161', '454'],
    deeds: [
      { title: 'Ask Allah for help before anyone else', hadith: 't2516' },
      { title: 'Recite the last two ayahs of Al-Baqarah tonight', hadith: 'b5009', go: '/reader?s=2&a=285' },
      { title: 'Pray the next prayer as soon as its time begins', hadith: 'b527' },
    ],
    care: 'safe',
  },
  {
    id: 'lonely', title: 'Lonely', intro: 'Allah is near, and He hears you now.',
    ayahs: [[2, 186, 186], [50, 16, 16], [93, 3, 5]],
    duas: ['420', '154', '404'],
    deeds: [
      { title: 'Greet someone first today', hadith: 'b12' },
      { title: 'Pray one prayer at the mosque', hadith: 'b645', go: 'maps:mosque' },
      { title: 'Remember Allah quietly for a few minutes', hadith: 'b7405', go: '/tasbih' },
    ],
    care: 'self',
  },
  {
    id: 'hopeless', title: 'Without hope', intro: 'The mercy of Allah is larger than this day.',
    ayahs: [[39, 53, 53], [94, 5, 6], [93, 3, 5], [2, 186, 186]],
    duas: ['154', '155', '433'],
    deeds: [
      { title: 'Tell one person how you really are', hadith: 'b481' },
      { title: 'Do one small good thing, and let it be enough for today', hadith: 'b6464' },
      { title: 'Keep asking Allah, even with few words', hadith: 't3540' },
    ],
    care: 'self',
  },
  {
    id: 'tired', title: 'Overwhelmed', intro: 'You do not have to carry everything at once.',
    ayahs: [[94, 5, 8], [2, 286, 286], [2, 153, 153]],
    duas: ['169', '429', '154'],
    deeds: [
      { title: 'Choose one thing, and leave the rest for tomorrow', hadith: 'b43' },
      { title: 'Ask someone to help you', hadith: 'm2699' },
      { title: 'Rest. Your religion is meant to be easy', hadith: 'b39' },
    ],
    care: 'self',
  },
  {
    id: 'unsure', title: 'Unsure what to do', intro: 'Ask the One who knows what you cannot see.',
    ayahs: [[3, 159, 159], [64, 11, 11], [65, 3, 3]],
    duas: ['80', '465', '403'],
    deeds: [
      { title: 'Pray istikhara', hadith: 'd1479', go: '/dua/26' },
      { title: 'Ask someone you trust for honest advice', hadith: 'm2162' },
      { title: 'Leave what troubles your heart', hadith: 'm2553' },
    ],
  },
  {
    id: 'nervous', title: 'Nervous', intro: 'Musa, peace be upon him, was nervous too, and asked Allah for words.',
    ayahs: [[20, 25, 28], [3, 160, 160], [33, 3, 3]],
    duas: ['429', '169', '434'],
    deeds: [
      { title: 'Prepare one part of it as well as you can', hadith: 'm1955' },
      { title: 'Make your intention for Allah', hadith: 'b1' },
      { title: 'Make it easier for someone else today', hadith: 'm2699' },
    ],
  },
  {
    id: 'hurt', title: 'Hurt by someone', intro: 'Allah saw it. Nothing is lost with Him.',
    ayahs: [[15, 97, 99], [42, 43, 43], [24, 22, 22]],
    duas: ['434', '468', '437'],
    deeds: [
      { title: 'Forgive, if you can', hadith: 'm2588' },
      { title: 'If it is safe, be the one who greets first', hadith: 'b6077' },
      { title: 'Do not pay it back', hadith: 'b3560' },
    ],
    care: 'safe',
  },
  {
    id: 'jealous', title: 'Jealous', intro: 'What Allah wrote for you will not miss you.',
    ayahs: [[4, 32, 32], [20, 131, 131], [113, 1, 5]],
    duas: ['413', '466', '479'],
    deeds: [
      { title: 'Ask Allah to bless what they have', hadith: 'm2732' },
      { title: 'Count three things you would not want to lose', hadith: 'm2963' },
      { title: 'Say something good about them', hadith: 'b6064' },
    ],
  },
  {
    id: 'far', title: 'Far from Allah', intro: 'That you miss Him is already a step towards Him.',
    ayahs: [[2, 186, 186], [57, 16, 16], [29, 69, 69]],
    duas: ['461', '422', '462'],
    deeds: [
      { title: 'Begin with the next prayer, only that one', hadith: 'b6502' },
      { title: 'Read one page of the Quran', hadith: 't2910', go: '/quran' },
      { title: 'Choose something small and keep to it', hadith: 'b6464' },
    ],
  },
  {
    id: 'ill', title: 'Ill or in pain', intro: 'May Allah heal you and make it light for you.',
    ayahs: [[26, 80, 80], [21, 83, 84], [17, 82, 82]],
    duas: ['484', '433'],
    deeds: [
      { title: 'Take your medicine, and see a doctor if you need one', hadith: 'b5678' },
      { title: 'Remember that what you cannot do now still counts', hadith: 'b2996' },
      { title: 'Be patient with your body today', hadith: 'b5641' },
    ],
  },
  {
    id: 'money', title: 'Worried about money', intro: 'The One who provides has not forgotten you.',
    ayahs: [[11, 6, 6], [65, 3, 3], [51, 22, 22], [34, 39, 39]],
    duas: ['166', '404', '152'],
    deeds: [
      { title: 'Take one step towards honest work', hadith: 'b1470' },
      { title: 'Give a little, even the worth of a date', hadith: 'b1410' },
      { title: 'Keep up the ties with your family', hadith: 'b5986' },
    ],
  },
  {
    id: 'waiting', title: 'Waiting for an answer', intro: 'No dua is lost, even when the answer takes time.',
    ayahs: [[2, 186, 186], [2, 153, 153], [93, 3, 5]],
    duas: ['404', '403', '423'],
    deeds: [
      { title: 'Ask again, and do not lose patience', hadith: 'b6340' },
      { title: 'Get up in the last third of the night to ask', hadith: 'b1145' },
      { title: 'Ask for someone else the same thing you ask for', hadith: 'm2732' },
    ],
  },
];

export const feelingById = (id: string) => FEELINGS.find((f) => f.id === id);
/** One of each for this turn. The lists have different lengths, so the same three rarely come together twice. */
export const momentOf = (f: Feeling, turn: number) => ({ ayah: f.ayahs[turn % f.ayahs.length], dua: f.duas[turn % f.duas.length], deed: f.deeds[turn % f.deeds.length] });
/** The turn of a day, so that whoever comes back tomorrow finds something else. */
export const turnOn = (key: string) => Math.floor(Date.parse(key) / 86_400_000);
