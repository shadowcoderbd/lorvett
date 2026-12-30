/* Shop settings, bag and orders. Used by every page. */
import PRODUCTS from '../data/products.json';
export { PRODUCTS };

/* 'test': the whole checkout works, but orders stay in this browser and nothing is charged.
   'live': orders go to the WooCommerce store at lorvett.com, through worker/index.js. */
export const CHECKOUT_MODE = 'test';

export const DELIVERY = { local: { district: 'BD-54', price: 80, days: '1 to 2 business days' }, rest: { price: 140, days: '2 to 4 business days' } };
export const ADVANCE = 200;          // paid up front by Bangla QR, taken off the total
export const MAX_QTY = 10;
export const NOTICE = { until: '2027-01-04', text: 'Orders placed up to 4 January ship from 6 January.' };

export const DISTRICTS = 'BD-05 Bagerhat,BD-01 Bandarban,BD-02 Barguna,BD-06 Barishal,BD-07 Bhola,BD-03 Bogura,BD-04 Brahmanbaria,BD-09 Chandpur,BD-10 Chattogram,BD-12 Chuadanga,BD-11 Cox\'s Bazar,BD-08 Cumilla,BD-13 Dhaka,BD-14 Dinajpur,BD-15 Faridpur,BD-16 Feni,BD-19 Gaibandha,BD-18 Gazipur,BD-17 Gopalganj,BD-20 Habiganj,BD-21 Jamalpur,BD-22 Jashore,BD-25 Jhalokati,BD-23 Jhenaidah,BD-24 Joypurhat,BD-29 Khagrachhari,BD-27 Khulna,BD-26 Kishoreganj,BD-28 Kurigram,BD-30 Kushtia,BD-31 Lakshmipur,BD-32 Lalmonirhat,BD-36 Madaripur,BD-37 Magura,BD-33 Manikganj,BD-39 Meherpur,BD-38 Moulvibazar,BD-35 Munshiganj,BD-34 Mymensingh,BD-48 Naogaon,BD-43 Narail,BD-40 Narayanganj,BD-42 Narsingdi,BD-44 Natore,BD-45 Nawabganj,BD-41 Netrakona,BD-46 Nilphamari,BD-47 Noakhali,BD-49 Pabna,BD-52 Panchagarh,BD-51 Patuakhali,BD-50 Pirojpur,BD-53 Rajbari,BD-54 Rajshahi,BD-56 Rangamati,BD-55 Rangpur,BD-58 Satkhira,BD-62 Shariatpur,BD-57 Sherpur,BD-59 Sirajganj,BD-61 Sunamganj,BD-60 Sylhet,BD-63 Tangail,BD-64 Thakurgaon'
  .split(',').map(d => [d.slice(0, 5), d.slice(6)]);

/* ---------- helpers shared by every file ---------- */
export const $ = id => document.getElementById(id);
export const P = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
export const money = v => '৳' + v.toLocaleString('en-US');
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const fullName = p => `${p.name}, ${p.color}`;
export const shortType = p => p.cat === 'tshirts' ? 'Tee' : p.cat === 'pants' ? 'Sweatpants' : p.cat === 'sweatshirts' ? 'Sweatshirt' : p.name.startsWith('Zipper') ? 'Zipper' : 'Hoodie';
export const photo = (p, n, small) => `/images/p${p.id}-${n}${small ? '-s' : ''}.webp`;
export const inStock = p => p.sizes.some(s => s[2]);
export const notice = () => new Date() < new Date(NOTICE.until + 'T23:59:59+06:00') ? NOTICE.text : '';

const line = (d, w = 16) => `<svg width="${w}" height="${w}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICON = {
  plus: line('M8 1v14M1 8h14'), minus: line('M1 8h14'), cross: line('M2 2l12 12M14 2L2 14'),
  pause: line('M5 3v10M11 3v10', 14), play: line('M4 2.500v11l9-5.500z', 14),
  arrow: '<svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 6h23M18 1l5 5-5 5"/></svg>'
};

export const save = (key, v) => { try { localStorage.setItem('lorvett.' + key, JSON.stringify(v)); } catch { /* private mode: keep going in memory */ } };
export const load = (key, fallback) => { if (typeof window === 'undefined') return fallback; try { return JSON.parse(localStorage.getItem('lorvett.' + key)) ?? fallback; } catch { return fallback; } };

/* ---------- bag: [{ v: variation id, q: quantity }] ---------- */
export const VARIATION = {};
PRODUCTS.forEach(p => p.sizes.forEach(s => { VARIATION[s[1]] = { p, size: s[0], row: s }; }));

export const Bag = {
  lines: load('bag', []).filter(l => VARIATION[l.v] && l.q > 0),
  items() { return this.lines.map(l => ({ ...VARIATION[l.v], v: l.v, q: l.q, ok: !!VARIATION[l.v].row[2] })); },
  count() { return this.lines.reduce((t, l) => t + l.q, 0); },
  subtotal() { return this.items().reduce((t, i) => t + (i.ok ? i.p.price * i.q : 0), 0); },
  set(v, q) {
    const l = this.lines.find(x => x.v === v);
    if (q <= 0) this.lines = this.lines.filter(x => x.v !== v);
    else if (l) l.q = Math.min(q, MAX_QTY);
    else this.lines.push({ v, q: Math.min(q, MAX_QTY) });
    this.changed();
  },
  add(v, q = 1) { this.set(v, (this.lines.find(x => x.v === v)?.q || 0) + q); },
  clear() { this.lines = []; this.changed(); },
  reload() { this.lines = load('bag', []).filter(l => VARIATION[l.v]); document.dispatchEvent(new Event('bag')); },
  changed() { save('bag', this.lines); document.dispatchEvent(new Event('bag')); }
};
// keep several open tabs in step
if (typeof window !== 'undefined') addEventListener('storage', e => { if (e.key === 'lorvett.bag') Bag.reload(); });

export const deliveryFor = district => district === DELIVERY.local.district ? DELIVERY.local : DELIVERY.rest;

/* ---------- orders ---------- */
export const Orders = {
  all: () => load('orders', []),
  get(id) { return this.all().find(o => o.id === id); },
  put(order) { save('orders', [order, ...this.all().filter(o => o.id !== order.id)].slice(0, 20)); }
};

// form: { first, last, phone, email, district, city, address, note, pay: 'advance' | 'full' }
export async function placeOrder(form) {
  const items = Bag.items().filter(i => i.ok);
  const subtotal = Bag.subtotal(), delivery = deliveryFor(form.district).price, total = subtotal + delivery;
  const order = {
    form, subtotal, delivery, total, now: form.pay === 'full' ? total : Math.min(ADVANCE, total),
    items: items.map(i => ({ id: i.p.id, v: i.v, size: i.size, q: i.q, price: i.p.price })),
    at: Date.now(), paid: false, test: CHECKOUT_MODE !== 'live'
  };
  if (order.test) order.id = 'TEST-' + String(Date.now()).slice(-6);
  else {
    const res = await Live.checkout(order);
    order.id = String(res.order_id);
    order.next = res.payment_result?.redirect_url || '';
  }
  Orders.put(order);
  Bag.clear();
  return order;
}

/* ---------- WooCommerce Store API, used only in live mode ---------- */
export const Live = {
  token: '',
  async call(path, body) {
    const r = await fetch('/wp-json/wc/store/v1' + path, {
      method: body ? 'POST' : 'GET', credentials: 'omit',
      headers: { 'Content-Type': 'application/json', ...(this.token && { 'Cart-Token': this.token }) },
      body: body && JSON.stringify(body)
    });
    this.token = r.headers.get('Cart-Token') || this.token;
    const data = await r.json();
    if (!r.ok) throw new Error(String(data.message || 'The store did not accept the order.').replace(/<[^>]+>/g, ''));
    return data;
  },
  async cart(order) {
    const f = order.form;
    const address = { first_name: f.first, last_name: f.last, address_1: f.address, address_2: '', city: f.city, state: f.district, postcode: '', country: 'BD', phone: f.phone };
    this.token = '';
    await this.call('/cart');
    for (const i of order.items) await this.call('/cart/add-item', { id: i.v, quantity: i.q });
    const billing = { ...address, email: f.email };
    const cart = await this.call('/cart/update-customer', { billing_address: billing, shipping_address: address });
    if (+cart.totals.total_price !== order.total) throw new Error(`The store now totals this order at ${money(+cart.totals.total_price)}. Reload the page to get current prices.`);
    return { address, billing };
  },
  async checkout(order) {
    const { address, billing } = await this.cart(order);
    return this.call('/checkout', { billing_address: billing, shipping_address: address, customer_note: order.form.note, payment_method: order.form.pay === 'full' ? 'ris_smartqr' : 'cod', payment_data: [] });
  },
  // current prices and stock replace the ones saved in data.js
  async refresh() {
    for (const v of await this.call('/products?type=variation&per_page=100')) {
      const known = VARIATION[v.id];
      if (known) { known.row[2] = +v.is_in_stock; known.p.price = +v.prices.price; }
    }
  }
};
