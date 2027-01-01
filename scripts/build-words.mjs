// Makes src/data/words.json: the words of the prayer, what they mean, and every form in which the Quran has them.
//   node scripts/build-words.mjs          writes the file
//   node scripts/build-words.mjs list     shows the forms found for each word, to read them through
// The meanings are our own simple wording. Have a qualified person review changes to them.
import fs from 'node:fs';
import { formOf } from '../src/lib/words.ts';

const read = (file) => JSON.parse(fs.readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const quran = read('quran/ar.txt');

/** Arabic in plain letters (Buckwalter), so that the patterns below can be read. The double sign stands before the vowel. */
const LETTERS = { ء: "'", أ: '>', ؤ: '&', إ: '<', ئ: '}', ا: 'A', ب: 'b', ة: 'p', ت: 't', ث: 'v', ج: 'j', ح: 'H', خ: 'x', د: 'd', ذ: '*', ر: 'r', ز: 'z', س: 's', ش: '$', ص: 'S', ض: 'D', ط: 'T', ظ: 'Z', ع: 'E', غ: 'g', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'w', ى: 'Y', ي: 'y', ٱ: '{', '\u064b': 'F', '\u064c': 'N', '\u064d': 'K', '\u064e': 'a', '\u064f': 'u', '\u0650': 'i', '\u0651': '~', '\u0652': 'o', '\u0670': '`' };
const latin = (word) => [...word].map((x) => LETTERS[x] ?? '').join('').replace(/([aiuFNK`]+)~/g, '~$1');

// id, Arabic, in Latin letters, meaning, Arabic explanation, an ayah that has it, pattern of its forms, and a note if it needs one.
const WORDS = [
  ['allah', 'اللَّه', 'Allah', 'Allah, the one God', 'الاسم الخاص بالإله الحق، المعبود وحده', '112:2', '^(>a)?(wa|fa)?((ta|bi)?{l|l~?i)l~ah[iua]$', 'His own name. No other word can take its place.'],
  ['ism', 'اسْم', 'ism', 'name', 'ما يُعرف به المسمى ويُذكر به', '87:1', '^(wa|fa)?(bi)?{?som[iua](?!E)'],
  ['rahman', 'الرَّحْمَٰن', 'ar-Rahman', 'the Entirely Merciful', 'ذو الرحمة الواسعة التي وسعت كل شيء', '55:1', 'r~?aHoma`n', 'A name of Allah. His mercy reaches everything.'],
  ['rahim', 'الرَّحِيم', 'ar-Rahim', 'the Especially Merciful', 'الذي يرحم عباده المؤمنين', '15:49', 'r~?aHiym', 'A name of Allah. From the same root as ar-Rahman.'],
  ['hamd', 'الْحَمْد', 'al-hamd', 'praise, with thanks and love', 'الثناء على الله مع المحبة والتعظيم', '110:3', 'Hamod'],
  ['rabb', 'رَبّ', 'rabb', 'Lord, who made us and takes care of us', 'الخالق المالك المربي لعباده بنعمه', '96:1', '^(>a)?(wa|fa)?(ya`)?(bi|l~?i)?({l)?r~?ab~[iuaKFN](?![`y])'],
  ['alamin', 'الْعَالَمِين', "al-'alamin", 'the worlds, everything that exists', 'كل ما سوى الله من المخلوقات', '81:27', 'Ea`?lamiy'],
  ['malik', 'مَالِك', 'malik', 'owner, master', 'من له المُلك والتصرف', '3:26', '^(wa|fa)?m~?a(`|A)lik'],
  ['yawm', 'يَوْم', 'yawm', 'day', 'الوقت المعروف، ويوم الدين هو يوم القيامة', '101:4', 'y~?awom'],
  ['din', 'الدِّين', 'ad-din', 'judgement, also religion', 'الجزاء والحساب، ويأتي بمعنى المِلّة', '109:6', '^(wa|fa)?(bi|l~?i)?({?l)?d~?iyn(?!aAr)', 'In Al-Fatihah it is the day on which everyone is judged. In other places it means religion.'],
  ['iyya', 'إِيَّاكَ', 'iyyaka', 'You alone', 'أنت وحدك لا غيرك', '29:56', '<iy~a'],
  ['abada', 'نَعْبُد', "na'budu", 'we worship', 'نطيع الله ونتقرب إليه حبًّا وخضوعًا', '109:2', 'Eobud'],
  ['istiana', 'نَسْتَعِين', "nasta'in", 'we ask for help', 'نطلب العون', '2:153', 'sotaEiy'],
  ['hada', 'اهْدِنَا', 'ihdina', 'guide us', 'دُلّنا على الحق وثبّتنا عليه', '93:7', '(?<![Em]a)hodi|hadaY'],
  ['sirat', 'الصِّرَاط', 'as-sirat', 'the path', 'الطريق الواضح', '36:61', '^(wa|fa)?(l~?i)?({l)?S~?ira`T'],
  ['mustaqim', 'الْمُسْتَقِيم', 'al-mustaqim', 'straight', 'المعتدل الذي لا عوج فيه', '36:4', 'm~?usotaqiym'],
  ['alladhina', 'الَّذِينَ', 'alladhina', 'those who', 'اسم موصول لجماعة الذكور', '107:5', 'l~a\\*iyna$'],
  ['anama', 'أَنْعَمْتَ', "an'amta", 'You blessed', 'تفضّلت بالخير والإحسان', '4:69', '^(wa|fa)?>anoEam[oa]'],
  ['ala', 'عَلَى', "'ala", 'on, upon', 'حرف جر يفيد الاستعلاء', '55:26', '^(wa|fa)?E~?ala(Y|yo|y~a)'],
  ['ghayr', 'غَيْر', 'ghayr', 'not, other than', 'سوى، وتأتي للنفي والاستثناء', '95:6', 'gayor'],
  ['ghadab', 'الْمَغْضُوب', 'al-maghdub', 'those who earned anger', 'من استحقوا غضب الله', '42:37', 'gaDi?a?b|magoDuw'],
  ['la', 'لَا', 'la', 'no, not', 'حرف نفي ونهي', '109:2', '^(wa|fa|>afa)?l~?aA$'],
  ['dall', 'الضَّالِّين', 'ad-dallin', 'those who went astray', 'الذين أخطؤوا طريق الحق', '37:69', '^(wa|fa)?(la)?({l)?D~?aAl~|^(wa|fa)?D~?al~'],
  ['audhu', 'أَعُوذ', "a'udhu", 'I seek refuge', 'ألجأ وأحتمي', '113:1', '>aEuw\\*u'],
  ['min', 'مِنْ', 'min', 'from, of', 'حرف جر', '96:2', '^(wa|fa|>afa|>a|l~?a)?m~?in([oa]?|~aA|~iYa?|o?(hu|hi|haA|ka|ki|hum.*|kum.*|hun~a|kun~a))$'],
  ['shaytan', 'الشَّيْطَان', 'ash-shaytan', 'Shaytan, the devil', 'إبليس وكل متمرد يصد عن الخير', '43:62', '\\$~?ayoT'],
  ['rajim', 'الرَّجِيم', 'ar-rajim', 'the outcast', 'المطرود من رحمة الله', '81:25', 'r~?ajiym'],
  ['akbar', 'أَكْبَر', 'akbar', 'greatest, greater', 'أعظم من كل شيء', '29:45', '>akobar[uai]$'],
  ['subhan', 'سُبْحَان', 'subhana', 'glory be to, free from every fault', 'تنزيه الله عن كل نقص', '37:180', 'suboHa'],
  ['azim', 'الْعَظِيم', "al-'azim", 'the Magnificent', 'ذو العظمة والجلال', '56:74', 'EaZiym'],
  ['samia', 'سَمِعَ', "sami'a", 'heard. Here: Allah answers', 'سمع، وهنا بمعنى استجاب', '58:1', '^(wa|fa)?samiE'],
  ['man', 'مَنْ', 'man', 'who, the one who', 'اسم موصول للعاقل', '91:9', '^(wa|fa|>a|l~?i|bi|ka)*m~?an[oi]?$'],
  ['li', 'لَكَ', 'laka', 'for you, to you', 'اللام للملك أو الاختصاص، والكاف للمخاطب', '94:4', '^(wa|fa|>a|>afa)?l~?a(ka|ki|hu|haA|naA|hum.*|kum.*|hun~a|kun~a)$|^(wa|fa)?l~?iYa?$', 'The short word li- or la- means “for”. The ending says for whom: laka for you, lahu for him, lana for us.'],
  ['ala2', 'الْأَعْلَى', "al-a'la", 'the Most High', 'الذي علا فوق كل شيء', '87:1', '>aEolaY'],
  ['ghafara', 'اغْفِرْ لِي', 'ighfir li', 'forgive me', 'استر ذنبي وتجاوز عنه', '71:28', 'gofir|gafar[ao]'],
  ['tahiyya', 'التَّحِيَّات', 'at-tahiyyat', 'greetings', 'جمع تحية، أي كل تعظيم لله', '4:86', 'taHiy~'],
  ['salah', 'الصَّلَوَات', 'as-salawat', 'prayers', 'جمع صلاة', '107:5', 'S~?ala(w|At)'],
  ['tayyib', 'الطَّيِّبَات', 'at-tayyibat', 'good things', 'كل طيب من قول وعمل', '23:51', 'T~?ay~ib'],
  ['salam', 'السَّلَام', 'as-salam', 'peace', 'الأمان والسلامة من كل سوء', '97:5', 's~?ala`m'],
  ['ayyuha', 'أَيُّهَا', 'ayyuha', 'O (calling someone)', 'أداة نداء', '82:6', '>ay~uha'],
  ['nabi', 'النَّبِيّ', 'an-nabiyy', 'the Prophet', 'من أوحى الله إليه', '33:45', 'n~?abi[yY]~'],
  ['rahma', 'رَحْمَة', 'rahmah', 'mercy', 'الرأفة والإحسان', '21:107', 'r~?aHoma[pt]'],
  ['baraka', 'بَرَكَات', 'barakat', 'blessings, good that grows', 'جمع بركة، وهي دوام الخير وكثرته', '11:73', 'baraka`'],
  ['abd', 'عَبْد', "'abd", "servant of Allah. Many: 'ibad", 'المملوك لله الخاضع له، وجمعه عباد', '19:30', 'Eabod[aiuFNK]|Eiba[`A]A?d(?!a[tp])'],
  ['salih', 'الصَّالِحِين', 'as-salihin', 'the righteous', 'القائمون بحقوق الله وحقوق عباده', '37:100', '(?<!ya`)S~?a`liH'],
  ['shahida', 'أَشْهَد', 'ash-hadu', 'I bear witness', 'أُقرّ وأعترف', '63:1', '^(wa|fa)?>a\\$ohadu$|^(wa|fa)?(li|lo)?[nyt]a\\$ohad|^(wa|fa)?\\$ahid'],
  ['an', 'أَنْ', 'an, anna', 'that', 'حرف مصدري', '53:40', '^(wa|fa|bi|li)?>an[oi]?$|^(wa|fa|bi|li)?>an~(?!aY)'],
  ['ilah', 'إِلَٰه', 'ilah', 'a god, one who is worshipped', 'المعبود', '20:98', '<ila`h'],
  ['illa', 'إِلَّا', 'illa', 'except', 'أداة استثناء', '53:39', '^(wa|fa)?<il~aA$'],
  ['muhammad', 'مُحَمَّد', 'Muhammad', 'Muhammad ﷺ, “the praised one”', 'اسم نبينا ﷺ، ومعناه كثير الخصال المحمودة', '48:29', 'm~?uHam~ad'],
  ['rasul', 'رَسُول', 'rasul', 'messenger', 'من أرسله الله بشرع ليبلّغه', '81:19', 'r~?asuwl'],
  ['allahumma', 'اللَّهُمَّ', 'Allahumma', 'O Allah', 'أي يا الله', '3:26', 'l~ahum~a$'],
  ['salla', 'صَلِّ', 'salli', 'send Your prayers, honor and praise him', 'أثنِ عليه وارفع ذكره', '33:56', 'Sal~[iuaY](?!b)'],
  ['al', 'آل', 'al', 'family', 'الأهل والأتباع', '3:33', "^(wa)?'aAl[aiu]$"],
  ['kama', 'كَمَا', 'kama', 'as, just as', 'مثلما', '73:15', '^(wa|fa)?kamaA$'],
  ['ibrahim', 'إِبْرَاهِيم', 'Ibrahim', 'Ibrahim, Abraham', 'خليل الله إبراهيم عليه السلام', '37:109', '<ibora'],
  ['inna', 'إِنَّكَ', 'innaka', 'truly, You are', 'إنّ حرف توكيد، والكاف للمخاطب', '94:6', '^(wa|fa)?<in~(?!amaA)[aiy]', 'Inna makes a sentence sure: truly. It stands at the beginning of hundreds of ayahs.'],
  ['hamid', 'حَمِيد', 'hamid', 'worthy of praise', 'المستحق للحمد', '85:8', 'Hamiyd'],
  ['majid', 'مَجِيد', 'majid', 'full of glory', 'ذو المجد والعظمة', '85:21', 'm~?ajiyd'],
  ['baraka2', 'بَارِكْ', 'barik', 'bless', 'أنزل البركة وأدمها', '37:113', 'ba`rak|buwrik'],
  ['amin', 'آمِين', 'amin', 'O Allah, answer', 'اللهم استجب', null, null, 'It is said after Al-Fatihah. It is not a part of the Quran.'],
];

// Each part of the prayer: where its text comes from, then for each of its words the id and what it means there.
const PARTS = [
  ['The beginning', 'guide:takbir', [['allah', 'Allah'], ['akbar', 'is the greatest']]],
  ['Before Al-Fatihah', 'guide:refuge', [['audhu', 'I seek refuge'], ['allah', 'in Allah'], ['min', 'from'], ['shaytan', 'Shaytan'], ['rajim', 'the outcast']]],
  ['Al-Fatihah', '1:1', [['ism', 'In the name'], ['allah', 'of Allah'], ['rahman', 'the Entirely Merciful'], ['rahim', 'the Especially Merciful']]],
  ['Al-Fatihah', '1:2', [['hamd', 'All praise'], ['allah', 'is for Allah'], ['rabb', 'Lord'], ['alamin', 'of the worlds']]],
  ['Al-Fatihah', '1:3', [['rahman', 'the Entirely Merciful'], ['rahim', 'the Especially Merciful']]],
  ['Al-Fatihah', '1:4', [['malik', 'Master'], ['yawm', 'of the Day'], ['din', 'of Judgement']]],
  ['Al-Fatihah', '1:5', [['iyya', 'You alone'], ['abada', 'we worship'], ['iyya', 'and You alone'], ['istiana', 'we ask for help']]],
  ['Al-Fatihah', '1:6', [['hada', 'Guide us'], ['sirat', 'to the path'], ['mustaqim', 'the straight']]],
  ['Al-Fatihah', '1:7', [['sirat', 'the path'], ['alladhina', 'of those who'], ['anama', 'You blessed'], ['ala', 'on them'], ['ghayr', 'not'], ['ghadab', 'of those who earned anger'], ['ala', 'on them'], ['la', 'and not'], ['dall', 'of those who went astray']]],
  ['Al-Fatihah', 'guide:amin', [['amin', 'O Allah, answer']]],
  ['Ruku', 'dua:32', [['subhan', 'Glory be to'], ['rabb', 'my Lord'], ['azim', 'the Magnificent']]],
  ['Rising from ruku', 'dua:37', [['samia', 'hears'], ['allah', 'Allah'], ['man', 'the one who'], ['hamd', 'praised Him']]],
  ['Rising from ruku', 'guide:hamd', [['rabb', 'Our Lord'], ['li', 'for You'], ['hamd', 'is all praise']]],
  ['Sujud', 'dua:40', [['subhan', 'Glory be to'], ['rabb', 'my Lord'], ['ala2', 'the Most High']]],
  ['Between the two sujud', 'dua:47', [['rabb', 'My Lord'], ['ghafara', 'forgive'], ['ghafara', 'me'], ['rabb', 'my Lord'], ['ghafara', 'forgive'], ['ghafara', 'me']]],
  ['The tashahhud', 'dua:51', [['tahiyya', 'All greetings'], ['allah', 'are for Allah'], ['salah', 'and the prayers'], ['tayyib', 'and the good things'], ['salam', 'Peace'], ['ala', 'be on you'], ['ayyuha', 'O'], ['nabi', 'Prophet'], ['rahma', 'and the mercy'], ['allah', 'of Allah'], ['baraka', 'and His blessings'], ['salam', 'Peace'], ['ala', 'be on us'], ['ala', 'and on'], ['abd', 'the servants'], ['allah', 'of Allah'], ['salih', 'the righteous'], ['shahida', 'I bear witness'], ['an', 'that'], ['la', 'there is no'], ['ilah', 'god'], ['illa', 'except'], ['allah', 'Allah'], ['shahida', 'and I bear witness'], ['an', 'that'], ['muhammad', 'Muhammad'], ['abd', 'is His servant'], ['rasul', 'and His messenger']]],
  ['Salawat', 'dua:52', [
    ['allahumma', 'O Allah'], ['salla', 'send Your prayers'], ['ala', 'on'], ['muhammad', 'Muhammad'], ['ala', 'and on'], ['al', 'the family'], ['muhammad', 'of Muhammad'], ['kama', 'as'], ['salla', 'You sent them'], ['ala', 'on'], ['ibrahim', 'Ibrahim'], ['ala', 'and on'], ['al', 'the family'], ['ibrahim', 'of Ibrahim'], ['inna', 'Truly, You are'], ['hamid', 'worthy of praise'], ['majid', 'full of glory'],
    ['allahumma', 'O Allah'], ['baraka2', 'bless'], ['ala', ''], ['muhammad', 'Muhammad'], ['ala', 'and'], ['al', 'the family'], ['muhammad', 'of Muhammad'], ['kama', 'as'], ['baraka2', 'You blessed'], ['ala', ''], ['ibrahim', 'Ibrahim'], ['ala', 'and'], ['al', 'the family'], ['ibrahim', 'of Ibrahim'], ['inna', 'Truly, You are'], ['hamid', 'worthy of praise'], ['majid', 'full of glory']]],
  ['Salam', 'guide:salam', [['salam', 'Peace'], ['ala', 'be on you'], ['rahma', 'and the mercy'], ['allah', 'of Allah']]],
];

const guide = Object.fromEntries(read('guide.json').map((x) => [x.id, x.ar]));
const duas = Object.fromEntries(read('duas.json').chapters.flatMap((x) => x.items).map((x) => [x.id, x.ar]));
const textOf = (from) => {
  const [kind, id] = from.split(':');
  const text = kind === 'guide' ? guide[id] : kind === 'dua' ? duas[id] : quran[kind - 1][id - 1];
  if (!text) throw new Error(`no text for ${from}`);
  return text;
};

const all = quran.flat().flatMap((ayah) => ayah.split(' ')).filter((word) => /[\u0621-\u064a\u0671]/.test(word)).map(formOf);
const tally = new Map();
for (const form of all) tally.set(form, (tally.get(form) ?? 0) + 1);

const taken = new Map();
const words = WORDS.map(([id, ar, tr, en, ex, at, pattern, note]) => {
  const forms = pattern ? [...tally.keys()].filter((form) => new RegExp(pattern).test(latin(form)) && !taken.has(form)) : [];
  forms.forEach((form) => taken.set(form, id));
  const n = forms.reduce((sum, form) => sum + tally.get(form), 0);
  if (pattern && !n && process.argv[2] !== 'list') throw new Error(`${id} is not in the Quran`);
  return { id, ar, tr, en, ex, ...(note && { note }), ...(at && { at }), n, forms };
});
const ids = new Set(words.map((x) => x.id));
const parts = PARTS.map(([title, from, meant]) => {
  const list = textOf(from).split(' ').filter((word) => /[\u0621-\u064a\u0671]/.test(word));
  if (list.length !== meant.length) throw new Error(`${from} has ${list.length} words, not ${meant.length}`);
  meant.forEach(([id]) => { if (!ids.has(id)) throw new Error(`${from}: no word ${id}`); });
  return { title, from, words: list.map((ar, i) => [ar, ...meant[i]]) };
});

if (process.argv[2] === 'list') {
  for (const x of words) console.log(`\n${x.id} ${x.n}\n${x.forms.sort((a, b) => tally.get(b) - tally.get(a)).map((form) => `${form}${tally.get(form)}`).join(' ')}`);
  console.log(`\n${words.reduce((sum, x) => sum + x.n, 0)} of ${all.length} words`);
} else {
  fs.writeFileSync(new URL('../src/data/words.json', import.meta.url), JSON.stringify({ all: all.length, words, parts }));
  console.log(words.length, 'words');
}
