// Makes src/data/airports.txt: every airport with regular flights, its place and its time zone.
//   node scripts/build-airports.mjs <airports.csv>
// airports.csv comes from https://github.com/davidmegginson/ourairports-data (public domain).
// Like build-data.mjs, this needs tz-lookup in .data-src/.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tzOf = createRequire(path.join(root, '.data-src/package.json'))('tz-lookup');

/** Lines of a CSV file, where a field in quotes may hold commas, quotes and line ends. */
function parse(text) {
  const rows = [[]];
  for (const [, field, end] of text.matchAll(/("(?:[^"]|"")*"|[^,\r\n]*)(,|\r?\n|$)/g)) {
    rows.at(-1).push(field.startsWith('"') ? field.slice(1, -1).replaceAll('""', '"') : field);
    if (end !== ',') rows.push([]);
  }
  return rows.filter((r) => r.length > 1);
}
const [head, ...lines] = parse(fs.readFileSync(process.argv[2], 'utf8'));
const SIZE = { large_airport: 0, medium_airport: 1, small_airport: 2 };
// The list names the suburb an airport lies in. These are the cities people fly to.
const TOWN = Object.fromEntries(`ADB Izmir|ANU Antigua|ATH Athens|BGY Bergamo|BRU Brussels|BSL Basel|CFU Corfu|CGN Cologne|CHQ Chania|COV Adana|DJE Djerba|DMM Dammam|DPS Bali|DXN Delhi|EBL Erbil|EDI Edinburgh
FLR Florence|FUE Fuerteventura|GOA Genoa|GOI Goa|GOT Gothenburg|GOX Goa|GWD Gwadar|HEA Herat|IAD Washington|ISB Islamabad|KNO Medan|KUL Kuala Lumpur|LIN Milan|LTN London|LYS Lyon|MRS Marseille
MRU Mauritius|MXP Milan|NAP Naples|NRT Tokyo|OTP Bucharest|SAW Istanbul|SPX Cairo|SZB Kuala Lumpur|TPE Taipei|TRN Turin|VCE Venice|VRN Verona|YUL Montreal`.split(/[|\n]/).map((x) => [x.slice(0, 3), x.slice(4)]));
const tz = [];
const rows = lines
  .map((l) => Object.fromEntries(head.map((k, i) => [k, l[i]])))
  .filter((a) => a.scheduled_service === 'yes' && /^[A-Z]{3}$/.test(a.iata_code) && a.type in SIZE && a.iata_code !== 'XXX') // XXX is a joke at the North Pole
  .sort((a, b) => SIZE[a.type] - SIZE[b.type] || (a.iata_code < b.iata_code ? -1 : 1))
  .map((a) => {
    const [lat, lon] = [+(+a.latitude_deg).toFixed(3), +(+a.longitude_deg).toFixed(3)];
    const zone = tzOf(lat, lon);
    let z = tz.indexOf(zone);
    if (z < 0) z = tz.push(zone) - 1;
    const town = TOWN[a.iata_code] ?? a.municipality.replace(/\s*[(,/].*$/, '').trim();
    return [a.iata_code, town || a.name, a.name, a.iso_country, lat, lon, z];
  });
const codes = new Set(rows.map((r) => r[0]));
if (codes.size !== rows.length) throw new Error('An airport is listed twice');
for (const code of ['CMB', 'LHR', 'JED', 'MED', 'DXB', 'JFK', 'SIN', 'KUL', 'IST', 'CGK', 'SYD']) if (!codes.has(code)) throw new Error(`${code} is missing`);
fs.writeFileSync(path.join(root, 'src/data/airports.txt'), JSON.stringify({ tz, rows }));
console.log(rows.length, 'airports,', tz.length, 'time zones');
