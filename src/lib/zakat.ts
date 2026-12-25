// Zakat on money, gold, silver and goods for sale. Animals and crops have rules of their own.

/** The least amount on which zakat is due, in grams of pure metal. */
export const NISAB = { gold: 85, silver: 595 };
export const RATE = 1 / 40;

export type Wealth = {
  basis: 'gold' | 'silver';
  /** Prices for one gram of the pure metal. */
  goldPrice: number;
  silverPrice: number;
  cash: number;
  gold: number;
  karat: number;
  silver: number;
  goods: number;
  shares: number;
  owed: number;
  debts: number;
  given: number;
  people: number;
  meal: number;
};
export const noWealth: Wealth = { basis: 'silver', goldPrice: 0, silverPrice: 0, cash: 0, gold: 0, karat: 22, silver: 0, goods: 0, shares: 0, owed: 0, debts: 0, given: 0, people: 1, meal: 0 };

export function zakatOf(w: Wealth) {
  const gold = w.gold * (w.karat / 24) * w.goldPrice;
  const silver = w.silver * w.silverPrice;
  const total = Math.max(0, w.cash + gold + silver + w.goods + w.shares + w.owed - w.debts);
  const nisab = w.basis === 'gold' ? NISAB.gold * w.goldPrice : NISAB.silver * w.silverPrice;
  const due = nisab > 0 && total >= nisab ? total * RATE : 0;
  return { gold, silver, total, nisab, due, left: Math.max(0, due - w.given) };
}

const DIGITS = /[٠-٩۰-۹]/g;
/** Reads an amount as people type it: "1,250.50", "1250,5", "1 250" or "١٢٥٠". */
export function parseAmount(text: string): number {
  let s = text.replace(DIGITS, (d) => String((d.charCodeAt(0) & 0xf))).replace(/٫/g, '.').replace(/[٬\s'’_]/g, '').replace(/[^\d.,]/g, '');
  const dots = s.split('.').length - 1;
  const commas = s.split(',').length - 1;
  if (dots && commas) {
    // Whichever comes last separates the decimals.
    s = s.lastIndexOf('.') > s.lastIndexOf(',') ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  } else if (commas > 1 || /,\d{3}$/.test(s)) s = s.replace(/,/g, '');
  else if (commas) s = s.replace(',', '.');
  else if (dots > 1) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? Math.min(n, 1e13) : 0;
}

/** 1234567.5 as "1,234,567.50". Whole amounts have no decimals. */
export function amountText(n: number): string {
  const [whole, part] = n.toFixed(2).split('.');
  return whole.replace(/\B(?=(\d{3})+$)/g, ',') + (part === '00' ? '' : `.${part}`);
}

const MONEY =
  'Rs:LK,PK,NP,MU ₹:IN ৳:BD Rf:MV Rp:ID RM:MY S$:SG B$:BN ฿:TH ₱:PH SAR:SA AED:AE QAR:QA KWD:KW BHD:BH OMR:OM JOD:JO IQD:IQ LBP:LB SYP:SY YER:YE EGP:EG LYD:LY TND:TN DZD:DZ MAD:MA SDG:SD ₪:IL,PS ₺:TR AFN:AF IRR:IR ₦:NG GH₵:GH KSh:KE TSh:TZ USh:UG Br:ET Sh:SO R:ZA CFA:SN,ML,NE,BF,CI,BJ,TG,GW,CM,TD,CF,GA FG:GN ₸:KZ сум:UZ сом:KG ₼:AZ ₽:RU £:GB $:US,AU,CA,NZ,GY,TT,FJ kr:SE,NO,DK CHF:CH €:DE,FR,NL,BE,ES,IT,AT,IE,FI,PT,GR,CY,MT,XK,ME,HR L:AL KM:BA ден:MK zł:PL ¥:CN,JP ₩:KR HK$:HK R$:BR';
/** The usual sign of a country's money, to begin with. */
export function currencyIn(country: string): string {
  for (const group of MONEY.split(' ')) {
    const [sign, list] = group.split(':');
    if (list?.split(',').includes(country)) return sign;
  }
  return '';
}
