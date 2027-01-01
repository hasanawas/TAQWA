// What the kids section teaches: the letters, stories from the Quran, short surahs, first duas, good deeds and a quiz.
// The stories are told in our own simple words, from the ayahs and hadith named on each page. Prophets are never drawn.
import type { Scene } from './kid-scenes.ts';

export type Letter = {
  ar: string;
  /** Its name, in Arabic and in Latin letters. */
  called: string;
  latin: string;
  /** A word of the Quran that begins with it: surah, ayah, and which word of the ayah. */
  word: [s: number, a: number, w: number];
  /** That word as the Quran writes it, and what it means. */
  quran: string;
  en: string;
};
export const LETTERS: Letter[] = [
  { ar: 'ا', called: 'ألف', latin: 'Alif', word: [112, 1, 4], quran: 'أَحَدٌ', en: 'One' },
  { ar: 'ب', called: 'باء', latin: 'Ba', word: [3, 96, 3], quran: 'بَيْتٍ', en: 'House' },
  { ar: 'ت', called: 'تاء', latin: 'Ta', word: [3, 59, 10], quran: 'تُرَابٍ', en: 'Earth, soil' },
  { ar: 'ث', called: 'ثاء', latin: 'Tha', word: [2, 25, 17], quran: 'ثَمَرَةٍ', en: 'Fruit' },
  { ar: 'ج', called: 'جيم', latin: 'Jim', word: [11, 43, 4], quran: 'جَبَلٍ', en: 'Mountain' },
  { ar: 'ح', called: 'حاء', latin: 'Ha', word: [2, 261, 9], quran: 'حَبَّةٍ', en: 'Grain, seed' },
  { ar: 'خ', called: 'خاء', latin: 'Kha', word: [12, 36, 18], quran: 'خُبْزًا', en: 'Bread' },
  { ar: 'د', called: 'دال', latin: 'Dal', word: [12, 19, 6], quran: 'دَلْوَهُۥ', en: 'His bucket' },
  { ar: 'ذ', called: 'ذال', latin: 'Dhal', word: [3, 91, 13], quran: 'ذَهَبًا', en: 'Gold' },
  { ar: 'ر', called: 'راء', latin: 'Ra', word: [10, 22, 19], quran: 'رِيحٌ', en: 'Wind' },
  { ar: 'ز', called: 'زاي', latin: 'Zay', word: [24, 35, 21], quran: 'زَيْتُونَةٍ', en: 'Olive tree' },
  { ar: 'س', called: 'سين', latin: 'Sin', word: [18, 79, 16], quran: 'سَفِينَةٍ', en: 'Ship' },
  { ar: 'ش', called: 'شين', latin: 'Shin', word: [24, 35, 19], quran: 'شَجَرَةٍ', en: 'Tree' },
  { ar: 'ص', called: 'صاد', latin: 'Sad', word: [1, 7, 1], quran: 'صِرَٰطَ', en: 'Path' },
  { ar: 'ض', called: 'ضاد', latin: 'Dad', word: [51, 24, 4], quran: 'ضَيْفِ', en: 'Guests' },
  { ar: 'ط', called: 'طاء', latin: 'Ta (heavy)', word: [56, 21, 2], quran: 'طَيْرٍ', en: 'Birds' },
  { ar: 'ظ', called: 'ظاء', latin: 'Dha (heavy)', word: [4, 57, 19], quran: 'ظِلًّا', en: 'Shade' },
  { ar: 'ع', called: 'عين', latin: "'Ayn", word: [47, 15, 25], quran: 'عَسَلٍ', en: 'Honey' },
  { ar: 'غ', called: 'غين', latin: 'Ghayn', word: [5, 31, 3], quran: 'غُرَابًا', en: 'Crow' },
  { ar: 'ف', called: 'فاء', latin: 'Fa', word: [36, 57, 3], quran: 'فَـٰكِهَةٌ', en: 'Fruits' },
  { ar: 'ق', called: 'قاف', latin: 'Qaf', word: [50, 37, 8], quran: 'قَلْبٌ', en: 'Heart' },
  { ar: 'ك', called: 'كاف', latin: 'Kaf', word: [12, 4, 10], quran: 'كَوْكَبًا', en: 'Star' },
  { ar: 'ل', called: 'لام', latin: 'Lam', word: [17, 1, 5], quran: 'لَيْلًا', en: 'Night' },
  { ar: 'م', called: 'ميم', latin: 'Mim', word: [2, 22, 11], quran: 'مَآءً', en: 'Water' },
  { ar: 'ن', called: 'نون', latin: 'Nun', word: [27, 18, 8], quran: 'نَمْلَةٌ', en: 'Ant' },
  { ar: 'ه', called: 'هاء', latin: 'Ha (light)', word: [2, 2, 6], quran: 'هُدًى', en: 'Guidance' },
  { ar: 'و', called: 'واو', latin: 'Waw', word: [55, 37, 5], quran: 'وَرْدَةً', en: 'Rose' },
  { ar: 'ي', called: 'ياء', latin: 'Ya', word: [1, 4, 2], quran: 'يَوْمِ', en: 'Day' },
];
/** These never join the letter after them. */
const ALONE = 'ادذرزو';
export type Form = { ar: string; at: 'alone' | 'begin' | 'middle' | 'end' };
/** How a letter looks in a word. The line beside it shows where it joins. */
export const formsOf = ({ ar }: Letter): Form[] =>
  ALONE.includes(ar)
    ? [{ ar, at: 'alone' }, { ar: `ـ${ar}`, at: 'end' }]
    : [{ ar, at: 'alone' }, { ar: `${ar}ـ`, at: 'begin' }, { ar: `ـ${ar}ـ`, at: 'middle' }, { ar: `ـ${ar}`, at: 'end' }];

export type StoryPage = { scene: Scene; text: string; src: string };
export type Story = { id: string; title: string; about: string; pages: StoryPage[]; lesson: string };
export const STORIES: Story[] = [
  {
    id: 'adam', title: 'Adam', about: 'The first man',
    pages: [
      { scene: 'sky', text: 'Before there were any people, Allah told the angels that He would put someone new on the earth.', src: 'Quran 2:30' },
      { scene: 'hills', text: 'Allah made Adam from clay, and He taught him the names of all things.', src: 'Quran 15:26 and 2:31' },
      { scene: 'sky', text: 'Allah told the angels to bow to Adam. They all did. Only Iblis was too proud and said no.', src: 'Quran 2:34' },
      { scene: 'tree', text: 'Adam and his wife lived in Paradise. They could eat whatever they liked. Only one tree they had to leave alone.', src: 'Quran 2:35' },
      { scene: 'tree', text: 'Iblis tricked them, and they ate from it. They were very sorry. They said: Our Lord, we have done wrong. Forgive us.', src: 'Quran 7:20-23' },
      { scene: 'hills', text: 'Allah forgave Adam. And He gave people the earth to live on.', src: 'Quran 2:36-37' },
    ],
    lesson: 'Everyone makes mistakes. Say sorry to Allah, for He loves to forgive.',
  },
  {
    id: 'nuh', title: 'Nuh', about: 'The ship and the flood',
    pages: [
      { scene: 'sky', text: 'Nuh asked his people to worship only Allah. He asked them by day and by night, for hundreds of years.', src: 'Quran 71:5 and 29:14' },
      { scene: 'hills', text: 'Most of them put their fingers in their ears. Only a few believed him.', src: 'Quran 71:7 and 11:40' },
      { scene: 'shipyard', text: 'Allah told Nuh to build a ship. People walked by and laughed at him. But he went on building.', src: 'Quran 11:37-38' },
      { scene: 'shipyard', text: 'When it was ready, he took the believers on board, and two of every kind of animal.', src: 'Quran 11:40' },
      { scene: 'flood', text: 'Rain poured from the sky, and water came out of the earth. The ship sailed through waves as high as mountains.', src: 'Quran 54:11-12 and 11:42' },
      { scene: 'landed', text: 'Then Allah told the sky to stop and the earth to drink its water. The ship came to rest on a mountain, and everyone on it was safe.', src: 'Quran 11:44 and 29:15' },
    ],
    lesson: 'Do what is right, even when others laugh at you.',
  },
  {
    id: 'ibrahim', title: 'Ibrahim', about: 'The stars and the fire',
    pages: [
      { scene: 'hills', text: 'The people of Ibrahim prayed to statues that they had made with their own hands.', src: 'Quran 37:95' },
      { scene: 'sky', text: 'One night he showed them a bright star. But the star went down. The moon went down, and even the big sun went down.', src: 'Quran 6:76-78' },
      { scene: 'sunrise', text: 'I do not worship things that go away, he said. I worship the One who made the heavens and the earth.', src: 'Quran 6:76-79' },
      { scene: 'temple', text: 'When the people were gone, he broke the statues, all but the biggest one. Ask them who did it, he said, if they can speak.', src: 'Quran 21:57-63' },
      { scene: 'fire', text: 'The people were angry and threw him into a great fire.', src: 'Quran 21:68 and 37:97' },
      { scene: 'garden', text: 'But Allah said: Fire, be cool and safe for Ibrahim. And the fire did not hurt him.', src: 'Quran 21:69' },
    ],
    lesson: 'Allah can do everything. Trust in Him.',
  },
  {
    id: 'hajar', title: 'Hajar and Ismail', about: 'Water in the desert',
    pages: [
      { scene: 'desert', text: 'Ibrahim brought Hajar and their baby Ismail to a valley where nothing grew. He left them some dates and some water.', src: 'Quran 14:37, Sahih al-Bukhari 3364' },
      { scene: 'desert', text: 'Did Allah tell you to do this? asked Hajar. Yes, he said. Then He will not let us be lost, she said.', src: 'Sahih al-Bukhari 3364' },
      { scene: 'desert', text: 'Soon the water was gone, and the baby was thirsty. Hajar ran from the hill of Safa to the hill of Marwah to look for help. She did it seven times.', src: 'Sahih al-Bukhari 3364' },
      { scene: 'spring', text: 'Then an angel came, and water flowed out of the ground. This is Zamzam. People still drink from it today.', src: 'Sahih al-Bukhari 3364' },
      { scene: 'kaaba', text: 'When Ismail was grown up, he and his father built the Kaaba there, the house where Allah is worshipped.', src: 'Quran 2:127, Sahih al-Bukhari 3364' },
    ],
    lesson: 'Do your best, and trust that Allah will help you.',
  },
  {
    id: 'yusuf', title: 'Yusuf', about: 'The boy in the well',
    pages: [
      { scene: 'sky', text: 'Yusuf had a dream. Eleven stars, the sun and the moon were bowing to him. Do not tell your brothers, said his father Yaqub.', src: 'Quran 12:4-5' },
      { scene: 'well', text: 'His brothers were jealous of him. They took him away and put him in a deep well.', src: 'Quran 12:8-15' },
      { scene: 'well', text: 'Travellers came to get water. They let down a bucket, and up came a boy! They took him far away, to Egypt.', src: 'Quran 12:19-21' },
      { scene: 'night', text: 'Hard years came. He was even in prison, though he had done nothing wrong. But Yusuf stayed close to Allah.', src: 'Quran 12:33-37' },
      { scene: 'grain', text: 'Then the king trusted him with all the food of the land. Yusuf saved up grain, so that there was enough in the hungry years.', src: 'Quran 12:47-56' },
      { scene: 'sunrise', text: 'One day his brothers stood before him and were sorry. Yusuf forgave them, and the whole family was together again.', src: 'Quran 12:91-100' },
    ],
    lesson: 'Be patient, and forgive those who hurt you.',
  },
  {
    id: 'musa', title: 'Musa', about: 'The river and the sea',
    pages: [
      { scene: 'river', text: 'In Egypt there was a cruel king, Firawn. Baby boys were not safe from him.', src: 'Quran 28:4' },
      { scene: 'basket', text: 'Allah told the mother of Musa to lay him in a chest and let the river carry him. Do not be afraid, We will bring him back to you.', src: 'Quran 20:38-39 and 28:7' },
      { scene: 'basket', text: 'The family of Firawn found him, and the king\'s wife wanted to keep him. But the baby would not drink from anyone.', src: 'Quran 28:8-12' },
      { scene: 'river', text: 'His sister had followed him. I know someone who can feed him, she said. So Musa came back to his own mother!', src: 'Quran 28:11-13' },
      { scene: 'seaside', text: 'When he was grown up, Allah sent him to Firawn to set his people free. Firawn chased them, all the way to the sea.', src: 'Quran 20:47 and 26:60-61' },
      { scene: 'parted', text: 'My Lord is with me, said Musa. He struck the sea with his staff, and it opened! They walked through, and all of them were saved.', src: 'Quran 26:62-65' },
    ],
    lesson: 'When you are afraid, remember that Allah is with you.',
  },
  {
    id: 'yunus', title: 'Yunus', about: 'Inside the big fish',
    pages: [
      { scene: 'hills', text: 'Allah sent Yunus to a big city. But the people did not listen, so he went away, angry, before Allah had told him to.', src: 'Quran 21:87 and 37:147' },
      { scene: 'flood', text: 'He went on a full ship. The people on it drew lots, and Yunus had to go into the sea.', src: 'Quran 37:140-141' },
      { scene: 'fish', text: 'A big fish swallowed him! It was dark, darker than the night.', src: 'Quran 37:142 and 21:87' },
      { scene: 'fish', text: 'In the dark Yunus called out: There is no god but You. Glory be to You! I have done wrong.', src: 'Quran 21:87' },
      { scene: 'vine', text: 'Allah heard him. He came out onto the shore, weak and ill, and Allah let a plant grow over him.', src: 'Quran 21:88 and 37:145-146' },
      { scene: 'sunrise', text: 'Then he went back to his people. There were more than a hundred thousand of them, and they believed!', src: 'Quran 37:147-148' },
    ],
    lesson: 'Wherever you are, Allah hears you.',
  },
  {
    id: 'sulayman', title: 'Sulayman', about: 'The ant that spoke',
    pages: [
      { scene: 'garden', text: 'Allah gave Sulayman a great kingdom. He even understood what the birds say.', src: 'Quran 27:16' },
      { scene: 'hills', text: 'One day he travelled with a very big army. They came to a valley full of ants.', src: 'Quran 27:17-18' },
      { scene: 'ants', text: 'Ants, go into your homes! called one ant. Or Sulayman and his army may step on you and not even notice.', src: 'Quran 27:18' },
      { scene: 'ants', text: 'Sulayman heard the little ant, and he smiled.', src: 'Quran 27:19' },
      { scene: 'garden', text: 'My Lord, he said, help me to be thankful for all that You gave me and my parents, and to do good.', src: 'Quran 27:19' },
    ],
    lesson: 'Be careful with small creatures, and thank Allah for what you have.',
  },
  {
    id: 'maryam', title: 'Maryam and Isa', about: 'The baby who spoke',
    pages: [
      { scene: 'lamp', text: 'Maryam loved to worship Allah. Each time Zakariya came to see her, she already had food. It is from Allah, she said.', src: 'Quran 3:37' },
      { scene: 'night', text: 'One day an angel told her that she would have a baby boy, without a father. That is easy for Allah.', src: 'Quran 19:17-21' },
      { scene: 'palm', text: 'The baby was born beside a palm tree. Allah gave Maryam a stream to drink from, and sweet fresh dates.', src: 'Quran 19:23-26' },
      { scene: 'hills', text: 'People asked her many questions. She only pointed to the baby. And little Isa spoke! I am the servant of Allah, he said. He has made me a prophet.', src: 'Quran 19:27-30' },
      { scene: 'sunrise', text: 'Isa was good to his mother. And when he grew up, he healed people who were ill, because Allah let him.', src: 'Quran 19:32 and 3:49' },
    ],
    lesson: 'Be good to your mother.',
  },
  {
    id: 'muhammad', title: 'Muhammad ﷺ', about: 'The last prophet',
    pages: [
      { scene: 'desert', text: 'Muhammad ﷺ was born in Makkah. He was still small when he had no father and no mother any more. Allah took care of him.', src: 'Quran 93:6' },
      { scene: 'cave', text: 'When he was a grown man, he liked to be alone in a cave on a mountain, to worship Allah.', src: 'Sahih al-Bukhari 3' },
      { scene: 'cave', text: 'There the angel Jibril came to him and said: Read! These were the first words of the Quran.', src: 'Quran 96:1-5, Sahih al-Bukhari 3' },
      { scene: 'night', text: 'He called people to Allah, and some of them wanted to hurt him. He hid in a cave with his friend Abu Bakr. Do not be sad, he said. Allah is with us.', src: 'Quran 9:40' },
      { scene: 'mosque', text: 'He loved children. He greeted them with salam, and he carried his little granddaughter Umamah while he prayed.', src: 'Sahih al-Bukhari 6247 and 516' },
      { scene: 'sunrise', text: 'Allah sent him as a mercy to all the worlds.', src: 'Quran 21:107' },
    ],
    lesson: 'When you hear his name, say: peace and blessings of Allah be upon him.',
  },
];

/** Short surahs, in the order in which they are usually learned. Each one stands on a single page of the mushaf. */
export const KID_SURAHS = [1, 112, 113, 114, 108, 103, 110, 111, 109, 106, 105, 107];

/** First duas, by topic and dua of the library. */
export const KID_DUAS: { topic: number; ids: string[] }[] = [
  { topic: 70, ids: ['208', '209'] }, { topic: 71, ids: ['212'] }, { topic: 29, ids: ['135'] }, { topic: 1, ids: ['1'] },
  { topic: 78, ids: ['220', '221', '222'] }, { topic: 88, ids: ['232'] }, { topic: 204, ids: ['414'] }, { topic: 207, ids: ['428'] },
  { topic: 10, ids: ['16'] }, { topic: 6, ids: ['10'] }, { topic: 65, ids: ['202'] }, { topic: 83, ids: ['227'] },
];

export const DEEDS = [
  { id: 'prayer', icon: 'mosque', label: 'I prayed' },
  { id: 'quran', icon: 'book-open-text', label: 'I read or heard Quran' },
  { id: 'bismillah', icon: 'bowl-food', label: 'Bismillah before food' },
  { id: 'help', icon: 'broom', label: 'I helped at home' },
  { id: 'kind', icon: 'heart', label: 'I was kind' },
  { id: 'truth', icon: 'seal-check', label: 'I told the truth' },
  { id: 'salam', icon: 'hand-waving', label: 'I said salam' },
  { id: 'dua', icon: 'hands', label: 'I made a dua' },
] as const;

/** The first answer is the right one. They are mixed when they are shown. */
export type Question = { text: string; options: { label: string }[]; note: string; src?: string };
export const QUESTIONS: Question[] = [
    { text: 'Who made the sun, the moon and you?', options: [{ label: 'Allah' }, { label: 'The angels' }, { label: 'Nobody' }], note: 'Allah made everything.', src: 'Quran 39:62' },
    { text: 'How many times a day do we pray?', options: [{ label: 'Five' }, { label: 'Two' }, { label: 'Ten' }], note: 'Fajr, Dhuhr, Asr, Maghrib and Isha.', src: 'Sahih al-Bukhari 46' },
    { text: 'Which way do we turn when we pray?', options: [{ label: 'To the Kaaba' }, { label: 'To the sun' }, { label: 'To the sea' }], note: 'The Kaaba is in Makkah. This direction is called the qibla.', src: 'Quran 2:144' },
    { text: 'What do we do before we pray?', options: [{ label: 'Wudu' }, { label: 'Sleep' }, { label: 'Run' }], note: 'We wash our face, our arms and our feet, and wipe our head.', src: 'Quran 5:6' },
    { text: 'What do we say before we eat?', options: [{ label: 'Bismillah' }, { label: 'Salam' }, { label: 'Ameen' }], note: 'It means: in the name of Allah.', src: 'Sahih al-Bukhari 5376' },
    { text: 'What do you say when you sneeze?', options: [{ label: 'Alhamdulillah' }, { label: 'Bismillah' }, { label: 'Allahu akbar' }], note: 'It means: all praise is for Allah.', src: 'Sahih al-Bukhari 6224' },
    { text: 'In which month do Muslims fast?', options: [{ label: 'Ramadan' }, { label: 'Shawwal' }, { label: 'Muharram' }], note: 'The Quran came down in Ramadan.', src: 'Quran 2:185' },
    { text: 'What is the first surah of the Quran?', options: [{ label: 'Al-Fatihah' }, { label: 'Al-Ikhlas' }, { label: 'An-Nas' }], note: 'Its name means: the opening. We read it in every prayer.', src: 'Sahih al-Bukhari 756' },
    { text: 'Which prophet built a big ship?', options: [{ label: 'Nuh' }, { label: 'Musa' }, { label: 'Yusuf' }], note: 'He went on building, even when people laughed at him.', src: 'Quran 11:37-38' },
    { text: 'Who was inside the big fish?', options: [{ label: 'Yunus' }, { label: 'Adam' }, { label: 'Ibrahim' }], note: 'He called out to Allah, and Allah heard him.', src: 'Quran 37:142 and 21:87' },
    { text: 'Which prophet was put in a well?', options: [{ label: 'Yusuf' }, { label: 'Nuh' }, { label: 'Isa' }], note: 'And later he forgave his brothers.', src: 'Quran 12:15' },
    { text: 'For whom did the sea open?', options: [{ label: 'Musa' }, { label: 'Yunus' }, { label: 'Sulayman' }], note: 'Allah saved him and everyone with him.', src: 'Quran 26:63-65' },
    { text: 'Who understood what the ant said?', options: [{ label: 'Sulayman' }, { label: 'Adam' }, { label: 'Musa' }], note: 'He smiled and thanked Allah.', src: 'Quran 27:18-19' },
    { text: 'Who is the last prophet?', options: [{ label: 'Muhammad ﷺ' }, { label: 'Ibrahim' }, { label: 'Isa' }], note: 'After his name we say: peace and blessings of Allah be upon him.', src: 'Quran 33:40' },
    { text: 'Who brought the Quran to the Prophet ﷺ?', options: [{ label: 'The angel Jibril' }, { label: 'A bird' }, { label: 'A king' }], note: 'The first word was: Read!', src: 'Quran 2:97, Sahih al-Bukhari 3' },
    { text: 'Who did the Prophet ﷺ say deserves your kindness most?', options: [{ label: 'Your mother' }, { label: 'Your neighbour' }, { label: 'Your teacher' }], note: 'He said it three times, and then: your father.', src: 'Sahih al-Bukhari 5971' },
    { text: 'What did the Prophet ﷺ say is charity too?', options: [{ label: 'Smiling' }, { label: 'Frowning' }, { label: 'Sleeping long' }], note: 'When you smile at someone, it is a gift.', src: 'Jami at-Tirmidhi 1956' },
    { text: 'How many surahs are in the Quran?', options: [{ label: '114' }, { label: '30' }, { label: '99' }], note: 'The longest is Al-Baqarah. The shortest is Al-Kawthar.' },
];
export const QUIZ = 5;
