/* Wording that is worked out from each product's facts. */
import { LOOKS } from './looks.js';

export const CATEGORIES = { hoodies: 'Hoodies', sweatshirts: 'Sweatshirts', tshirts: 'T\u2011shirts', pants: 'Pants' };

export function fit(p) {
  if (p.cat === 'pants') return 'Cut loose from hip to hem.';
  if (p.name.includes('Boxy')) return 'Dropped shoulders and a boxy body, with a full zip for layering.';
  if (p.name.startsWith('Zipper')) return 'Dropped shoulders and an easy, semi\u2011boxy body, with a full zip for layering.';
  if (p.name.startsWith('Drop')) return 'Dropped shoulders and a relaxed, boxy body. Take your usual size for the loose fit, or one down for a closer one.';
  return 'A clean, regular cut that is true to size.';
}

const FLEECE = [
  ['Wash', 'Machine wash cold, inside out, on a low spin.'],
  ['Dry', 'Lay flat. Hanging heavy fleece while wet stretches the shoulders.'],
  ['Press', 'Steam on medium. Keep the iron off the print and the brushed side.'],
  ['Store', 'Fold it flat, with the print against soft fabric. Skip wire hangers.']
];
const JERSEY = [
  ['Wash', 'Machine wash cold, inside out, with similar colours.'],
  ['Dry', 'Hang in the shade or lay flat. High heat in a dryer will shrink it.'],
  ['Press', 'Iron inside out on medium, never directly on the print.'],
  ['Store', 'Fold it flat, so the print is not pressed against itself.']
];
export const care = p => p.cat === 'tshirts' ? JERSEY : FLEECE;

// the cut-out model photo of a look, for products that lead one
export const heroOf = p => LOOKS.find(l => l.pieces[0][0] === p.id);
export const looksWith = p => LOOKS.map((l, i) => ({ ...l, i })).filter(l => l.pieces.some(([id]) => id === p.id));

// loose facts from the shop, sorted into named rows
export function specs(p) {
  const take = re => p.details.filter(d => re.test(d));
  const line = a => { const s = a.join(', '); return s && s[0].toUpperCase() + s.slice(1).toLowerCase().replace(/gsm/g, 'GSM').replace(/polyester/g, 'polyester'); };
  return [
    ['Material', line(take(/cotton|interlock/i))],
    ['Weight', line([...take(/gsm/i), ...take(/weight$/i)])],
    ['Inside', take(/brushed/i).length ? 'Brushed' : ''],
    ['Ribbing', line(take(/rib/i).map(d => d.replace(/ribbed/i, 'rib')))],
    ['Finish', line(take(/wash|shrunk/i))],
    ['Shape', line(take(/fit$|sleeve/i))]
  ].filter(r => r[1]);
}
