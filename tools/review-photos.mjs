/* Finds customers' review photos on lorvett.com and notes which review each belongs to.
   The store's data feed leaves photos out. Run "npm run review-photos" when customers have added new ones. */
import fs from 'node:fs';
const API = 'https://lorvett.com/wp-json/wc/store/v1/products/reviews?per_page=100';
const reviews = [];
for (let page = 1, more = true; more; page++) {
  const r = await fetch(`${API}&page=${page}`);
  if (!r.ok) throw Error(`The store answered ${r.status}`);
  const list = await r.json(); reviews.push(...list); more = list.length === 100;
}
const pages = [...new Set(reviews.map(r => r.product_permalink))].filter(u => u.includes('/product/'));
const found = {};
while (pages.length) await Promise.all(pages.splice(0, 4).map(async u => {
  const r = await fetch(u);
  if (!r.ok) throw Error(`${u} answered ${r.status}`);
  for (const part of (await r.text()).split(/id="li-comment-/).slice(1)) {
    const urls = [...part.matchAll(/<a href="(https:\/\/lorvett\.com\/wp-content\/uploads\/[^"]+\.(?:jpe?g|png|webp))" class="cr-comment-a"/g)].map(m => m[1]);
    if (urls.length) found[parseInt(part)] = [...new Set(urls)];
  }
}));
fs.writeFileSync(new URL('../src/data/review-photos.json', import.meta.url), JSON.stringify(found, null, 1) + '\n');
console.log(`${Object.values(found).flat().length} photos on ${Object.keys(found).length} reviews`);
