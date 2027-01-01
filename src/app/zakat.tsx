import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Lattice } from '../components/Lattice';
import { Scene } from '../components/Scene';
import { Choice, Note, Page, Progress, Row, Section, Sheet, Stepper, Txt } from '../components/ui';
import { rtl, t } from '../i18n';
import { repeatText, type Reminder } from '../lib/reminders.ts';
import { amountText, currencyIn, NISAB, noWealth, parseAmount, zakatOf, type Wealth } from '../lib/zakat.ts';
import { useToday } from '../state/clock';
import { patch, set, useApp } from '../state/store';
import { F, useTheme } from '../theme';

/** Zakat worked out on the phone. Nothing typed here is sent anywhere. */
export default function Zakat() {
  const { c } = useTheme();
  const w = useApp((s) => s.zakat);
  const own = useApp((s) => s.zakatCurrency);
  const country = useApp((s) => s.place?.country ?? '');
  const sign = own ?? currencyIn(country);
  const money = (n: number) => `${sign}${/[A-Za-z\u0400-\u04ff]$/.test(sign) ? '\u00a0' : ''}${amountText(n)}`;
  const { gold, silver, total, nisab, due, left } = zakatOf(w);
  const line = (k: Keys, label: string, hint?: string, first?: boolean) => <Amount key={k} first={first} label={label} hint={hint} value={w[k]} unit={sign} onChange={(n) => patch('zakat', { [k]: n })} />;
  const metal = w.basis === 'gold' ? t('gold') : t('silver');
  return (
    <Page title={t('Zakat')}>
      <View style={[styles.card, { backgroundColor: c.wall }]}>
        <Lattice height={170} />
        {!due && <Scene scene="zakat" width={84} edge />}
        <View style={{ flex: 1 }}>
        <Txt kind="small" color={c.onWallSoft}>{due ? (w.given ? t('Left to give') : t('Your zakat')) : t('Zakat')}</Txt>
        <Txt kind="title" size={due ? 38 : 25} color={c.onWall} accessibilityLiveRegion="polite" adjustsFontSizeToFit numberOfLines={due ? 1 : 3}>
          {due ? money(left) : !total ? t('Fill in what you own') : !nisab ? t("Fill in today's price of {metal}", { metal }) : t('Nothing to give this year')}
        </Txt>
        {nisab > 0 && (
          <View style={{ gap: 8, marginTop: 12 }}>
            <Progress value={total / nisab} color={c.gold} track="#FFFFFF2B" />
            <Txt kind="small" color={c.onWallSoft}>{total >= nisab ? t('{total} is above the limit of {nisab}', { total: money(total), nisab: money(nisab) }) : t('{total} of {nisab}, from where zakat is due', { total: money(total), nisab: money(nisab) })}</Txt>
          </View>
        )}
        {due > 0 && <Txt kind="small" color={c.onWallSoft} style={{ marginTop: 4 }}>{t('One fortieth, which is 2.5%, of what you have had for a whole Islamic year.')}</Txt>}
        </View>
      </View>

      <Section title={t('The limit')}>
        <Txt kind="small" style={{ marginBottom: 12 }}>{t('Zakat is due when your wealth has been at this amount or more for one Islamic year: the price of {gold} g of gold, or of {silver} g of silver.', NISAB)}</Txt>
        <Choice label={t('The limit')} options={[{ id: 'silver', label: t('By silver') }, { id: 'gold', label: t('By gold') }]} value={w.basis} onChange={(basis) => patch('zakat', { basis })} />
        <Txt kind="small" style={{ marginTop: 10, marginBottom: 6 }}>{w.basis === 'silver' ? t('Silver gives a lower limit, so more people give and more poor people are helped.') : t('Gold gives a higher limit. Many scholars today use it for money.')}</Txt>
        {(w.basis === 'silver' || w.silver > 0) && line('silverPrice', t('Price of 1 g of silver today'))}
        {(w.basis === 'gold' || w.gold > 0) && line('goldPrice', t('Price of 1 g of pure gold today'), t('24 karat'))}
        <Txt kind="small">{t('Ask a jeweller or look at the news for the price in your country.')}</Txt>
      </Section>

      <Section title={t('What you own')}>
        {line('cash', t('Money'), t('At home and in the bank'), true)}
        <Amount label={t('Gold')} hint={gold ? `${t('Worth')} ${money(gold)}` : t('Weight in grams')} value={w.gold} unit="g" onChange={(n) => patch('zakat', { gold: n })} />
        {w.gold > 0 && (
          <View style={{ paddingBottom: 12, gap: 8 }}>
            <Choice label={t('Karat')} options={[24, 22, 21, 18].map((k) => ({ id: k, label: t('{n} karat', { n: k }) }))} value={w.karat} onChange={(karat) => patch('zakat', { karat })} />
            <Txt kind="small">{t('Gold jewellery that is worn: Hanafi scholars count it, most others do not.')}</Txt>
          </View>
        )}
        <Amount label={t('Silver')} hint={silver ? `${t('Worth')} ${money(silver)}` : t('Weight in grams')} value={w.silver} unit="g" onChange={(n) => patch('zakat', { silver: n })} />
        {line('goods', t('Goods for sale'), t('What your stock would sell for today'))}
        {line('shares', t('Shares and savings'), t('Their value today'))}
        {line('owed', t('Money others owe you'), t('Only what you expect to get back'))}
      </Section>
      <Section title={t('What you owe')}>
        {line('debts', t('Debts to pay now'), t('Bills, rent and payments that are due'), true)}
        <Txt kind="small">{t('Your home, car, furniture and tools for work are not counted.')}</Txt>
      </Section>
      {due > 0 && (
        <Section title={t('Giving it')}>
          {line('given', t('Given so far'), t('If you give it in parts'), true)}
          <Progress value={w.given / due} />
        </Section>
      )}

      <EachYear />
      <Fitr money={money} sign={sign} />
      <Receivers />

      <Section>
        <Row first icon="coins" title={t('Sign of your money')} right={<TextInput allowFontScaling={false} accessibilityLabel={t('Sign of your money')} value={own ?? sign} onChangeText={(x) => set({ zakatCurrency: x.slice(0, 5) })} style={[styles.sign, { borderColor: c.line, color: c.text }]} />} />
        <Row icon="arrow-counter-clockwise" title={t('Clear all numbers')} arrow={false} onPress={() => set({ zakat: { ...noWealth, basis: w.basis, karat: w.karat } })} />
      </Section>
      <Note icon="lock-simple">{t('These numbers stay on your phone.')}</Note>
      <Note>{t('Animals, crops, rent and pensions have rules of their own, and scholars differ on some points here. For your own case, ask someone of knowledge.')}</Note>
    </Page>
  );
}

type Keys = Exclude<keyof Wealth, 'basis'>;
/** A line with a number to fill in. */
function Amount({ label, hint, value, unit, onChange, first }: { label: string; hint?: string; value: number; unit: string; onChange: (n: number) => void; first?: boolean }) {
  const { c, fs } = useTheme();
  // While typing, the text stays as it is typed. Afterwards it is written neatly.
  const [text, setText] = useState<string | null>(null);
  return (
    <View style={[styles.line, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt style={{ fontFamily: F.medium }}>{label}</Txt>
        {hint ? <Txt kind="small">{hint}</Txt> : null}
      </View>
      <View style={[styles.box, { borderColor: text === null ? c.line : c.primary, backgroundColor: c.raised }]}>
        {unit && unit !== 'g' ? <Txt kind="small">{unit}</Txt> : null}
        <TextInput
          allowFontScaling={false}
          accessibilityLabel={`${label}${unit === 'g' ? `, ${t('grams')}` : ''}`}
          keyboardType="decimal-pad"
          inputMode="decimal"
          placeholder="0"
          placeholderTextColor={c.soft}
          selectTextOnFocus
          maxLength={18}
          value={text ?? (value ? amountText(value) : '')}
          onFocus={() => setText(value ? String(value) : '')}
          onChangeText={(x) => { setText(x); onChange(parseAmount(x)); }}
          onBlur={() => setText(null)}
          style={[styles.input, { textAlign: rtl() ? 'left' : 'right' }, { color: c.text, fontSize: fs(17), outlineStyle: 'none' } as object]}
        />
        {unit === 'g' ? <Txt kind="small">{t('g')}</Txt> : null}
      </View>
    </View>
  );
}

const ID = 'own-zakat';
/** A reminder on the same Islamic date each year. */
function EachYear() {
  const { hijri } = useToday();
  const r = useApp((s) => s.reminders.find((x) => x.id === ID));
  const make = () => {
    const mine: Reminder = {
      id: ID, group: 'own', title: t('Your zakat day'), body: t('One Islamic year has passed. Work out your zakat.'), on: true,
      when: { type: 'clock', minutes: 10 * 60 }, repeat: { type: 'hijri', m: hijri.m, d: hijri.d }, sound: 'default', vibrate: true, opens: '/zakat',
    };
    set((s) => ({ reminders: [...s.reminders, mine] }));
    router.push(`/reminder/${ID}`);
  };
  return (
    <Section title={t('Your zakat day')}>
      <Txt kind="small">{t('Give zakat on the same Islamic date every year. Many people choose a day in Ramadan.')}</Txt>
      {r ? <Row first icon="bell" title={repeatText(r.repeat, r.dayBefore)} hint={r.on ? t('The reminder is on') : t('The reminder is off')} onPress={() => router.push(`/reminder/${ID}`)} /> : <Row first icon="bell" title={t('Remind me every year')} hint={t('You choose the date')} onPress={make} />}
    </Section>
  );
}

function Fitr({ money, sign }: { money: (n: number) => string; sign: string }) {
  const { people, meal } = useApp((s) => s.zakat);
  return (
    <Section title={t('Zakat al-Fitr')}>
      <Txt kind="small" style={{ marginBottom: 6 }}>{t('At the end of Ramadan, before the Eid prayer: one sa\' of food for each person in your home, also for children (Sahih al-Bukhari 1503). That is about 2.5 to 3 kg of rice, dates or whatever people eat where you live. Hanafi scholars also allow giving its price.')}</Txt>
      <Row first title={t('People in your home')} right={<Stepper label={t('People in your home')} value={people} min={1} max={99} onChange={(n) => patch('zakat', { people: n })} />} />
      <Amount label={t('Price for one person')} hint={t('Your mosque often says how much')} value={meal} unit={sign} onChange={(n) => patch('zakat', { meal: n })} />
      <Row title={t('Food for everyone')} hint={t('About {from} to {to} kg', { from: +(people * 2.5).toFixed(1), to: people * 3 })} value={meal ? money(people * meal) : undefined} />
    </Section>
  );
}

const WHO: [string, string][] = [
  ['The poor', 'People who have less than they need'],
  ['The needy', 'People in hard times, also when they do not ask'],
  ['Those who collect it', 'The people who work to gather and give out zakat'],
  ['Those whose hearts are to be won', 'For example people who are new to Islam'],
  ['To free people', 'From slavery and captivity'],
  ['People in debt', 'Who cannot pay back what they owe'],
  ['In the way of Allah', 'Scholars differ on what this covers today'],
  ['The traveller', 'Someone stranded far from home'],
];
function Receivers() {
  const [open, setOpen] = useState(false);
  return (
    <Section title={t('Who can receive it')}>
      <Txt kind="small">{t('The Quran names eight kinds of people (9:60). You cannot give it to people you already have to support, such as your parents, your children and your wife. Other relatives in need come first.')}</Txt>
      <Row first icon="users-three" title={t('The eight')} onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title={t('Who can receive it')}>
        {WHO.map(([who, about], i) => <Row key={who} first={i === 0} title={t(who)} hint={t(about)} />)}
        <Row icon="book-open" title={t('Read the ayah')} onPress={() => { setOpen(false); router.push('/reader?s=9&a=60'); }} />
      </Sheet>
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 18, borderRadius: 24, padding: 20, marginTop: 6, overflow: 'hidden' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingVertical: 10 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 6, width: 156, minHeight: 46, borderRadius: 14, borderWidth: 1, paddingHorizontal: 12 },
  input: { flex: 1, minWidth: 0, height: 44, fontFamily: F.number, padding: 0 },
  sign: { width: 84, height: 44, borderRadius: 14, borderWidth: 1, textAlign: 'center', fontFamily: F.medium, fontSize: 16 },
});
