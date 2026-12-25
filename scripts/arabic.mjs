// Works on vowelled Arabic, for the data build only.
//   tidyArabic(text)  the same letters with a clean, complete set of vowel marks
//   latin(text)       a simple transliteration for people who cannot read Arabic yet
//   gaps(text)        letters whose vowel is missing and cannot be worked out
//
// The transliteration is made from the Arabic itself, so the two always agree.
// Long and short vowels look the same (a, i, u) and one apostrophe stands for
// both ع and hamza. Where the text has a comma or a full stop the reader pauses,
// so the last short vowel is left out there, as in recitation.

const SOUND = {
  ب: 'b', ت: 't', ث: 'th', ج: 'j', ح: 'h', خ: 'kh', د: 'd', ذ: 'dh', ر: 'r', ز: 'z', س: 's', ش: 'sh', ص: 's', ض: 'd',
  ط: 't', ظ: 'z', ع: "'", غ: 'gh', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'w', ي: 'y',
};
const HAMZA = 'ءأإؤئ';
const SUN = 'تثدذرزسشصضطظلن';
const MARK = { '\u064b': 'an', '\u064c': 'un', '\u064d': 'in', '\u064e': 'a', '\u064f': 'u', '\u0650': 'i', '\u0652': '' };
const SIGN = { an: '\u064b', un: '\u064c', in: '\u064d', a: '\u064e', u: '\u064f', i: '\u0650', '': '\u0652' };
const LETTER = /[\u0621-\u063a\u0641-\u064a\u0671]/;
// Pause signs in the Quran text. ۙ and the ones for small letters are not pauses.
const PAUSE = /[،؛.:؟!\]\)﴾\n\u06da\u06d6\u06d7\u06d8\u06dd]/;

/** Words that begin with و ف ب ل as part of the word itself, not as "and", "so", "with", "to". */
const WHOLE = new Set(
  ('والدي ولدي ورثة فقير ولجنا وضعت وعدته وعده وعدك واليت وراء وراءهم ودائعه ورائي ورائهم وكيل وكيلا وليا ولي وليه وليها ولينا ولد وصية وقت وقب وسع وسعت وجد وجدوا وجدك وعد وعدنا وعدتنا وعدتهم ' +
    'فتنة فتنته فطر فتح فعل فعلت فرطا فرجا فقد فقيرا فهم فوق فرح فاجر فيمن فيما فريق فريقا فلان في فيه فيها فيهم فيهن فينا بلاء بلاءه بلد بلدك بلادك بعد بعدها بعده بصر بصري بصره بصرا بشري بطن بطون بطوني بديع بنين بنات بر برا برد بركات بركاته بركة بكرة بدن بدني به بها بهما بهم بهن بك بكم بنا بي بما بمن ببر ' +
    'لسان لساني لقاء لقائك لقاؤك لباس لما لمن له لها لهما لهم لهن لك لكم لنا لي لدن لدنك لدي لحم لحمي لذة لعنة لمم لمه لبيك لئن لبن لبنا ليلة لولا لكل').split(' '),
);
/** Names keep their capital letter. */
const NAMES = {
  muhammad: 'Muhammad', ibrahim: 'Ibrahim', "jibra'il": "Jibra'il", jibril: 'Jibril', "mika'il": "Mika'il", israfil: 'Israfil', dawud: 'Dawud', ismail: "Isma'il", "isma'il": "Isma'il",
  ishaq: 'Ishaq', yunus: 'Yunus', musa: 'Musa', "'isa": "'Isa", maryam: 'Maryam', "qur'an": "Qur'an", tawrat: 'Tawrat', injil: 'Injil', furqan: 'Furqan', adam: 'Adam', yusuf: 'Yusuf', nuh: 'Nuh', "ya'qub": "Ya'qub",
};

const strip = (s) => s.replace(/[^\u0621-\u063a\u0641-\u064a\u0671]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي');

/** Splits a word into letters with their marks. */
function letters(word) {
  const out = [];
  // In the Quran text a hamza can float above a line. It is a letter of its own there,
  // and the vowel written before it belongs to it.
  // The wavy line there only makes a vowel longer, so it must not turn an alif into آ.
  const text = word.replace(/\u0653/g, '').normalize('NFC').replace(/\u0640([\u064b-\u0652]*)[\u0654\u0655]/g, 'ء$1').replace(/[\u0654\u0655]/g, 'ء');
  for (const ch of text) {
    const last = out[out.length - 1];
    if (ch === '\u0640') continue;
    if (LETTER.test(ch)) out.push({ c: ch });
    else if (!last) continue;
    else if (ch === '\u0651') last.twice = true;
    else if (ch === '\u0670') last.high = true;
    else if (ch === '\u06df' || ch === '\u06e0') last.silent = true;
    else if (ch in MARK) last.v = MARK[ch];
  }
  out.forEach((x, i) => {
    // Marks written on the alif of لا belong to the lam. إ always has an i.
    const before = out[i - 1];
    if (x.c === 'ا' && before?.c === 'ل' && before.v === undefined && (x.twice || x.v)) {
      if (x.twice) before.twice = true;
      if (x.v) before.v = x.v;
      delete x.twice;
      delete x.v;
    }
    // "كُفُواً" and "كُفُوًا" are the same.
    if (x.c === 'ا' && x.v === 'an' && before) {
      before.v = 'an';
      delete x.v;
    }
    if (x.c === 'إ') x.v ??= 'i';
  });
  return out;
}

/**
 * Works out what each letter does: sounded with a vowel, only making the vowel
 * before it longer, or the joining alif at the start of a word.
 */
function read(word) {
  const l = letters(word);
  const missing = [];
  l.forEach((x, i) => {
    const before = l[i - 1];
    const next = l[i + 1];
    if (x.silent) return (x.role = 'silent');
    if (x.c === 'ٱ') return (x.role = 'join');
    if (x.c === 'آ') return (x.v = 'a', x.role = 'sound');
    if (x.c === 'ا') {
      if (!before) return (x.role = 'join');
      if (before.v === 'an') return (x.role = 'silent');
      // و ف ب ل ك before a joining alif: the letter after it carries no vowel.
      if (i <= 2 && next && (next.v === '' || next.twice || (next.c === 'ل' && next.v === undefined)) && /^[وفبلك]+$/.test(l.slice(0, i).map((y) => y.c).join(''))) return (x.role = 'join');
      if (before.v === undefined) before.v = 'a';
      delete x.v;
      return (x.role = before.v === 'a' ? 'long' : 'silent');
    }
    if (x.c === 'ى' && (x.v === undefined || x.v === 'an' || x.v === 'a') && !x.twice && before) {
      if (before.v === 'an' || x.v === 'an') return (before.v = 'an', delete x.v, (x.role = 'silent'));
      if (before.v === undefined) before.v = 'a';
      if (before.v === 'a' && x.v === undefined) return (x.role = 'long');
      if (before.v === 'i' && x.v === undefined) return (x.role = 'long');
    }
    if ((x.c === 'و' || x.c === 'ي') && before && (x.v === undefined || x.v === '') && !x.twice) {
      const long = x.c === 'و' ? 'u' : 'i';
      if (x.high) return (before.v = 'a', (x.role = 'silent'));
      if (before.v === undefined && before.c !== 'ا') before.v = long;
      if (before.v === long) return (delete x.v, (x.role = 'long'));
    }
    x.role = 'sound';
  });
  l.forEach((x, i) => {
    if (x.role !== 'sound' || x.v !== undefined) return;
    const next = l[i + 1];
    const article = x.c === 'ل' && next && (l[i - 1]?.role === 'join' || (l[i - 1]?.c === 'ل' && l[i - 1].v === 'i'));
    if (x.high) x.v = 'a';
    else if (next?.c === 'ة') x.v = 'a';
    else if (article) x.v = next.twice || SUN.includes(next.c) ? undefined : '';
    else if (!next) x.v = undefined;
    else if (x.c === 'ن' && l[i - 1]?.v && next.v !== undefined) x.v = ''; // the Quran text leaves a hidden ن bare
    else if ((x.c === 'و' || x.c === 'ي') && l[i - 1]?.v === 'a') x.v = '';
    else if (i > 0 && next?.role === 'join') x.v = '';
    else missing.push(x.c);
  });
  l.missing = missing;
  return l;
}

/** Splits off "and", "so", "with", "to", which are written as part of the next word. */
function prefixes(l) {
  const out = [];
  let rest = l;
  for (;;) {
    const [a, b] = rest;
    const bare = strip(rest.map((x) => x.c).join(''));
    if (!a || !b || a.twice || !a.v || rest.length < 3) break;
    if (b.role === 'join') {
      if ('وفب'.includes(a.c) || (a.c === 'ك' && rest[2]?.c === 'ل') || (a.c === 'ل' && out.length)) {
        out.push(a);
        rest = rest.slice(1);
      }
      break;
    }
    const fits = (a.c === 'و' && a.v === 'a') || (a.c === 'ف' && a.v === 'a') || (a.c === 'ب' && a.v === 'i') || (a.c === 'ل' && a.v === 'i');
    if (!fits || WHOLE.has(bare) || b.v === '' || b.v === undefined || b.twice || b.role === 'long' || b.role === 'silent') break;
    out.push(a);
    rest = rest.slice(1);
    if ('بل'.includes(a.c)) break;
  }
  return [out, rest];
}

const sound = (x) => (HAMZA.includes(x.c) || x.c === 'آ' ? "'" : x.c === 'ة' ? 't' : x.c === 'ى' ? 'y' : SOUND[x.c]);

/** One word without its prefixes. */
function spell(l, pause) {
  let out = '';
  l.forEach((x, i) => {
    if (x.role === 'silent' || x.role === 'join') return;
    if (x.role === 'long') return;
    const end = l.slice(i + 1).every((y) => y.role === 'silent' || (y.role === 'long' && x.v === 'an'));
    let s = sound(x);
    if (x.c === 'ة' && pause && end) s = 'h';
    if (i === 0 && s === "'" && x.c !== 'ع') s = '';
    if (x.twice && i > 0) s = s + (s.length > 1 ? '-' + s : s);
    let v = x.v ?? '';
    // At a pause the last short vowel is dropped, but not in "huwa", "hiya" and "'alayya".
    // Nor where dropping it leaves a sound that is hard to read: "'anhu", "azlalna".
    const before = l[i - 1];
    const kept =
      (x.v === 'a' && ((x.c === 'ي' && (x.twice || before?.role === 'long')) || (l.length === 2 && 'وي'.includes(x.c)))) || (before?.role === 'sound' && before.v === '' && ((x.c === 'ه' && x.v !== 'a') || (x.c === 'ن' && x.v === 'a')) && l.length > 2);
    if (pause && end && !kept && x.c === 'ي' && before?.v === 'i' && v !== 'an') s = '';
    if (pause && end && !kept) v = v === 'an' && x.c !== 'ة' ? 'a' : '';
    if (/(?:[tsdkg]|sh|th|dh|kh|gh)$/.test(out) && s[0] === 'h' && l[i - 1]?.v === '') out += '-';
    out += s + v;
  });
  // A doubled th, sh, dh, kh or gh reads better once: "haddithni" but "Muhadhdhib".
  return out.replace(/(sh|th|dh|kh|gh)-\1/g, (m, a) => a + a);
}

const capital = (s) => s.replace(/^(\W*)([a-z])/, (m, a, b) => a + b.toUpperCase());

function named(word) {
  const [, stem, end] = word.match(/^(.+?)([aiu]n?)?$/) ?? [];
  return NAMES[word] ?? (stem in NAMES ? NAMES[stem] + (end ?? '') : word);
}

/** Splits text into words and the signs between them. */
function* tokens(text) {
  for (const part of text.replace(/\u00a0/g, ' ').split(/([ \n]+)/)) {
    if (!part || /^ +$/.test(part)) continue;
    const m = part.match(/[^\u0621-\u063a\u0640-\u0655\u0670\u0671\u06df-\u06e8]+|[\u0621-\u063a\u0640-\u0655\u0670\u0671\u06df-\u06e8]+/g) ?? [];
    for (const t of m) {
      if (LETTER.test(t)) yield { t, word: true };
      else for (const sign of t) yield { t: sign, word: false };
    }
  }
}

export function latin(text, { pauses = true } = {}) {
  const list = [...tokens(text)];
  let out = '';
  let open = true; // at the start of the text or after a pause, so a joining alif is sounded
  let start = true; // the next word begins a sentence
  let tanwin = false; // the last word ended in -an, -in or -un
  list.forEach(({ t, word }, n) => {
    if (!word) {
      if (/[\[(﴿]/.test(t)) (out += (out && !/[\s(\[]$/.test(out) ? ' ' : '') + t.replace('﴿', ''));
      else if (/[،؛:؟!.\])]/.test(t)) out += t.replace(/،/g, ',').replace(/؛/g, ';').replace(/؟/g, '?').replace(/[﴾]/g, '').trim();
      else if (/[\u06da\u06d6\u06d7\u06d8]/.test(t)) out += ',';
      else if (/\u06dd/.test(t)) out = out.replace(/,$/, '') + '.';
      else if (/\n/.test(t)) out = out.replace(/[,.]?$/, '.');
      else if (/[ﷺ-]/.test(t)) out += ' ' + t.replace(/ﷺ(?=.)/, 'ﷺ').trim();
      if (/[.!?\n\u06dd]/.test(t)) start = true;
      if (PAUSE.test(t)) open = true;
      return;
    }
    const after = list[n + 1];
    const pause = pauses && (!after || (!after.word && (PAUSE.test(after.t) || after.t === 'ﷺ')));
    const l = read(t);
    const bare = strip(l.map((x) => x.c).join(''));
    let glue = false; // joined to the word before it
    if (tanwin && !open && l[0].role === 'join') out += 'i'; // "Muhammadanil-wasilah"
    let s;
    const allah = bare.match(/^([وفبتاأ]*?)(ا?)(لله)(م?)$/);
    if (allah && (allah[2] || allah[1] || bare === 'لله')) {
      // The name of Allah, with whatever is written in front of it.
      const v = l.findLast((x) => x.c === 'ه').v ?? '';
      const tail = allah[4] ? (pause ? 'humm' : 'humma') : 'h' + (pause ? '' : v);
      const lead = [...allah[1]].map((c) => ({ و: 'wa', ف: 'fa', ب: 'bi', ت: 'ta', ا: '' })[c]).join('');
      if (!allah[2] && !allah[1]) s = 'lilla' + tail;
      else if (!allah[2]) s = lead + ' lilla' + tail; // وَلِلَّهِ
      else if (lead) s = lead + 'lla' + tail;
      else if (open || !/[aiu]$/.test(out) || /(^| )(ya|Allahu)$/i.test(out)) s = 'Alla' + tail;
      else if (allah[4]) s = 'Allahumma'.slice(0, pause ? 8 : 9);
      else {
        glue = true;
        s = 'lla' + tail;
      }
    } else {
      // In the Quran text "O" is written as part of the next word.
      const o = l[0].c === 'ي' && l[0].high && l.length > 3 ? ['ya'] : [];
      const [pre, rest] = o.length ? [[], l.slice(1)] : prefixes(l);
      const lead = [...o, ...pre.map((x) => sound(x) + x.v)];
      let body;
      if (rest[0]?.role === 'join') {
        const article = !rest[0].v && rest[1]?.c === 'ل' && (rest[1].v === '' || rest[1].v === undefined || rest[1].twice) && rest.length > 3 &&
            // "الْتَقَى" is a verb: after the article ت would be doubled.
            (rest[2].twice || rest[1].twice || rest[1].v === undefined || !SUN.includes(rest[2].c));
        if (article) {
          const own = rest[1].twice ? rest.slice(1) : rest.slice(2);
          const first = own[0];
          const name = named(spell([{ ...first, twice: false }, ...own.slice(1)], pause));
          const l1 = rest[1].twice || SUN.includes(first.c) || first.twice ? sound(first) : 'l';
          body = l1 + '-' + name;
          // "Alhamdu lillah" and "Alladhi" are how everyone writes these.
          if (!lead.length && open && /^ا?لحمد/.test(bare)) body = 'l' + name;
          if (!lead.length && open && /^ا?ل(ذي|تي|ذين)$/.test(bare)) body = 'l' + body.replace('-', '');
          s = lead.length ? lead.slice(0, -1).map((x) => x + ' ').join('') + lead.at(-1) + body : open || !/[aiu]$/.test(out) ? 'a' + body : ((glue = true), body);
        } else {
          body = spell(rest.slice(1), pause);
          const third = rest.find((x, i) => i > 1 && x.role === 'sound' && x.v !== undefined)?.v?.[0];
          const vowel = rest[0].v ?? (third === 'u' && !/^ا(بن|سم|مر)/.test(bare) ? 'u' : 'i');
          if (rest[1]?.twice) body = body.replace(/^(sh|th|dh|kh|gh|.)/, '$1-$1');
          s = lead.length ? lead.slice(0, -1).map((x) => x + ' ').join('') + lead.at(-1) + body : open || !/[aiu]$/.test(out) ? vowel + body : ((glue = true), body);
        }
      } else if (/^لل/.test(bare) && l[0].v === 'i' && l.length > 3) {
        // "to the …": the alif of the article is not written.
        const own = l[1].twice ? l.slice(1) : l.slice(2);
        const first = own[0];
        const l1 = l[1].twice || SUN.includes(first.c) || first.twice ? sound(first) : 'l';
        s = 'li' + l1 + (/^للذ/.test(bare) ? '' : '-') + named(spell([{ ...first, twice: false }, ...own.slice(1)], pause));
      } else {
        // "اللَّهُمَّ أْجُرْنِي": a hamza without a vowel can only be said together with the word before.
        if (rest[0].v === '' && HAMZA.includes(rest[0].c) && !open) {
          out += "'";
          glue = true;
        }
        s = [...lead, named(spell(rest, pause))].join(' ').replace(/^(wa |)bi hamd/, '$1bihamd');
      }
    }
    if (start) s = capital(s);
    out += (glue || !out || /[(\[]$/.test(out) ? '' : ' ') + s;
    open = false;
    start = false;
    tanwin = /n$/.test(l.findLast((x) => x.role === 'sound')?.v ?? '');
  });
  return out.replace(/ ([,.;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
}

/** The same letters with complete, evenly written vowel marks. Not for Quran text. */
export function tidyArabic(text) {
  return text.replace(/[\u0621-\u063a\u0640-\u0655\u0670\u0671]+/g, (word) => {
    if (!LETTER.test(word)) return word;
    const l = read(word);
    return l
      .map((x, i) => {
        const next = l[i + 1];
        const bare = x.role === 'silent' || x.role === 'long' || (x.role === 'join' && x.v === undefined) || x.c === 'آ';
        return x.c + (bare ? '' : (x.twice ? '\u0651' : '') + (x.v === undefined || (x.v === '' && !next && x.twice) ? '' : SIGN[x.v]));
      })
      .join('');
  });
}

export function gaps(text) {
  const out = [];
  for (const { t, word } of tokens(text)) if (word) {
    const l = read(t);
    if (l.missing.length) out.push(t);
  }
  return out;
}

export { strip as arabicLetters };
