import { Bag, $, ICON, money, photo, fullName, DELIVERY, MAX_QTY, CHECKOUT_MODE, Live, VARIATION } from './store.js';

function render() {
  const items = Bag.items(), ok = items.filter(i => i.ok);
  if (!items.length) {
    $('bag').innerHTML = '<div class="blank"><p>Nothing in here yet.</p><a class="btn" href="/">See the looks</a> <a class="btn ghost" href="/shop/">Go to the shop</a></div>';
    return;
  }
  $('bag').innerHTML = `<div class="split">
    <ul class="lines">${items.map(i => `<li data-v="${i.v}">
      <a href="/product/${i.p.slug}/" tabindex="-1" aria-hidden="true"><img src="${photo(i.p, 1, true)}" width="120" height="136" alt=""></a>
      <div><h2><a href="/product/${i.p.slug}/">${i.p.color}</a></h2><p>${i.p.name}</p>
        ${i.ok ? '' : '<p class="err">Sold out now, so it is not in the total.</p>'}
        <label class="mini">Size <select data-size aria-label="Size of ${fullName(i.p)}">${i.p.sizes.filter(s => s[2] || s[1] === i.v).map(s => `<option value="${s[1]}"${s[1] === i.v ? ' selected' : ''}>${s[0]}</option>`).join('')}</select></label>
        <div class="qty"><button data-q="-1" aria-label="One less">${ICON.minus}</button><span aria-label="Quantity">${i.q}</span><button data-q="1" aria-label="One more"${i.q >= MAX_QTY ? ' disabled' : ''}>${ICON.plus}</button></div>
      </div>
      <div class="end"><b>${money(i.p.price * i.q)}</b><button class="link" data-q="0" aria-label="Remove ${fullName(i.p)}">Remove</button></div>
    </li>`).join('')}</ul>
    <aside class="summary"><h2>Total</h2>
      <dl><dt>${ok.reduce((t, i) => t + i.q, 0)} pieces</dt><dd>${money(Bag.subtotal())}</dd>
      <dt>Delivery</dt><dd>${money(DELIVERY.local.price)} in Rajshahi, ${money(DELIVERY.rest.price)} elsewhere</dd></dl>
      ${ok.length ? `<a class="cta" href="/checkout/"><span>Check out</span>${ICON.arrow}</a>` : ''}
      <a class="link" href="/shop/">Keep shopping</a>
    </aside></div>`;
}
$('bag').addEventListener('click', e => {
  const b = e.target.closest('[data-q]'); if (!b) return;
  const v = +b.closest('li').dataset.v, by = +b.dataset.q;
  Bag.set(v, by ? Bag.lines.find(l => l.v === v).q + by : 0);
  // keep the keyboard where it was
  ($('bag').querySelector(`li[data-v="${v}"] [data-q="${by}"]`) || $('bag').querySelector('a, button'))?.focus();
});
$('bag').addEventListener('change', e => {
  if (!e.target.matches('[data-size]')) return;
  const from = +e.target.closest('li').dataset.v, to = +e.target.value, line = Bag.lines.find(l => l.v === from);
  const other = Bag.lines.find(l => l.v === to);
  if (other) { other.q = Math.min(MAX_QTY, other.q + line.q); Bag.lines = Bag.lines.filter(l => l !== line); } else line.v = to;
  Bag.changed();
  $('bag').querySelector(`li[data-v="${to}"] select`)?.focus();
});
document.addEventListener('bag', render);
render();
if (CHECKOUT_MODE === 'live') Live.refresh().then(render, () => {});
