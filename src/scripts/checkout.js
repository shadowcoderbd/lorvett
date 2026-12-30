import { Bag, $, ICON, money, photo, deliveryFor, placeOrder, ADVANCE, CHECKOUT_MODE, Live } from './store.js';

const form = $('checkout');
let busy = false, showItems = false;
const wide = matchMedia('(min-width: 861px)');
const val = n => form.elements[n].value.trim();

function render() {
  if (busy) return;
  const items = Bag.items().filter(i => i.ok);
  form.hidden = !items.length; $('empty').hidden = !!items.length;
  if (!items.length) return;
  const d = val('district'), sub = Bag.subtotal(), del = d ? deliveryFor(d) : null, total = sub + (del?.price || 0);
  const full = form.elements.pay.value === 'full', now = full ? total : Math.min(ADVANCE, total);
  // on phones the order folds away, so the form comes first
  const head = wide.matches ? ['<h2>Your order</h2>', ''] : [`<details${showItems ? ' open' : ''}><summary><span>Your order</span><b>${money(total)}</b></summary>`, '</details>'];
  $('summary').innerHTML = `${head[0]}
    <ul>${items.map(i => `<li><img src="${photo(i.p, 1, true)}" width="56" height="64" alt=""><div>${i.p.color}<small>${i.p.name}, ${i.size}${i.q > 1 ? `, ${i.q} pieces` : ''}</small></div><b>${money(i.p.price * i.q)}</b></li>`).join('')}</ul>
    <dl><dt>Pieces</dt><dd>${money(sub)}</dd>
    <dt>Delivery${del ? `<small>${del.days}</small>` : ''}</dt><dd>${del ? money(del.price) : 'Choose a district'}</dd>
    <dt class="sum">Total</dt><dd class="sum">${money(total)}</dd>
    ${del ? `<dt>Pay now</dt><dd>${money(now)}</dd>${total > now ? `<dt>Pay on delivery</dt><dd>${money(total - now)}</dd>` : ''}` : ''}</dl>
    ${head[1]}`;
  $('summary').querySelector('details')?.addEventListener('toggle', e => { showItems = e.target.open; });
  $('shipNote').textContent = del ? `Delivery is ${money(del.price)} and takes ${del.days}.` : 'Choose a district to see the delivery price.';
  $('fullSum').textContent = del ? money(total) : '';
  $('place').innerHTML = `<span>Place order</span>${del ? `<span class="cta-sum">${money(total)}</span>` : ''} ${ICON.arrow}`;
}

const phone = s => s.replace(/[\s()-]/g, '').replace(/^\+?88(?=01)/, '');
const RULES = {
  first: v => v ? '' : 'Enter your first name.',
  last: v => v ? '' : 'Enter your last name.',
  phone: v => /^01[3-9]\d{8}$/.test(phone(v)) ? '' : 'Enter an 11 digit mobile number, such as 01712345678.',
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email address, such as name@example.com.',
  district: v => v ? '' : 'Choose your district.',
  city: v => v ? '' : 'Enter your town or city.',
  address: v => v.length > 5 ? '' : 'Enter your house, road and area.'
};
function check(n) {
  const msg = n === 'terms' ? (form.elements.terms.checked ? '' : 'Tick the box to agree to the terms.') : RULES[n](val(n));
  $(n + '-e').textContent = msg;
  if (n !== 'terms') form.elements[n].closest('.cell').classList.toggle('good', !msg);
  form.elements[n].setAttribute('aria-invalid', !!msg);
  return !msg;
}
form.addEventListener('focusout', e => { if (RULES[e.target.name] && e.target.value) check(e.target.name); });
form.addEventListener('input', e => {
  const n = e.target.name;
  if (RULES[n] && !RULES[n](val(n)) || e.target.getAttribute('aria-invalid') === 'true') check(n); else e.target.closest('.cell')?.classList.remove('good');
  saveDraft(); });
form.addEventListener('change', e => { if (e.target.getAttribute('aria-invalid') === 'true') check(e.target.name); saveDraft(); render(); });

// keep what was typed if the page is reloaded; cleared once the order is placed
const NAMES = [...Object.keys(RULES), 'note'];
function saveDraft() { try { sessionStorage.setItem('draft', JSON.stringify(Object.fromEntries(NAMES.map(n => [n, form.elements[n].value])))); } catch { /* fine without */ } }
try { const d = JSON.parse(sessionStorage.getItem('draft')); if (d) NAMES.forEach(n => { form.elements[n].value ||= d[n] || ''; }); } catch { /* fine without */ }

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (busy) return;
  const bad = [...Object.keys(RULES), 'terms'].filter(n => !check(n));
  if (bad.length) return form.elements[bad[0]].focus();
  const data = Object.fromEntries(NAMES.map(n => [n, val(n)]));
  data.phone = phone(data.phone); data.pay = form.elements.pay.value;
  busy = true; $('place').disabled = true; $('place').textContent = 'Placing your order'; $('formErr').textContent = '';
  try {
    const order = await placeOrder(data);
    try { sessionStorage.removeItem('draft'); } catch { /* fine without */ }
    location.replace(order.next || `/order/?id=${encodeURIComponent(order.id)}`);
  } catch (err) {
    busy = false; $('place').disabled = false; render();
    $('formErr').textContent = `Your order was not placed. ${err.message}`;
  }
});
for (const n in RULES) if (val(n) && !RULES[n](val(n))) check(n);   // ticks for what is already filled in
$('place').disabled = false;
wide.addEventListener('change', render);
document.addEventListener('bag', render);
render();
if (CHECKOUT_MODE === 'live') Live.refresh().then(render, () => {});
