import { P, $, Orders, money, photo, esc, DISTRICTS, deliveryFor, notice } from './store.js';

const id = new URLSearchParams(location.search).get('id');
const o = id ? Orders.get(id) : Orders.all()[0];
function render() {
  if (!o) {
    $('order').innerHTML = '<div class="blank"><h1 class="page-title">No order to show.</h1><p>Orders appear here on the device they were placed on.</p><a class="btn" href="/shop/">Go to the shop</a></div>';
    return;
  }
  const f = o.form, rest = o.total - o.now, waiting = o.test && !o.paid;
  const district = DISTRICTS.find(d => d[0] === f.district)[1];
  $('order').innerHTML = `
    ${o.test ? '<p class="test">Test order. Nothing was charged and the shop has not received it.</p>' : ''}
    <h1 class="page-title" tabindex="-1">${waiting ? `Pay ${money(o.now)} to confirm.` : `Thank you, ${esc(f.first)}.`}</h1>
    <p class="intro-text">${waiting ? 'Scan the Bangla QR with bKash, Nagad, Rocket, Cellfin or your bank app. We hold your order for 24 hours.' : `Order ${esc(o.id)} is ${o.paid ? 'confirmed' : 'placed'}. It should take ${deliveryFor(f.district).days} to reach you once it ships. ${notice()}`}</p>
    <div class="split">
      <div>
        ${waiting ? `<div class="pay"><div class="qr"><p>Your Bangla QR appears here once payments are connected.</p></div><div><p>Amount</p><b>${money(o.now)}</b><p>Order</p><b>${esc(o.id)}</b><button class="btn" id="paid">Mark as paid (test)</button></div></div>` : ''}
        <dl class="facts"><dt>Delivering to</dt><dd>${esc(f.first)} ${esc(f.last)}<br>${esc(f.address)}<br>${esc(f.city)}, ${district}</dd>
        <dt>Contact</dt><dd>${esc(f.phone)}<br>${esc(f.email)}</dd>
        ${f.note ? `<dt>Note</dt><dd>${esc(f.note)}</dd>` : ''}
        ${!waiting ? `<dt>Payment</dt><dd>${o.paid ? `${money(o.now)} paid` : `${money(o.now)} in advance`}${rest ? `, ${money(rest)} in cash on delivery` : ''}</dd>` : ''}</dl>
        ${waiting ? '' : '<p>Need to change something? <a href="/contact/">Message us</a> before it ships.</p><a class="btn" href="/">Back to the looks</a>'}
      </div>
      <aside class="summary"><h2>Order ${esc(o.id)}</h2>
        <ul>${o.items.map(i => { const p = P[i.id]; return p ? `<li><img src="${photo(p, 1, true)}" width="56" height="64" alt=""><div>${p.color}<small>${p.name}, ${esc(i.size)}${i.q > 1 ? `, ${i.q} pieces` : ''}</small></div><b>${money(i.price * i.q)}</b></li>` : ''; }).join('')}</ul>
        <dl><dt>Pieces</dt><dd>${money(o.subtotal)}</dd><dt>Delivery</dt><dd>${money(o.delivery)}</dd><dt class="sum">Total</dt><dd class="sum">${money(o.total)}</dd>
        <dt>${o.paid ? 'Paid' : 'Pay now'}</dt><dd>${money(o.now)}</dd>${rest ? `<dt>Pay on delivery</dt><dd>${money(rest)}</dd>` : ''}</dl></aside>
    </div>`;
  $('paid')?.addEventListener('click', () => { o.paid = true; Orders.put(o); render(); scrollTo(0, 0); $('order').querySelector('h1').focus(); });
}
render();
