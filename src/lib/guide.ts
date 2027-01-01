// The guide: how to wash, pray and fast, step by step. Written in our own words from
// the hadith named with each step. Where the schools of law differ, it says so and takes no side.
import type { Picture } from './figures.ts';
import type { Prayer } from './prayer.ts';
import type { Rounds } from './rounds.ts';

export type Step = {
  title: string;
  text: string;
  picture: Picture;
  /** What is said: numbers are from the dua library, names from src/data/guide.json. */
  say?: string[];
  src?: string;
  /** Its seven rounds can be counted on a page of their own. */
  rounds?: Rounds;
};
export type Line = { title: string; text?: string; src?: string; /** A page of the app about this, or "maps:" and what to look for nearby. */ go?: string; say?: string[] };
export type Part = {
  title: string;
  intro?: string;
  src?: string;
  steps?: Step[];
  lines?: Line[];
  /** Lines counted 1, 2, 3. */
  counted?: boolean;
};
export type GuideId =
  | 'basics' | 'wudu' | 'ghusl' | 'tayammum' | 'prayer' | 'rakahs' | 'voluntary' | 'jumuah' | 'mistakes' | 'travel' | 'ill' | 'eid' | 'janazah' | 'fasting' | 'umrah' | 'hajj';
export type Guide = {
  id: GuideId;
  title: string;
  /** One line for the list of all pages. */
  about: string;
  picture: Picture;
  intro: string;
  src?: string;
  /** Can also be followed one step at a time, on the whole screen. */
  walk?: boolean;
  parts: Part[];
  /** Where the schools of law differ. */
  differ?: string[];
  see?: { title: string; go: string }[];
};

/** Obligatory rak'ahs. */
export const FARD: Record<Prayer, number> = { fajr: 2, dhuhr: 4, asr: 4, maghrib: 3, isha: 4 };
/** Prayers in which the first two rak'ahs are recited aloud. */
export const ALOUD: readonly Prayer[] = ['fajr', 'maghrib', 'isha'];

// ------------------------------------------------------------ The prayer, position by position
const M = {
  takbir: { title: 'Begin', text: 'Stand facing the Qibla. Raise both hands to your shoulders or ears and say:', picture: 'takbir', say: ['takbir'], src: 'Sahih al-Bukhari 735, Sahih Muslim 391' },
  opening: { title: 'Opening words', text: 'Place your right hand over your left and look down at the place of your sujud. Say quietly, only at the start of the prayer:', picture: 'folded', say: ['26'], src: 'Sahih Muslim 401' },
  fatihah: { title: 'Al-Fatihah', text: "Seek refuge in Allah quietly, then recite Al-Fatihah. It belongs in every rak'ah.", picture: 'folded', say: ['refuge', 'fatihah', 'amin'], src: 'Sahih al-Bukhari 756 and 780' },
  surah: { title: 'More from the Quran', text: "In the first two rak'ahs, add a surah or some ayahs you know. For example:", picture: 'folded', say: ['ikhlas'], src: 'Sahih al-Bukhari 776' },
  ruku: { title: 'Ruku', text: 'Say “Allahu akbar” and bow. Hold your knees and keep your back straight. Then say three times:', picture: 'ruku', say: ['32'], src: 'Sahih al-Bukhari 828' },
  rise: { title: 'Stand up straight', text: 'Say the first words while you rise and the others once you stand:', picture: 'stand', say: ['37', 'hamd'], src: 'Sahih al-Bukhari 789' },
  sujud: { title: 'Sujud', text: 'Say “Allahu akbar” and go down. Your forehead and nose, both hands, both knees and the toes of both feet touch the ground. Keep your elbows off it. Say three times:', picture: 'sujud', say: ['40'], src: 'Sahih al-Bukhari 812 and 822' },
  sit: { title: 'Sit for a moment', text: 'Say “Allahu akbar” and sit on your left foot, with the right foot upright and your hands on your thighs. Say:', picture: 'sitting', say: ['47'], src: 'Sahih al-Bukhari 828' },
  again: { title: 'Sujud again', text: 'Say “Allahu akbar” and go down once more. Say three times:', picture: 'sujud', say: ['40'], src: 'Sahih al-Bukhari 757' },
  first: { title: "Sitting after two rak'ahs", text: 'Say “Allahu akbar” and sit. Point with your right index finger while you say:', picture: 'pointing', say: ['51'], src: 'Sahih Muslim 579 and 580' },
  last: { title: 'The last sitting', text: 'Say “Allahu akbar” and sit. Point with your right index finger while you say:', picture: 'pointing', say: ['51'], src: 'Sahih Muslim 579 and 580' },
  salawat: { title: 'Salawat', text: 'Go on sitting, and send salawat on the Prophet ﷺ:', picture: 'pointing', say: ['52'], src: 'Sahih al-Bukhari 3370' },
  asking: { title: 'Ask Allah', text: 'Ask for protection from these four things, and then for anything good you like:', picture: 'pointing', say: ['54'], src: 'Sahih Muslim 588, Sahih al-Bukhari 835' },
  right: { title: 'Salam to the right', text: 'Turn your head to the right and say:', picture: 'salam-right', say: ['salam'], src: 'Sahih Muslim 582' },
  left: { title: 'Salam to the left', text: 'Turn your head to the left and say it again. With this your prayer is complete.', picture: 'salam-left', say: ['salam'], src: 'Sahih Muslim 582' },
} satisfies Record<string, Step>;

export type Move = Step & {
  rakah: number;
  /** Only for what an imam recites aloud in some prayers. */
  voice?: 'aloud' | 'quiet';
};
/** A whole prayer of two, three or four rak'ahs, one position after the other. */
export function movesOf(rakahs: number, aloud: boolean): Move[] {
  const out: Move[] = [];
  for (let r = 1; r <= rakahs; r++) {
    const voice = aloud && r <= 2 ? 'aloud' : 'quiet';
    const add = (step: Step, more: Partial<Move> = {}) => out.push({ ...step, rakah: r, ...more });
    if (r === 1) {
      add(M.takbir);
      add(M.opening);
      add(M.fatihah, { voice });
    } else {
      add(M.fatihah, { text: r === 3 ? 'Say “Allahu akbar” and stand up. From here on, recite only Al-Fatihah:' : "Say “Allahu akbar” and stand up for the next rak'ah. Recite:", say: ['fatihah', 'amin'], voice });
    }
    // Two short surahs, so that both can be learned.
    if (r <= 2) add(M.surah, { say: [r === 1 ? 'kawthar' : 'ikhlas'], voice });
    for (const step of [M.ruku, M.rise, M.sujud, M.sit, M.again]) add(step);
    if (r === rakahs) for (const step of [M.last, M.salawat, M.asking, M.right, M.left]) add(step);
    else if (r === 2) add(M.first);
  }
  return out;
}

// ------------------------------------------------------------ The pages
const INTENTION = (what: string): Step => ({ title: 'Make up your mind', text: `Know in your heart that ${what}. You do not have to say it out loud. Begin with:`, picture: 'intention', say: ['12'], src: 'Sahih al-Bukhari 1' });

export const GUIDES: Guide[] = [
  {
    id: 'wudu', title: 'Wudu', about: 'Washing before the prayer', picture: 'arms', walk: true,
    intro: 'Allah tells us in the Quran to wash before we pray, and no prayer is accepted without it.', src: 'Quran 5:6, Sahih Muslim 224',
    parts: [
      {
        title: 'Step by step',
        steps: [
          INTENTION('you are making wudu'),
          { title: 'Hands', text: 'Wash both hands up to the wrists, three times, also between the fingers.', picture: 'hands', src: 'Sahih al-Bukhari 159, Abu Dawud 142' },
          { title: 'Mouth', text: 'Take water with your right hand, move it around in your mouth and spit it out. Three times.', picture: 'mouth', src: 'Sahih al-Bukhari 159' },
          { title: 'Nose', text: 'Breathe a little water into your nose and blow it out. Three times. Go gently when you are fasting.', picture: 'nose', src: 'Sahih al-Bukhari 159, Abu Dawud 142' },
          { title: 'Face', text: 'Wash your whole face three times, from the hairline to below the chin and from ear to ear. Run wet fingers through a beard.', picture: 'face', src: 'Quran 5:6, Sahih al-Bukhari 159, Abu Dawud 145' },
          { title: 'Arms', text: 'Wash your right arm three times, from the fingertips up to and including the elbow. Then your left arm.', picture: 'arms', src: 'Quran 5:6, Sahih al-Bukhari 159 and 168' },
          { title: 'Head', text: 'Wipe over your head once with wet hands, from the front to the back and to the front again.', picture: 'head', src: 'Quran 5:6, Sahih al-Bukhari 185' },
          { title: 'Ears', text: 'Wipe once: the inside with your index fingers, the back with your thumbs.', picture: 'ears', src: 'Abu Dawud 135' },
          { title: 'Feet', text: 'Wash your right foot three times up to and including the ankle, also the heel and between the toes. Then your left foot.', picture: 'feet', src: 'Quran 5:6, Sahih al-Bukhari 159 and 165, Abu Dawud 148' },
          { title: 'Say these words', text: 'Your wudu is complete. The Prophet ﷺ taught us to end it like this:', picture: 'asking', say: ['13', '14'] },
        ],
      },
      {
        title: 'What breaks wudu',
        lines: [
          { title: 'Going to the toilet, and passing wind', src: 'Sahih al-Bukhari 135' },
          { title: 'Deep sleep', text: 'Nodding off for a moment while you sit does not break it.', src: 'Abu Dawud 203, Sahih Muslim 376' },
          { title: 'Fainting', text: 'And anything else that takes your mind away for a while.' },
          { title: 'Whatever makes a ghusl necessary', go: '/guide/ghusl' },
          { title: 'Not sure?', text: 'If you only have a doubt, your wudu is still good.', src: 'Sahih al-Bukhari 137' },
        ],
      },
      {
        title: 'Good to know',
        lines: [
          { title: 'Once is enough', text: 'Washing three times is Sunnah. The Prophet ﷺ also did it once, and twice.', src: 'Sahih al-Bukhari 157 and 158' },
          { title: 'Leave no dry spot', text: 'Water has to reach the skin. Take off nail polish, paint or a tight ring first.', src: 'Sahih Muslim 243' },
          { title: 'Use little water', text: 'The Prophet ﷺ made wudu with one mudd, about as much as two cupped hands hold.', src: 'Sahih al-Bukhari 201' },
          { title: 'One wudu for many prayers', text: 'It lasts until something breaks it.', src: 'Sahih Muslim 277' },
          { title: 'Leather socks', text: 'If you had wudu when you put them on, wipe over the top of them instead of washing your feet: for one day and night at home, for three on a journey. Many scholars allow this for thick socks too.', src: 'Sahih al-Bukhari 206, Sahih Muslim 276' },
        ],
      },
    ],
    differ: [
      "Touching the private parts with a bare hand breaks wudu for most scholars, but not for Hanafis (Abu Dawud 181 and 182).",
      "Touching a man or woman outside the close family, or your husband or wife, breaks it for Shafi'is. For Malikis and Hanbalis it does so only with desire, for Hanafis not at all.",
      "Bleeding breaks it for Hanafis when the blood flows, and for Hanbalis when it is a lot. For Malikis and Shafi'is it does not.",
      'Eating camel meat breaks it for Hanbalis (Sahih Muslim 360).',
      'If you do all the steps in this order, without a long pause and rubbing the water over your skin, your wudu is complete in every school.',
    ],
    see: [{ title: 'No water?', go: '/guide/tayammum' }, { title: 'The prayer', go: '/guide/prayer' }],
  },
  {
    id: 'ghusl', title: 'Ghusl', about: 'Washing the whole body', picture: 'pour', walk: true,
    intro: 'After some things you wash your whole body before you pray again. It takes only a few minutes, and a shower is fine.', src: 'Quran 5:6',
    parts: [
      {
        title: 'When you need it',
        lines: [
          { title: 'After intimacy', text: 'Also when no semen came out.', src: 'Sahih al-Bukhari 291' },
          { title: 'After semen has come out with desire', text: 'Also in a dream, for men and women. If you remember a dream but find no trace of it, you do not need a ghusl.', src: 'Sahih al-Bukhari 130' },
          { title: 'When a period ends', text: 'And when the bleeding after giving birth ends.', src: 'Sahih al-Bukhari 320' },
          { title: "It is Sunnah before Jumu'ah", src: 'Sahih al-Bukhari 877' },
          { title: 'When someone becomes a Muslim', src: 'Abu Dawud 355' },
        ],
      },
      {
        title: 'Step by step',
        steps: [
          INTENTION('this is your ghusl'),
          { title: 'Hands and private parts', text: 'Wash your hands. Then wash your private parts and anything on your body that has to come off.', picture: 'hands', src: 'Sahih al-Bukhari 248 and 249' },
          { title: 'Wudu', text: 'Make wudu as you do for the prayer. You can leave your feet for the end.', picture: 'arms', src: 'Sahih al-Bukhari 248 and 249' },
          { title: 'Head', text: 'Pour water over your head three times, and rub it in until the roots of your hair are wet.', picture: 'pour', src: 'Sahih al-Bukhari 248, Sahih Muslim 316' },
          { title: 'Whole body', text: 'Let water run over all of your body, first the right side and then the left. Think of the armpits, the navel and behind the ears.', picture: 'body', src: 'Sahih al-Bukhari 168 and 248' },
        ],
      },
      {
        title: 'Good to know',
        lines: [
          { title: 'What has to be done', text: 'Water must reach all of your body and the skin under your hair. Hanafis and Hanbalis say the same of the mouth and nose. The rest is Sunnah.' },
          { title: 'Braided hair', text: 'A woman can leave her braids closed if the water reaches the roots.', src: 'Sahih Muslim 330' },
          { title: 'It counts as wudu too', text: 'You can pray straight after it, if nothing has broken your wudu.', src: 'Jami at-Tirmidhi 107' },
        ],
      },
      {
        title: 'Until you have washed',
        lines: [
          { title: "Do not pray or go around the Ka'bah", text: 'Most scholars also say not to recite the Quran, touch a mushaf or stay in a mosque.' },
          { title: 'You can still remember Allah and make dua', src: 'Sahih Muslim 373' },
          { title: 'You can begin a fast', text: 'If you wake up in Ramadan and need a ghusl, your fast counts. Wash and pray Fajr.', src: 'Sahih al-Bukhari 1926' },
        ],
      },
    ],
    see: [{ title: 'No water?', go: '/guide/tayammum' }],
  },
  {
    id: 'tayammum', title: 'Tayammum', about: 'When there is no water', picture: 'dust', walk: true,
    intro: 'When there is no water, or water would harm you, clean earth takes the place of wudu and also of ghusl.', src: 'Quran 5:6',
    parts: [
      {
        title: 'When you can use it',
        lines: [
          { title: 'There is no water', text: 'Or only as much as you need for drinking.' },
          { title: 'Water would harm you', text: 'You are ill or wounded, or it is so cold that washing is dangerous.', src: 'Abu Dawud 334' },
        ],
      },
      {
        title: 'Step by step',
        steps: [
          INTENTION('this is your tayammum'),
          { title: 'Touch clean earth', text: 'Put both palms once on soil, sand, stone or dust. Then blow the dust off your hands.', picture: 'dust', src: 'Sahih al-Bukhari 338' },
          { title: 'Face', text: 'Wipe your face once with both hands.', picture: 'dry-face', src: 'Quran 5:6, Sahih al-Bukhari 338' },
          { title: 'Hands', text: 'Wipe your right hand with the left and your left hand with the right, up to the wrists.', picture: 'dry-hands', src: 'Sahih al-Bukhari 338 and 347' },
        ],
      },
      {
        title: 'Good to know',
        lines: [
          { title: 'How long it lasts', text: 'Until something breaks your wudu, or until you can use water again. Then wash.', src: 'Abu Dawud 332' },
          { title: 'You find water after you have prayed', text: 'Your prayer counts.', src: 'Abu Dawud 338' },
        ],
      },
    ],
    differ: [
      "Hanafis and Shafi'is touch the earth a second time and wipe their arms up to the elbows.",
      "Hanafis pray as many prayers with it as they like. In the other schools you do it again for each prayer, after its time has begun.",
    ],
    see: [{ title: 'Wudu', go: '/guide/wudu' }, { title: 'When you are ill', go: '/guide/ill' }],
  },
  {
    id: 'prayer', title: 'The prayer', about: 'Every position and its words', picture: 'sujud', walk: true,
    intro: 'The Prophet ﷺ said: “Pray as you have seen me praying.”', src: 'Sahih al-Bukhari 631',
    parts: [
      {
        title: 'Before you begin',
        lines: [
          { title: 'Its time has come', src: 'Quran 4:103' },
          { title: 'You have wudu', src: 'Sahih Muslim 224', go: '/guide/wudu' },
          { title: 'Your body, clothes and place are clean', src: 'Quran 74:4' },
          { title: 'You are covered', text: 'Men at least from the navel to the knees, and over the shoulders. Women everything but the face and hands.', src: 'Sahih al-Bukhari 359, Abu Dawud 641' },
          { title: 'You face the Qibla', src: 'Quran 2:144', go: '/qibla' },
          { title: 'You know in your heart which prayer it is', src: 'Sahih al-Bukhari 1' },
        ],
      },
      { title: "The first rak'ah", steps: [M.takbir, M.opening, M.fatihah, M.surah, M.ruku, M.rise, M.sujud, M.sit, M.again] },
      {
        title: "The next rak'ahs",
        intro: "Say “Allahu akbar” and stand up. Each rak'ah is like the first, without the opening words. In the third and fourth, recite only Al-Fatihah (Sahih al-Bukhari 776).",
        steps: [{ ...M.first, text: "In a prayer of three or four rak'ahs, sit after the second. Point with your right index finger and say these words. Then stand up and go on." }],
      },
      { title: 'The end', steps: [{ ...M.last, title: 'The last sitting', text: 'After the last rak\'ah, sit and say the same words, “At-tahiyyatu lillah…”. Then send salawat on the Prophet ﷺ:', say: ['52'], src: 'Sahih al-Bukhari 3370' }, M.asking, { ...M.right, title: 'Salam', text: 'Turn your head to the right and say the salam. Then turn it to the left and say it again. Your prayer is complete.' }] },
      {
        title: 'Good to know',
        lines: [
          { title: 'Take your time', text: 'Be still for a moment in every position. The Prophet ﷺ told a man who hurried to go back and pray again.', src: 'Sahih al-Bukhari 757' },
          { title: 'Aloud or quietly', text: "Al-Fatihah and the surah are recited aloud in Fajr and in the first two rak'ahs of Maghrib and Isha, and quietly in the rest. Alone, you can do either.", src: 'Sahih al-Bukhari 772' },
          { title: 'Close to Allah', text: 'You are closest to Him in sujud, so add duas of your own there.', src: 'Sahih Muslim 482' },
          { title: 'You do not know Al-Fatihah yet', text: 'Learn it bit by bit. Until then, say in its place:', say: ['until-then'], src: 'Abu Dawud 832' },
          { title: 'Praying with a small child', text: 'You can hold your child. The Prophet ﷺ carried his granddaughter Umamah while he prayed.', src: 'Sahih al-Bukhari 516' },
          { title: 'Food is ready, or you need the toilet', text: 'See to that first, so that your mind is on the prayer.', src: 'Sahih Muslim 560' },
        ],
      },
      {
        title: 'What ends a prayer',
        intro: 'Then begin it again.',
        lines: [
          { title: 'Losing your wudu', src: 'Sahih al-Bukhari 135' },
          { title: 'Talking on purpose', src: 'Sahih Muslim 537' },
          { title: 'Eating, drinking or laughing out loud' },
          { title: 'Turning your body away from the Qibla' },
        ],
      },
    ],
    differ: [
      'Where the hands are held while standing: on the chest, below it, or below the navel. Many Malikis let them hang at their sides.',
      'Raising the hands: Hanafis and many Malikis only at the start, the others also before and after ruku (Sahih al-Bukhari 735).',
      "“Bismillah” before Al-Fatihah: Shafi'is say it aloud, Hanafis and Hanbalis quietly. Malikis leave it out in obligatory prayers.",
      "“Amin” after an imam who recites aloud: Shafi'is and Hanbalis say it aloud, Hanafis and Malikis quietly.",
      "Behind an imam: Shafi'is recite Al-Fatihah themselves, Hanafis listen in silence, Malikis and Hanbalis recite it when he is quiet.",
      'In the last sitting, many sit on the floor with the left foot under the right leg (Sahih al-Bukhari 828).',
      'Women pray like men. For Hanafis and many others, they fold their hands on the chest, keep their arms close to the body, and sit with both feet to the right.',
      'All of this goes back to the Prophet ﷺ and his Companions. Pray the way you learned it from people of knowledge.',
    ],
    see: [{ title: "How many rak'ahs", go: '/guide/rakahs' }, { title: 'Duas after the prayer', go: '/adhkar/prayer' }, { title: 'Understand every word of it', go: '/words' }, { title: 'More words for each position', go: '/topics/prayer' }, { title: 'You made a mistake?', go: '/guide/mistakes' }],
  },
  {
    id: 'rakahs', title: "How many rak'ahs", about: 'All prayers at a glance', picture: 'folded',
    intro: "A rak'ah is one round of standing, ruku and two sujud. Every window here is one.",
    parts: [],
    see: [{ title: 'The prayer, step by step', go: '/guide/prayer' }, { title: 'Voluntary prayers', go: '/guide/voluntary' }],
  },
  {
    id: 'voluntary', title: 'Voluntary prayers', about: 'Sunnah, Witr, duha and the night', picture: 'asking',
    intro: "Whoever prays twelve rak'ahs of voluntary prayer in a day, Allah builds a house for them in Paradise.", src: 'Sahih Muslim 728',
    parts: [
      {
        title: 'Good to know',
        lines: [
          { title: 'Best at home', text: 'The Prophet ﷺ said that the best prayer is the one at home, apart from the obligatory prayers.', src: 'Sahih al-Bukhari 731' },
          { title: 'When not to pray them', text: 'After the Fajr prayer until the sun has risen well, when the sun is at its highest, and after the Asr prayer until it has set. A missed obligatory prayer is different: pray it as soon as you remember.', src: 'Sahih al-Bukhari 581, Sahih Muslim 831' },
          { title: 'When you enter a mosque', text: "Pray two rak'ahs before you sit down.", src: 'Sahih al-Bukhari 444' },
          { title: 'Before a big decision', text: 'Pray two rak\'ahs and say the dua of istikhara.', src: 'Sahih al-Bukhari 1166', go: '/dua/26' },
          { title: 'Tarawih', text: "In Ramadan, after Isha. People pray eight or twenty rak'ahs, and then Witr.", src: 'Sahih al-Bukhari 37' },
        ],
      },
    ],
    see: [{ title: 'Words for Witr', go: '/dua/33' }, { title: 'All reminders', go: '/reminders' }],
  },
  {
    id: 'jumuah', title: "Jumu'ah", about: 'The Friday prayer', picture: 'stand',
    intro: "On Friday, a talk (khutbah) and two rak'ahs in the mosque take the place of Dhuhr. Allah tells us to leave our work and go.", src: 'Quran 62:9',
    parts: [
      {
        title: 'Who goes',
        lines: [{ title: 'Every adult Muslim man', text: "Unless he is ill or travelling. Women and children may go too, and then it counts as their Dhuhr. Whoever does not go prays Dhuhr as usual.", src: 'Abu Dawud 1067' }],
      },
      {
        title: 'Getting ready',
        lines: [
          { title: 'Take a ghusl', src: 'Sahih al-Bukhari 877', go: '/guide/ghusl' },
          { title: 'Clean your teeth and use perfume', src: 'Sahih al-Bukhari 880 and 883' },
          { title: 'Go early', text: 'The earlier you are there, the greater the reward.', src: 'Sahih al-Bukhari 881' },
        ],
      },
      {
        title: 'In the mosque',
        lines: [
          { title: "Pray two rak'ahs when you come in", text: 'Also when the khutbah has begun. Hanafis and Malikis then sit down and listen.', src: 'Sahih al-Bukhari 930' },
          { title: 'Listen in silence', text: 'While the imam speaks, do not even tell someone else to be quiet.', src: 'Sahih al-Bukhari 934' },
          { title: "Pray two rak'ahs behind the imam", text: 'He recites aloud.' },
          { title: "Afterwards, pray four rak'ahs of Sunnah", text: 'Or two at home.', src: 'Sahih Muslim 881, Sahih al-Bukhari 937' },
        ],
      },
      {
        title: 'If you are late',
        lines: [
          { title: "You were in time for the second rak'ah", text: "After the imam's salam, stand up and pray one more.", src: 'Sahih al-Bukhari 580' },
          { title: 'You came later than that', text: "Pray four rak'ahs, as for Dhuhr. Hanafis pray two if they joined before the salam." },
        ],
      },
      {
        title: 'The rest of Friday',
        lines: [
          { title: 'Send many salawat on the Prophet ﷺ', src: 'Abu Dawud 1047', go: '/dua/108' },
          { title: 'Make dua', text: 'There is an hour on Friday in which Allah gives what is asked. Many look for it in the last hour before Maghrib.', src: 'Sahih al-Bukhari 935, Abu Dawud 1048' },
          { title: 'Read surah Al-Kahf', text: 'Many Muslims do, because of a hadith about the light it brings.', src: 'Reported by al-Hakim and al-Bayhaqi', go: '/reader?s=18&a=1' },
        ],
      },
    ],
    see: [{ title: 'Reminders for Friday', go: '/reminders' }, { title: 'Mosques nearby, in your maps app', go: 'maps:mosque' }],
  },
  {
    id: 'mistakes', title: 'Mistakes and doubts', about: 'Forgotten, unsure or late', picture: 'sitting',
    intro: 'The Prophet ﷺ said: “I am human like you. I forget just as you forget.”', src: 'Sahih al-Bukhari 401',
    parts: [
      {
        title: 'In the prayer',
        lines: [
          { title: "You are not sure how many rak'ahs you prayed", text: 'Go by the smaller number and finish the prayer. Then add two sujud before the salam.', src: 'Sahih Muslim 571' },
          { title: "You forgot to sit after two rak'ahs", text: 'If you are already standing, go on. Add two sujud at the end.', src: 'Sahih al-Bukhari 1224' },
          { title: "You prayed a rak'ah too many", text: 'Add two sujud at the end.', src: 'Sahih al-Bukhari 1226' },
          { title: 'You said the salam too early', text: 'Get up again, pray what is missing, and add two sujud.', src: 'Sahih al-Bukhari 1228' },
          { title: 'You left out a ruku or a sujud', text: "That rak'ah does not count. Pray one more in its place, and add two sujud." },
        ],
      },
      {
        title: 'The two sujud',
        intro: 'At the end of the last sitting, say “Allahu akbar”, make two sujud with a short sitting in between, and say the usual words. Then say the salam. The Prophet ﷺ made them before the salam and also after it, so both are right.',
      },
      {
        title: 'Late or missed',
        lines: [
          { title: 'You slept through a prayer or forgot it', text: 'Pray it as soon as you wake up or remember.', src: 'Sahih al-Bukhari 597' },
          { title: "The jama'ah has already begun", text: "Walk calmly, join the imam in the position he is in, and pray what you missed after his salam. If you still bow together with him, that rak'ah counts.", src: 'Sahih al-Bukhari 636' },
          { title: 'You missed many prayers in your life', text: 'Turn back to Allah, and pray a few of them each day. The prayer log keeps count.', go: '/log' },
        ],
      },
      {
        title: 'Other questions',
        lines: [
          { title: 'You faced the wrong way', text: 'If you did your best to find the Qibla, your prayer counts for most scholars.', src: 'Jami at-Tirmidhi 345' },
          { title: 'Your thoughts wander', text: 'That happens to everyone. Seek refuge in Allah and go on.', src: 'Sahih Muslim 2203', go: '/dua/43' },
          { title: 'Doubts come again and again', text: 'Do not act on them. Finish your prayer as usual, and do not repeat it.' },
        ],
      },
    ],
  },
  {
    id: 'travel', title: 'On a journey', about: 'Shorter prayers and more', picture: 'takbir',
    intro: 'Allah makes the prayer lighter for people who travel.', src: 'Quran 4:101',
    parts: [
      {
        title: 'Shorter prayers',
        lines: [
          { title: 'Pray two instead of four', text: 'Dhuhr, Asr and Isha become two rak\'ahs. Fajr stays two and Maghrib stays three.', src: 'Sahih al-Bukhari 1090 and 1092' },
          { title: 'From when', text: 'When you go about 80 km or further, as soon as you have left your town.', src: 'Sahih al-Bukhari 1089' },
          { title: 'Until when', text: 'Until you are home, or stay longer in one place: 15 days or more for Hanafis, about four days for the other schools.' },
          { title: 'Behind an imam who lives there', text: 'Pray four with him.', src: 'Sahih Muslim 694' },
        ],
      },
      {
        title: 'Two prayers together',
        lines: [{ title: 'Dhuhr with Asr, Maghrib with Isha', text: 'In the time of either one. Hanafis do this only during Hajj.', src: 'Sahih al-Bukhari 1107' }],
      },
      {
        title: 'In a plane, train or car',
        lines: [
          { title: 'Voluntary prayers', text: 'You can pray them in your seat, whichever way you are going.', src: 'Sahih al-Bukhari 400' },
          { title: 'Obligatory prayers', text: 'Stand and face the Qibla if you can. If you cannot, and the time would run out, pray as well as you can.', src: 'Sahih al-Bukhari 400, Quran 64:16' },
        ],
      },
      {
        title: 'Good to know',
        lines: [
          { title: 'Fasting', text: 'You can leave a day of Ramadan and make it up later.', src: 'Quran 2:185, Sahih Muslim 1121', go: '/guide/fasting' },
          { title: 'Your good habits still count', text: 'Whoever travels or is ill is rewarded for what they used to do at home.', src: 'Sahih al-Bukhari 2996' },
        ],
      },
    ],
    see: [{ title: 'Prayer times on a flight', go: '/flight' }, { title: 'Dua for a journey', go: '/dua/97' }, { title: 'Qibla', go: '/qibla' }, { title: 'Mosques nearby, in your maps app', go: 'maps:mosque' }, { title: 'Halal food nearby, in your maps app', go: 'maps:halal food' }],
  },
  {
    id: 'ill', title: 'When you are ill', about: 'Praying sitting or lying down', picture: 'pointing',
    intro: 'The Prophet ﷺ said: “Pray standing. If you cannot, then sitting. If you cannot do that, then lying on your side.”', src: 'Sahih al-Bukhari 1117',
    parts: [
      {
        title: 'The prayer',
        lines: [
          { title: 'Sitting', text: 'On the floor or on a chair. Bow a little for ruku and a little lower for sujud. Stand for the parts you can stand for.' },
          { title: 'Lying down', text: 'On your side facing the Qibla, or on your back with your feet towards it. Move your head for ruku and sujud.' },
          { title: 'Do only what you can', text: 'Allah does not ask of anyone more than they can bear.', src: 'Quran 2:286' },
          { title: 'Two prayers together', text: 'Many scholars let someone who is ill pray Dhuhr with Asr and Maghrib with Isha.', src: 'Sahih Muslim 705' },
        ],
      },
      {
        title: 'Washing',
        lines: [
          { title: 'Water would harm you', text: 'Make tayammum.', go: '/guide/tayammum' },
          { title: 'A bandage or a plaster cast', text: 'Wash the rest, and wipe over it with a wet hand.' },
          { title: 'Urine or blood that does not stop', text: 'Make wudu for each prayer after its time has begun, and pray. What comes out after that does no harm.', src: 'Sahih al-Bukhari 228' },
        ],
      },
      {
        title: 'Good to know',
        lines: [
          { title: 'Fasting', text: 'You can leave the fast and make it up when you are well.', src: 'Quran 2:185', go: '/guide/fasting' },
          { title: 'Your good habits still count', text: 'Whoever is ill or travels is rewarded for what they used to do in good health.', src: 'Sahih al-Bukhari 2996' },
        ],
      },
    ],
    see: [{ title: 'Dua for pain', go: '/dua/125' }],
  },
  {
    id: 'eid', title: 'Eid', about: 'The prayer and the day', picture: 'takbir',
    intro: 'Allah gave us two days of joy: Eid al-Fitr after Ramadan, and Eid al-Adha on 10 Dhul-Hijjah.', src: 'Abu Dawud 1134',
    parts: [
      {
        title: 'In the morning',
        lines: [
          { title: 'Wash and put on your best clothes', src: 'Sahih al-Bukhari 948' },
          { title: 'Eid al-Fitr: eat some dates before you go', text: 'An odd number of them.', src: 'Sahih al-Bukhari 953' },
          { title: 'Eid al-Adha: eat after the prayer', src: 'Jami at-Tirmidhi 542' },
          { title: 'Eid al-Fitr: give Zakat al-Fitr before the prayer', src: 'Sahih al-Bukhari 1503', go: '/zakat' },
          { title: 'Go with the whole family', text: 'Women who have their period do not pray, but share in the good and the dua.', src: 'Sahih Muslim 890' },
          { title: 'Go one way and come back another', src: 'Sahih al-Bukhari 986' },
          { title: 'Say the takbir on the way', say: ['eid'] },
        ],
      },
      {
        title: 'The prayer',
        intro: "Two rak'ahs, some time after sunrise, without adhan or iqamah.", src: 'Sahih Muslim 886',
        steps: [
          { title: "The first rak'ah", text: 'Begin with “Allahu akbar”. Before the recitation the imam says it again, seven times in all or seven more. Raise your hands and say it with him.', picture: 'takbir', src: 'Abu Dawud 1149' },
          { title: "The second rak'ah", text: 'After standing up, five more times before the recitation. Then the prayer goes on like Fajr.', picture: 'folded', src: 'Abu Dawud 1149' },
          { title: 'The khutbah', text: 'It comes after the prayer. Stay and listen if you can.', picture: 'sitting', src: 'Sahih al-Bukhari 963' },
        ],
      },
      {
        title: 'These days',
        lines: [
          { title: 'When to say the takbir', text: 'For Eid al-Fitr from the evening before until the prayer. For Eid al-Adha after every prayer, from Fajr on 9 Dhul-Hijjah to Asr on the 13th.', src: 'Quran 2:185 and 2:203' },
          { title: 'The sacrifice of Eid al-Adha', text: 'After the prayer, not before it.', src: 'Sahih al-Bukhari 985', go: '/dua/128' },
          { title: 'No fasting on the days of Eid', src: 'Sahih al-Bukhari 1990' },
        ],
      },
    ],
    differ: ["Hanafis say three extra takbirs in each rak'ah: before the recitation in the first, and after it in the second. Follow the imam you pray with."],
    see: [{ title: 'When is Eid?', go: '/calendar' }],
  },
  {
    id: 'janazah', title: 'Janazah', about: 'The prayer for someone who died', picture: 'folded', walk: true,
    intro: 'This prayer is a dua for someone who died. It is said standing, with no ruku and no sujud. When some people pray it, the duty is done for everyone.',
    parts: [
      {
        title: 'Step by step',
        intro: 'You need wudu and face the Qibla, as for every prayer. The imam says “Allahu akbar” four times.', src: 'Sahih al-Bukhari 1333',
        steps: [
          { title: 'The first “Allahu akbar”', text: 'Raise your hands, fold them, and recite Al-Fatihah quietly:', picture: 'takbir', say: ['fatihah'], src: 'Sahih al-Bukhari 1335' },
          { title: 'The second', text: 'Send salawat on the Prophet ﷺ:', picture: 'folded', say: ['52'] },
          { title: 'The third', text: 'Pray for the person who died. Say one of these, or use your own words. In the first one, “hu” becomes “ha” for a woman:', picture: 'folded', say: ['184', '185'] },
          { title: 'The fourth', text: 'Stand for a moment, then say the salam:', picture: 'folded', say: ['salam'], src: 'Sahih al-Bukhari 1333' },
        ],
      },
      {
        title: 'Good to know',
        lines: [
          { title: 'The reward', text: 'Whoever prays it has a great reward, and twice as much for staying until the burial.', src: 'Sahih al-Bukhari 1325' },
          { title: 'For a child', text: 'There are other words for the third takbir.', go: '/dua/57' },
        ],
      },
    ],
    differ: [
      'After the first takbir, Hanafis and Malikis praise Allah and do not recite Al-Fatihah.',
      "Hanafis and Shafi'is say the salam to both sides, Malikis and Hanbalis once to the right.",
    ],
    see: [{ title: 'When a calamity strikes', go: '/dua/54' }, { title: 'Comforting the family', go: '/dua/58' }, { title: 'At the burial', go: '/dua/59' }, { title: 'After the burial', go: '/dua/60' }, { title: 'Visiting graves', go: '/dua/61' }],
  },
  {
    id: 'fasting', title: 'Fasting', about: 'Who fasts, and what breaks a fast', picture: 'mouth',
    intro: 'From dawn until sunset, someone who fasts does not eat, drink or have intimacy.', src: 'Quran 2:187',
    parts: [
      {
        title: 'A day of fasting',
        lines: [
          { title: 'Decide on it before Fajr', text: 'In your heart is enough. Malikis can do it once for the whole month, and for Hanafis there is time until late in the morning.', src: 'Abu Dawud 2454' },
          { title: 'Eat something before dawn', text: 'There is blessing in it.', src: 'Sahih al-Bukhari 1923' },
          { title: 'Guard your tongue', text: 'Allah has no need of someone going hungry who still lies.', src: 'Sahih al-Bukhari 1903' },
          { title: 'Break your fast as soon as the sun has set', src: 'Sahih al-Bukhari 1957' },
          { title: 'Begin with dates, or with water', src: 'Abu Dawud 2356', go: '/dua/69' },
        ],
      },
      {
        title: 'Who does not have to fast',
        lines: [
          { title: 'Someone who is ill or travelling', text: 'They make up the days later.', src: 'Quran 2:185' },
          { title: 'A woman who has her period, or bleeds after giving birth', text: 'She does not fast then. She makes up the fasts later, but not the prayers.', src: 'Sahih Muslim 335' },
          { title: 'A woman who is pregnant or nursing', text: 'If she fears for herself or the child. She makes up the days later. Some scholars add food for a poor person for each day.', src: 'Jami at-Tirmidhi 715' },
          { title: 'Someone too old for it, or ill with no hope of recovery', text: 'They feed a poor person for each day instead.', src: 'Quran 2:184, Sahih al-Bukhari 4505' },
          { title: 'Children', text: 'They can practise with a part of the day or a few days.', src: 'Sahih al-Bukhari 1960' },
        ],
      },
      {
        title: 'What breaks a fast',
        intro: 'After any of these, the day is made up later.',
        lines: [
          { title: 'Eating, drinking or smoking on purpose' },
          { title: 'Making yourself vomit', src: 'Jami at-Tirmidhi 720' },
          { title: 'A period that begins, even just before sunset' },
          { title: 'Drips that feed you, dialysis and blood transfusions', src: 'International Islamic Fiqh Academy, resolutions 93 and 219' },
          { title: 'Intimacy during the day', text: 'This also needs a heavy atonement: fasting two months without a break, or feeding sixty poor people if you are not able to.', src: 'Sahih al-Bukhari 1936' },
        ],
      },
      {
        title: 'What does not break it',
        lines: [
          { title: 'Eating or drinking because you forgot', text: 'Stop when you remember, and go on with your fast.', src: 'Sahih al-Bukhari 1933' },
          { title: 'Vomiting that you cannot help', src: 'Jami at-Tirmidhi 720' },
          { title: 'A shower, brushing your teeth, rinsing your mouth', text: 'As long as you swallow nothing.', src: 'Abu Dawud 2365' },
          { title: 'Waking up in need of a ghusl', src: 'Sahih al-Bukhari 1926' },
          { title: 'Many medical treatments', text: 'Injections that do not feed you, blood tests, giving blood, eye and ear drops, skin creams, tooth treatment and the usual asthma spray, as long as you swallow nothing. Some scholars are stricter on a few of these.', src: 'International Islamic Fiqh Academy, resolutions 93 and 219' },
        ],
      },
      {
        title: 'More about Ramadan',
        lines: [
          { title: 'Making up days', text: 'Any time before the next Ramadan.', src: 'Sahih al-Bukhari 1950', go: '/fasting' },
          { title: 'Give food to someone who fasts', text: 'You get the same reward as they do.', src: 'Jami at-Tirmidhi 807' },
          { title: 'Pray at night', text: 'Whoever does it with faith is forgiven their past sins.', src: 'Sahih al-Bukhari 37' },
          { title: 'Look for the Night of Decree', text: 'In the odd nights of the last ten. There is a dua for it.', src: 'Sahih al-Bukhari 2017', go: '/dua/201' },
        ],
      },
    ],
    see: [{ title: 'Ramadan timetable', go: '/ramadan' }, { title: 'Your fasts and reminders', go: '/fasting' }],
  },
  {
    id: 'umrah', title: 'Umrah', about: 'The visit to Makkah, step by step', picture: 'kaaba', walk: true,
    intro: 'A visit to the House of Allah in Makkah. You can go at any time of the year, and it takes a few hours.', src: 'Quran 2:196',
    parts: [
      {
        title: 'Step by step',
        steps: [
          { title: 'Get ready', text: "Trim your nails, take a ghusl and put on your ihram. For men it is two plain cloths and sandals, with nothing on the head. Women wear their usual modest clothes. Then pray two rak'ahs.", picture: 'ihram', src: 'Jami at-Tirmidhi 830, Sahih al-Bukhari 1542, Sahih Muslim 1184' },
          { title: 'Begin at the miqat', text: 'This is the border on each road to Makkah. In a plane the crew tells you, so get dressed before. Decide in your heart to do Umrah and say the first words. Then say the others often, until your tawaf:', picture: 'intention', say: ['umrah', '270'], src: 'Sahih al-Bukhari 1524' },
          { title: 'Tawaf', text: 'With wudu, walk around the Kaaba seven times, with it on your left. Each round begins and ends at the Black Stone: point to it and say “Allahu akbar”. On the way say any dua or Quran you like. From the Yemeni corner to the Black Stone say:', picture: 'kaaba', say: ['272'], src: 'Sahih al-Bukhari 1613 and 1641', rounds: 'tawaf' },
          { title: "Two rak'ahs", text: "Cover both shoulders and pray two rak'ahs behind Maqam Ibrahim, or anywhere in the mosque if it is full. Recite Al-Kafirun in the first and Al-Ikhlas in the second. Then drink Zamzam.", picture: 'sujud', src: 'Quran 2:125, Sahih Muslim 1218 and 2473' },
          { title: 'Safa', text: 'Walk to the hill of Safa and say the first words on the way. On the hill turn to the Kaaba, raise your hands, and say the others three times, with your own dua in between:', picture: 'asking', say: ['274', '276'] },
          { title: "Sa'i", text: 'Walk to Marwah: that is one. Walk back to Safa: that is two. The seventh ends on Marwah. Between the green lights men go faster. On each hill, do as you did on Safa.', picture: 'hills', src: 'Quran 2:158, Sahih al-Bukhari 1617, Sahih Muslim 1218', rounds: 'sai' },
          { title: 'Cut your hair', text: 'Men shave their head, which is best, or cut their hair short on all sides. Women cut off about a fingertip. Your Umrah is complete, and everything is allowed again.', picture: 'scissors', src: 'Sahih al-Bukhari 1727, Abu Dawud 1985' },
        ],
      },
      {
        title: 'What to leave in ihram',
        intro: 'From the miqat until you have cut your hair:',
        lines: [
          { title: 'Perfume, also in soap and cream', src: 'Sahih al-Bukhari 1542' },
          { title: 'Cutting your hair or nails', src: 'Quran 2:196' },
          { title: 'For men: sewn clothes, and anything on the head', text: 'A belt, a bag, glasses, a watch and an umbrella are fine.', src: 'Sahih al-Bukhari 1542, Sahih Muslim 1298' },
          { title: 'For women: a face veil and gloves', src: 'Sahih al-Bukhari 1838' },
          { title: 'Intimacy, and getting married', src: 'Quran 2:197, Sahih Muslim 1409' },
          { title: 'Hunting, and arguing', src: 'Quran 5:95 and 2:197' },
          { title: 'If it happened, or you had to', text: 'For perfume, clothes, hair or nails: fast three days, feed six poor people or sacrifice a sheep. If you forgot or did not know, ask a scholar there.', src: 'Quran 2:196, Sahih al-Bukhari 1814' },
        ],
      },
      {
        title: 'Good to know',
        lines: [
          { title: 'You need a permit', text: 'Book your Umrah in the Nusuk app before you go. The rules can change, so look again before you travel.', src: 'Saudi Ministry of Hajj and Umrah' },
          { title: 'You do not have to touch the Black Stone', text: 'Point to it from where you are, and push no one.', src: 'Sahih al-Bukhari 1613' },
          { title: 'Men, in a first tawaf', text: 'Leave the right shoulder bare, and walk the first three rounds with quick, short steps if there is room.', src: 'Abu Dawud 1884, Sahih al-Bukhari 1604' },
          { title: 'Not sure how many rounds?', text: 'Go by the lower number.' },
          { title: 'The prayer begins', text: 'Join it, and then go on from where you stopped.' },
          { title: 'You cannot walk that far', text: 'Use a wheelchair or a cart. The Prophet ﷺ told Umm Salama to ride.', src: 'Sahih al-Bukhari 1633' },
          { title: 'Your period', text: 'You can enter ihram and do everything else. Only wait with the tawaf until it is over.', src: 'Sahih al-Bukhari 1650' },
          { title: 'Afraid that you cannot finish?', text: 'Say at the miqat that you will stop where Allah stops you. Then you can leave ihram and owe nothing.', src: 'Sahih al-Bukhari 5089' },
          { title: 'Another Umrah while you are in Makkah', text: "Leave the sacred area to put on ihram. The nearest place is the Mosque of Aisha at Tan'im.", src: 'Sahih al-Bukhari 1784' },
          { title: 'The reward', text: 'From one Umrah to the next, the sins in between are forgiven. In Ramadan it is worth a Hajj.', src: 'Sahih al-Bukhari 1773 and 1782' },
        ],
      },
    ],
    differ: [
      "Shafi'is and Hanbalis say Umrah is a duty once in your life. Hanafis and Malikis say it is Sunnah.",
      "Shafi'is and Hanbalis accept the words for someone who may not be able to finish. For Hanafis and Malikis they change nothing.",
      'For most scholars a tawaf without wudu does not count. Hanafis say it counts, but you owe something for it.',
      "How much hair to cut: Malikis and Hanbalis say from the whole head, Hanafis at least a quarter, Shafi'is at least three hairs.",
    ],
    see: [{ title: 'Hajj', go: '/guide/hajj' }, { title: 'On a journey', go: '/guide/travel' }, { title: 'Ghusl', go: '/guide/ghusl' }],
  },
  {
    id: 'hajj', title: 'Hajj', about: 'The great pilgrimage, day by day', picture: 'arafah', walk: true,
    intro: '“Take provisions, and the best provision is taqwa.” Hajj is a duty once in life for every adult Muslim who is healthy enough and can pay for it.', src: 'Quran 2:197 and 3:97, Sahih Muslim 1337',
    parts: [
      {
        title: 'Day by day',
        intro: 'Most people who come from far away do an Umrah first, take off their ihram, and begin here on 8 Dhul-Hijjah.', src: 'Quran 2:196',
        steps: [
          { title: '8 Dhul-Hijjah: Mina', text: "Take a ghusl, put on your ihram where you are staying and say the first words. Go to Mina and pray there from Dhuhr to Fajr, each prayer at its time, with two rak'ahs instead of four. Until the 10th, say often:", picture: 'tents', say: ['hajj', '270'], src: 'Sahih Muslim 1218, Sahih al-Bukhari 1655' },
          { title: '9 Dhul-Hijjah: Arafah', text: "This is the heart of Hajj. Go there after sunrise. Pray Dhuhr and Asr together, two rak'ahs each. Then ask Allah for all you wish, until the sun has set. Whoever misses Arafah has missed the Hajj. The best words of this day:", picture: 'arafah', say: ['277'], src: 'Sahih Muslim 1218, Jami at-Tirmidhi 889' },
          { title: 'The night: Muzdalifah', text: 'Go there calmly after sunset. Pray Maghrib and Isha together, sleep, and pray Fajr early. Make dua until it is bright, and leave before the sun rises. The weak, and those who help them, can leave in the night. Pick up small pebbles.', picture: 'night', src: 'Sahih Muslim 1218, Sahih al-Bukhari 1672, 1676 and 1684' },
          { title: '10 Dhul-Hijjah: the pebbles', text: 'In Mina, go to the last Jamarah, the one closest to Makkah. Throw seven pebbles, one at a time, and say “Allahu akbar” with each. With the first one the talbiyah ends.', picture: 'pebbles', src: 'Sahih al-Bukhari 1685 and 1750, Sahih Muslim 1299' },
          { title: 'Sacrifice and hair', text: 'Your sacrifice is made, usually through a voucher you bought. Then men shave their head or cut their hair short, and women cut off about a fingertip. Now you can wear your usual clothes. Only intimacy has to wait.', picture: 'scissors', src: 'Quran 2:196, Sahih al-Bukhari 1539 and 1727' },
          { title: "Tawaf and sa'i", text: "Go to Makkah for the tawaf of Hajj. Pray two rak'ahs, and walk between Safa and Marwah as in the Umrah. After that everything is allowed again. Then go back to Mina.", picture: 'kaaba', src: 'Quran 22:29, Sahih al-Bukhari 1733', rounds: 'tawaf' },
          { title: '11 to 13 Dhul-Hijjah: Mina', text: 'Spend the nights there. Every day after Dhuhr has begun, throw seven pebbles at each of the three Jamarat, first the small one. After the first and the second, stand aside for a long dua. If you like, leave on the 12th before sunset.', picture: 'pebbles', src: 'Quran 2:203, Sahih al-Bukhari 1746 and 1751' },
          { title: 'The farewell', text: 'Before you travel home, let a tawaf be the last thing you do in Makkah. A woman who has her period does not need it.', picture: 'kaaba', src: 'Sahih al-Bukhari 1755', rounds: 'tawaf' },
        ],
      },
      {
        title: 'Good to know',
        lines: [
          { title: 'You need a permit', text: 'No one may do Hajj without one. You get it through the Hajj office of your country, or through Nusuk Hajj.', src: 'Saudi Ministry of Hajj and Umrah' },
          { title: 'Before you leave home', text: 'Pay what you owe, make peace with people and write your will.', src: 'Sahih al-Bukhari 2449 and 2738' },
          { title: 'What to leave in ihram', text: 'The same as for Umrah.', go: '/guide/umrah' },
          { title: 'The 10th in another order', text: 'There is no harm in it.', src: 'Sahih al-Bukhari 1736' },
          { title: 'No money for a sacrifice', text: 'Fast three days during Hajj, and seven more at home.', src: 'Quran 2:196' },
          { title: 'Your period', text: 'Do everything the others do, and only wait with the tawaf.', src: 'Sahih al-Bukhari 1650' },
          { title: 'The reward', text: 'Whoever does it for Allah, without bad words or bad deeds, comes home as if newly born.', src: 'Sahih al-Bukhari 1521' },
        ],
      },
    ],
    differ: [
      'There are three ways to do it: first Umrah and then Hajj (tamattu), both in one ihram (qiran), or Hajj alone (ifrad). All three count. With Hajj alone, no sacrifice is due.',
      'For Hanafis the order on the 10th matters: pebbles, sacrifice, hair.',
      "At Mina and Arafah, Malikis let every pilgrim pray two rak'ahs instead of four. The other schools say this is only for travellers.",
    ],
    see: [{ title: 'Umrah', go: '/guide/umrah' }, { title: 'On a journey', go: '/guide/travel' }, { title: 'Eid', go: '/guide/eid' }, { title: 'When are the days of Hajj?', go: '/calendar' }],
  },
  {
    id: 'basics', title: 'The basics', about: 'New to Islam? Start here', picture: 'intention',
    intro: 'Islam means giving yourself to Allah. It stands on five things to do and six things to believe.',
    parts: [
      {
        title: 'The five pillars', counted: true, src: 'Sahih al-Bukhari 8',
        lines: [
          { title: 'The shahada', text: 'Someone who says it and believes it is a Muslim.', say: ['shahada'] },
          { title: 'Prayer', text: 'Five times a day.', go: '/guide/prayer' },
          { title: 'Zakat', text: 'Those who have enough give a fortieth of their savings each year.', go: '/zakat' },
          { title: 'Fasting', text: 'In the month of Ramadan.', go: '/guide/fasting' },
          { title: 'Hajj', text: 'The journey to Makkah, once in your life if you are able to.', src: 'Quran 3:97', go: '/guide/hajj' },
        ],
      },
      {
        title: 'What a Muslim believes in', counted: true, src: 'Sahih Muslim 8',
        lines: [
          { title: 'Allah', text: 'He is One. No one is like Him, and nothing else is worshipped.', src: 'Quran 112' },
          { title: 'His angels', text: 'They do whatever He tells them.', src: 'Quran 66:6' },
          { title: 'His books', text: 'Among them the Torah, the Psalms and the Gospel, and as the last one the Quran.', src: 'Quran 4:163 and 5:44-48' },
          { title: 'His messengers', text: 'Among them Nuh, Ibrahim, Musa and Isa, and as the last one Muhammad ﷺ.', src: 'Quran 33:7 and 33:40' },
          { title: 'The Last Day', text: 'Everyone will be brought back to life and see what they have done.', src: 'Quran 99:6-8' },
          { title: 'His decree', text: 'Everything that happens, good or bad, happens with His knowledge and will.', src: 'Quran 54:49' },
        ],
      },
      {
        title: 'Where to start', counted: true,
        lines: [
          { title: 'Learn wudu', go: '/guide/wudu' },
          { title: 'Learn Al-Fatihah, one ayah at a time', go: '/reader?s=1&a=1' },
          { title: 'Practise the prayer', text: 'On the screen first, then for real, and it does not have to be perfect.', go: '/guide/walk?what=prayer' },
          { title: 'Go step by step', text: 'This religion is easy, and Allah loves small deeds that are done regularly.', src: 'Sahih al-Bukhari 39 and 6464' },
          { title: 'Find people', text: 'Visit a mosque near you. Learning together is easier.', go: 'maps:mosque' },
        ],
      },
    ],
  },
];

export const guideById = (id: string) => GUIDES.find((g) => g.id === id);
/** The steps that can be followed one at a time. */
export const stepsOfGuide = (g: Guide): Step[] => g.parts.flatMap((p) => p.steps ?? []);

/** How the first page of the guide is laid out. The basics are above all shelves. */
export const SHELVES: { title: string; ids: GuideId[] }[] = [
  { title: 'Getting ready', ids: ['wudu', 'ghusl', 'tayammum'] },
  { title: 'The five prayers', ids: ['prayer', 'rakahs', 'mistakes', 'travel', 'ill', 'voluntary'] },
  { title: 'Other prayers', ids: ['jumuah', 'eid', 'janazah'] },
  { title: 'Fasting and pilgrimage', ids: ['fasting', 'umrah', 'hajj'] },
];
