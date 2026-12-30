/* On every page: bag count, menu, search, size picker, messages. */
import { PRODUCTS, P, Bag, $, ICON, money, photo, fullName, shortType, inStock, esc } from './store.js';
import { CATEGORIES } from '../data/copy.js';

/* photos: stop the grey shimmer once each has arrived */
for (const t of ['load', 'error']) document.addEventListener(t, e => { if (e.target.tagName === 'IMG') e.target.classList.add('in'); }, true);
for (const i of document.images) if (i.complete) i.classList.add('in');

/* bag count */
function count() {
  const n = Bag.count(), el = $('bagCount');
  el.textContent = n; el.hidden = !n;
  $('bagLink').setAttribute('aria-label', n ? `Bag, ${n} ${n === 1 ? 'piece' : 'pieces'}` : 'Bag, empty');
}
document.addEventListener('bag', count); count();

/* time-limited notes disappear by themselves */
document.querySelectorAll('[data-until]').forEach(e => { e.hidden = new Date() > new Date(e.dataset.until + 'T23:59:59+06:00'); });

/* dialogs */
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]');
  if (o) { $(o.dataset.open).showModal(); if (o.dataset.open === 'search') find(); return; }
  if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
});
// close when the area outside is pressed
document.querySelectorAll('dialog').forEach(d => d.addEventListener('pointerdown', e => {
  const r = d.getBoundingClientRect();
  if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
}));

let hide;
export function toast(html) {
  $('toast').innerHTML = html; $('toast').classList.add('show');
  clearTimeout(hide); hide = setTimeout(() => $('toast').classList.remove('show'), 5000);
}
export function added(n) {
  toast(`${n === 1 ? 'Added to your bag.' : `${n} pieces added to your bag.`} <a href="/bag/">View bag</a>`);
  $('bagCount').classList.remove('bump'); void $('bagCount').offsetWidth; $('bagCount').classList.add('bump');
}

/* rows that fold open and shut, in every browser. In a group (.acc with named rows) opening one shuts the other. */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function fold(d, open) {
  const head = d.querySelector('summary'), from = d.offsetHeight;
  d.folding?.cancel();
  if (open) {
    if (d.dataset.group) for (const o of d.parentNode.children) if (o !== d && o.open && !o.classList.contains('shutting')) fold(o, false);
    d.open = true;
  }
  d.classList.toggle('shutting', !open);
  const edge = d.offsetHeight - d.clientHeight, to = open ? d.offsetHeight : head.offsetHeight + edge;
  const time = calm.matches ? 0 : Math.min(460, 260 + Math.abs(to - from) * .5);
  const move = d.animate({ height: [from + 'px', to + 'px'] }, { duration: time, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  d.folding = move; d.style.overflow = 'clip';
  if (open && time) for (const c of d.children) if (c !== head) c.animate({ opacity: [0, 1], transform: ['translateY(-8px)', 'none'] }, { duration: time, easing: 'ease-out' });
  return move.finished.then(() => {
    if (!open) d.open = false;
    d.classList.remove('shutting'); d.style.overflow = ''; d.folding = null;
  }, () => {});                                    // pressed again half way: the newer move takes over
}
// the browser's own grouping would shut the other row without any movement
document.querySelectorAll('details[name]').forEach(d => { d.dataset.group = d.name || d.getAttribute('name'); d.removeAttribute('name'); });
document.addEventListener('click', e => {
  const head = e.target.closest('summary'); if (!head || e.target.closest('a')) return;
  e.preventDefault();
  const d = head.parentNode; fold(d, !d.open || d.classList.contains('shutting'));
});

/* size picker: any button with data-add="id,id" */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-add]');
  if (b && b.dataset.add) pick(b.dataset.add.split(',').map(id => P[id]).filter(inStock));
});
function pick(list) {
  const total = list.reduce((t, p) => t + p.price, 0);
  $('sheet').innerHTML = `<form method="dialog">
    <header><h2 id="sheetTitle">${list.length > 1 ? 'Choose your sizes' : 'Choose a size'}</h2><button type="button" class="icon" data-close aria-label="Close">${ICON.cross}</button></header>
    <ul>${list.map(p => `<li>
      <img src="${photo(p, 1, true)}" width="76" height="86" alt="">
      <fieldset><legend>${p.name}, ${p.color}</legend><p>${money(p.price)}</p>
        <div class="chips">${p.sizes.map(([s, v, ok]) => `<label class="chip"><input type="radio" name="p${p.id}" value="${v}"${ok ? '' : ' disabled'}><span>${s}</span></label>`).join('')}</div>
      </fieldset></li>`).join('')}</ul>
    <p class="err" role="alert"></p>
    <button class="cta" type="submit"><span>Add to bag</span><span class="cta-sum">${money(total)}</span></button>
  </form>`;
  const form = $('sheet').querySelector('form');
  form.addEventListener('submit', e => {
    const chosen = list.map(p => form.elements['p' + p.id]).map(r => r.value ?? '');
    const missing = list.find((p, i) => !chosen[i]);
    if (missing) {
      e.preventDefault();
      form.querySelector('.err').textContent = list.length > 1 ? `Choose a size for the ${missing.color} ${shortType(missing).toLowerCase()}.` : 'Choose a size first.';
      form.querySelector(`[name="p${missing.id}"]:not(:disabled)`).focus();
      return;
    }
    chosen.forEach(v => Bag.add(+v));
    added(list.length);
  });
  $('sheet').showModal();
}

/* search */
const words = s => s.toLowerCase().replace(/[\u2011-]/g, '').split(/[\s,]+/).filter(Boolean);
const index = PRODUCTS.map(p => ({ p, text: words([p.name, p.color, CATEGORIES[p.cat], p.special ? 'special edition' : '', p.cat === 'tshirts' ? 'tee tees' : '', ...p.details, p.name.startsWith('Zipper') ? 'zip' : ''].join(' ')).join(' '), sizes: p.sizes.filter(s => s[2]).map(s => s[0].toLowerCase()) }));
function find() {
  const q = words($('q').value);
  const hits = index.filter(x => q.every(w => /^(m|l|xl|xxl)$/.test(w) ? x.sizes.includes(w) : x.text.includes(w))).map(x => x.p);
  const list = q.length ? hits : hits.filter(inStock).slice(0, 6);
  $('found').textContent = q.length ? `${list.length} found` : '';
  $('hits').innerHTML = list.map(p => `<li><a href="/product/${p.slug}/"><img src="${photo(p, 1, true)}" width="64" height="64" alt="" loading="lazy"><span>${p.color}<small>${p.name}</small></span><b>${inStock(p) ? money(p.price) : 'Sold out'}</b></a></li>`).join('')
    || `<li class="nohit">Nothing matches “${esc($('q').value.trim())}”. Try a colour or a type, such as hoodie.</li>`;
}
$('q').addEventListener('input', find);
$('search').querySelector('form').addEventListener('submit', e => { e.preventDefault(); $('hits').querySelector('a')?.click(); });

/* the photo you press grows into the product page (browsers with cross-page transitions) */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="/product/"]');
  if (!a) return;
  const box = a.closest('.card, .item');
  const lead = document.querySelector('.open .figure.active, .figure.active');
  const img = box?.classList.contains('item') && box.dataset.n === '0' && lead ? lead.querySelector('img') : box?.querySelector('img');
  document.querySelectorAll('[data-hero]').forEach(h => { h.style.viewTransitionName = 'none'; });
  if (img) img.style.viewTransitionName = 'hero';
});
addEventListener('pageshow', e => { if (e.persisted) { document.querySelectorAll('.card img, .figure img').forEach(i => { i.style.viewTransitionName = ''; }); document.querySelectorAll('[data-hero]').forEach(h => { h.style.viewTransitionName = ''; }); Bag.reload(); } });
// a skipped page transition is normal (slow page, hidden tab), not an error
for (const type of ['pageswap', 'pagereveal']) addEventListener(type, e => { const v = e.viewTransition; v?.ready.catch(() => {}); v?.finished.catch(() => {}); });
