/* Customer reviews, read live from the store. Products without any show what people say about the shop. */
import { $, esc } from './store.js';
import PHOTOS from '../data/review-photos.json';

const SHOP = 6, FIRST = 3;               // the store keeps reviews of the shop itself under id 6
const box = $('reviews'), id = +box.dataset.product, own = box.dataset.count > 0;
const text = html => new DOMParser().parseFromString(html.replace(/<\/p>\s*<p>|<br\s*\/?>/g, '\n'), 'text/html').body.textContent.trim();
const stars = n => `<span class="stars" role="img" aria-label="${n} out of 5 stars" style="--n:${n}"></span>`;
const when = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

async function show() {
  const list = $('reviewList');
  try {
    const res = await fetch(`/wp-json/wc/store/v1/products/reviews?product_id=${own ? id : SHOP}&per_page=100`);
    if (!res.ok) throw Error(res.status);
    const all = (await res.json()).map(r => ({ ...r, text: text(r.review), photos: PHOTOS[r.id] || [] }));
    if (!all.length) { box.hidden = true; return; }
    // the ones with something to read or see come first, newest first within each group
    all.sort((a, b) => !!(b.text || b.photos.length) - !!(a.text || a.photos.length) || b.date_created.localeCompare(a.date_created));
    const avg = all.reduce((t, r) => t + r.rating, 0) / all.length;
    $('reviewScore').innerHTML = `<b>${avg.toFixed(1)}</b>${stars(+avg.toFixed(1))}<span>${all.length} ${all.length === 1 ? 'review' : 'reviews'}${own ? '' : ' of the shop'}</span>`;
    list.innerHTML = all.map((r, i) => `<li${i >= FIRST ? ' hidden' : ''}>
      <header><b>${esc(r.reviewer)}</b>${stars(r.rating)}</header>
      ${r.text ? `<p dir="auto">${esc(r.text)}</p>` : ''}
      ${r.photos.length ? `<div class="shots">${r.photos.map(u => `<button data-photo="${esc(u)}" aria-label="Enlarge the photo from ${esc(r.reviewer)}"><img src="${esc(u)}" width="84" height="104" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
      <small>${when(r.date_created)}${r.verified ? ', verified buyer' : ''}</small></li>`).join('');
    list.querySelectorAll('.shots img').forEach(i => { i.onerror = () => i.parentNode.remove(); });
    const more = $('reviewMore');
    more.hidden = all.length <= FIRST; more.textContent = `Show all ${all.length}`;
    more.onclick = () => { const next = list.children[FIRST]; [...list.children].forEach(li => { li.hidden = false; }); more.hidden = true; next.tabIndex = -1; next.focus({ preventScroll: true }); };
  } catch {
    list.innerHTML = '<li class="failed"><p>The reviews did not load.</p><button class="link">Try again</button></li>';
    list.querySelector('button').onclick = show;
  }
}
// wait until the section is nearly on screen
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); show(); } }, { rootMargin: '500px' }).observe(box);

/* photo viewer: arrows and arrow keys go through all the customers' photos of this product */
const view = $('photo');
let shots = [], at = 0;
function turn(by) {
  at = (at + by + shots.length) % shots.length;
  const old = view.querySelector('img'), img = new Image();
  img.src = shots[at].dataset.photo; img.alt = shots[at].getAttribute('aria-label').replace('Enlarge the p', 'P');
  old.replaceWith(img);
}
box.addEventListener('click', e => {
  const b = e.target.closest('[data-photo]'); if (!b) return;
  shots = [...box.querySelectorAll('li:not([hidden]) [data-photo]')]; at = shots.indexOf(b);
  $('photoPrev').hidden = $('photoNext').hidden = shots.length < 2;
  turn(0); view.showModal();
});
$('photoPrev').addEventListener('click', () => turn(-1));
$('photoNext').addEventListener('click', () => turn(1));
view.addEventListener('keydown', e => { if (shots.length > 1 && /^Arrow(Left|Right)$/.test(e.key)) turn(e.key === 'ArrowLeft' ? -1 : 1); });
