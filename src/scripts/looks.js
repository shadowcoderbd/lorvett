/* The looks slider on the home page. */
import { P, $, ICON, money, photo, fullName, shortType, inStock } from './store.js';
import { LOOKS } from '../data/looks.js';

const stage = $('stage'), figures = $('figures'), panel = $('panel');
const N = LOOKS.length, IMG_H = 1500;
const mod = i => ((i % N) + N) % N;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pad = v => String(v).padStart(2, '0');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover)');

let pos = 0, target = 0;       // carousel position, in looks
let zoom = 0, open = false;    // 0 = browsing, 1 = one look opened
let shown = -1;                // look currently in the panel
let W = 0, figH = 0, step = 0, shift = 0;

figures.replaceChildren();                       // the outlines from the page
const els = LOOKS.map((look, i) => {
  const el = document.createElement('div');
  el.className = 'figure';
  el.innerHTML =
    `<button class="view" aria-label="${look.title}"><img src="/images/${look.img}.webp" width="${look.w}" height="${IMG_H}" alt="" draggable="false"><img class="soft" src="/images/${look.img}-soft.webp" alt="" draggable="false"></button>` +
    look.pieces.map(([p, x, y], n) =>
      `<button class="spot" data-n="${n}" style="left:${x}%;top:min(${y}%, 100% - 17px);--n:${n}" aria-label="${fullName(P[p])}"><i>${n + 1}</i><b>${P[p].color} ${shortType(P[p])}</b></button>`).join('');
  el.querySelector('.view').addEventListener('click', e => {
    if (dragged) return;
    if (open) return closeLook();
    const d = offset(i);
    if (Math.abs(d) < .5) openLook(); else go(Math.round(pos + d));
    e.stopPropagation();
  });
  [el.sharp, el.soft] = el.querySelectorAll('img');
  const ready = () => el.classList.add('ready');
  if (el.sharp.complete) ready(); else { el.sharp.onload = () => el.sharp.decode().then(ready, ready); el.sharp.onerror = ready; }
  figures.append(el);
  return el;
});

// shortest signed distance from the centre, wrapping round the loop
function offset(i) { const d = mod(i - pos); return d > N / 2 ? d - N : d; }

function measure() {
  if (!stage.clientWidth) return;                  // another page is showing
  W = stage.clientWidth;
  const H = figures.clientHeight;
  const phone = W < 600;
  // on phones, leave room for the title above an opened look
  figH = phone ? Math.min((H - 112) / 1.13, W * 1.2) : Math.min(H * .78, W * .62);
  const floating = getComputedStyle(panel).position === 'absolute';
  step = W * (phone ? .4 : floating ? .225 : .285);
  shift = floating ? -W * .05 : 0;                 // keep clear of the cards in the corner
  els.forEach((el, i) => {
    const w = figH * LOOKS[i].w / IMG_H;
    el.style.height = figH + 'px';
    el.style.width = w + 'px';
    el.style.marginLeft = -w / 2 + 'px';
  });
  draw();
}

function draw() {
  const active = mod(Math.round(pos));
  const others = clamp(1 - zoom * 1.2, 0, 1);      // neighbours vanish before the zoom ends
  els.forEach((el, i) => {
    const d = offset(i), a = Math.abs(d), dir = Math.sign(d), on = i === active;
    const x = shift + dir * (a <= 1 ? a * step : step + (a - 1) * step * .56);
    let s = 1 - .2 * Math.min(a, 1) - .06 * Math.max(a - 1, 0);
    let o = a <= 1 ? 1 : a <= 2 ? 1 - .2 * (a - 1) : clamp(.8 * (1 - (a - 2) / .7), 0, 1);
    if (on) s *= 1 + .13 * zoom; else o *= others;
    const blur = clamp((a - .9) / .8, 0, 1);
    el.style.transform = `translate3d(${x.toFixed(2)}px,0,0) scale(${s.toFixed(4)})`;
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o < .01 ? 'hidden' : 'visible';
    el.style.zIndex = 100 - Math.round(a * 20);
    el.soft.style.opacity = blur.toFixed(3);
    el.sharp.style.opacity = clamp((1 - blur) / .4, 0, 1).toFixed(3);
    el.classList.toggle('active', on);
  });
  const at = mod(pos);
  $('bar').style.setProperty('--at', Math.min(at, N - 1).toFixed(3));
}

let auto = false;               // last move came from the timer
let last = 0, running = false;
function tick(now) {
  const dt = Math.min((now - last) / 1000, .1); last = now;
  const ease = k => calm.matches ? 1 : 1 - Math.exp(-dt * k);
  if (!drag || !dragged) pos += (target - pos) * ease(7.5);
  zoom += ((open ? 1 : 0) - zoom) * ease(9);
  const still = Math.abs(target - pos) < .0008 && Math.abs((open ? 1 : 0) - zoom) < .001;
  if (still) { pos = target; zoom = open ? 1 : 0; }
  draw();
  if (Math.abs(target - pos) < .05 && !(drag && dragged)) fillPanel(mod(target));
  if (still && !drag) running = false; else requestAnimationFrame(tick);
}
function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }

function go(to, byTimer = false) {
  if (open) return;
  auto = byTimer;
  if (!byTimer) hold(8000);
  target = to;
  if (mod(to) !== shown) emptyPanel();
  wake();
}
function emptyPanel() { shown = -1; panel.classList.remove('fill'); panel.classList.add('moving'); panel.inert = true; }

function fillPanel(i) {
  if (shown === i) return;
  shown = i;
  const look = LOOKS[i];
  $('items').innerHTML = look.pieces.map(([id], n) => {
    const p = P[id], sold = !inStock(p), to = `/product/${p.slug}/`;
    return `<li class="item${sold ? ' sold' : ''}" data-n="${n}" style="--n:${n}">
      <a class="thumb" href="${to}" tabindex="-1" aria-hidden="true"><img src="${photo(p, 1, true)}" width="84" height="84" alt=""><em>${n + 1}</em></a>
      <div><small>${sold ? 'Sold out' : p.color}</small><h3><a href="${to}">${p.name}</a></h3><p class="price">${money(p.price)}</p></div>
      ${sold ? '' : `<button class="add" data-add="${id}" aria-label="Add ${fullName(p)}">${ICON.plus}</button>`}
    </li>`;
  }).join('');
  $('items').scrollLeft = 0;
  const can = look.pieces.map(([id]) => P[id]).filter(inStock);
  const sum = can.reduce((t, p) => t + p.price, 0), all = can.length === look.pieces.length;
  $('cta').innerHTML = `${all ? 'Add full look to bag' : `Add ${can.length} pieces to bag`} <span class="cta-sum">${money(sum)}</span> ${ICON.arrow}`;
  $('cta').dataset.add = can.map(p => p.id).join();
  $('count').textContent = all ? `${can.length} pieces` : `${can.length} of ${look.pieces.length} in stock`;
  $('barName').textContent = `${pad(i + 1)} / ${pad(N)}  ${look.title}`;
  $('lookNo').textContent = `Look ${pad(i + 1)}`;
  $('lookName').textContent = look.title;
  if (!auto) $('live').textContent = `${look.title}, look ${i + 1} of ${N}`;
  els.forEach((el, k) => el.querySelectorAll('.spot').forEach(s => { s.classList.remove('on'); s.tabIndex = k === i ? 0 : -1; }));
  panel.inert = false;
  panel.classList.remove('moving', 'fill');
  void panel.offsetWidth;                          // restart the stagger
  panel.classList.add('fill');
}

function openLook() {
  if (open) return;
  target = Math.round(target); open = true;
  stage.classList.add('open');
  wake();
}
function closeLook() {
  if (!open) return;
  open = false; stage.classList.remove('open'); highlight(-1); wake();
}

// the last hotspot pointed at stays lit, on the photo and in the panel
function highlight(n) {
  if (shown < 0) return;
  els[shown].querySelectorAll('.spot').forEach((s, k) => s.classList.toggle('on', k === n));
  document.querySelectorAll('.item').forEach((s, k) => {
    s.classList.toggle('on', k === n);
    // on phones the cards sit in a row, so bring the matching one into view
    if (k === n && $('items').scrollWidth > $('items').clientWidth) $('items').scrollTo({ left: s.offsetLeft - 20, behavior: calm.matches ? 'auto' : 'smooth' });
  });
}
for (const type of ['pointerover', 'focusin', 'click']) {
  figures.addEventListener(type, e => {
    const s = e.target.closest('.spot');
    if (!s || !open) return;
    if (type === 'click') e.stopPropagation();
    highlight(+s.dataset.n);
  });
  $('items').addEventListener(type, e => {
    const it = e.target.closest('.item');
    if (it && open) highlight(+it.dataset.n);
  });
}

/* input: drag / swipe, wheel, arrows, keyboard */
let drag = null, dragged = false;
stage.addEventListener('pointerdown', e => {
  dragged = false;
  if (open || e.button || e.target.closest('.bar, .tab')) return;
  drag = { id: e.pointerId, x: e.clientX, from: pos, lx: e.clientX, lt: e.timeStamp, v: 0 };
});
stage.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  if (!dragged && Math.abs(dx) > 7) { dragged = true; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); emptyPanel(); wake(); }
  if (!dragged) return;
  const dt = Math.max(e.timeStamp - drag.lt, 1);
  drag.v = drag.v * .6 + (e.clientX - drag.lx) / dt * .4;
  drag.lx = e.clientX; drag.lt = e.timeStamp;
  pos = drag.from - dx / step;
});
function drop(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  stage.classList.remove('dragging');
  if (!dragged) return;
  const flick = e.timeStamp - d.lt < 90 ? d.v * 170 / step : 0;
  let to = Math.round(pos - flick);
  if (to === d.from && Math.abs(pos - d.from) > .18) to += Math.sign(pos - d.from);
  target = to; wake();
}
stage.addEventListener('pointerup', drop);
stage.addEventListener('pointercancel', drop);
stage.addEventListener('click', e => {
  if (open && !e.target.closest('.spot, .tab, .view')) closeLook();
});

let wheelAt = 0;
stage.addEventListener('wheel', e => {
  const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
  const pageScrolls = document.documentElement.scrollHeight > innerHeight + 4;
  if (e.ctrlKey || (!sideways && pageScrolls)) return;
  e.preventDefault();
  const delta = sideways ? e.deltaX : e.deltaY;
  if (open || Math.abs(delta) < 8 || e.timeStamp - wheelAt < 380) return;
  wheelAt = e.timeStamp; go(target + Math.sign(delta));
}, { passive: false });

$('prev').addEventListener('click', () => go(target - 1));
$('next').addEventListener('click', () => go(target + 1));
addEventListener('keydown', e => {
  if (!stage.clientWidth || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') closeLook();
  if (e.key === 'ArrowLeft') go(target - 1);
  if (e.key === 'ArrowRight') go(target + 1);
});

/* autoplay: moves on by itself, and waits while someone is using the slider */
const AUTOPLAY_MS = 4000;
let nextAt = performance.now() + AUTOPLAY_MS, playing = !calm.matches, inView = true;
function hold(ms) { nextAt = Math.max(nextAt, performance.now() + ms); }
function setPlaying(on) {
  playing = on;
  $('play').innerHTML = on ? ICON.pause : ICON.play;
  $('play').setAttribute('aria-label', on ? 'Pause slideshow' : 'Play slideshow');
  if (on) nextAt = performance.now() + 600;
}
const root = $('looks');
new IntersectionObserver(([e]) => { inView = e.intersectionRatio > .55; }, { threshold: [0, .55, 1] }).observe(stage);
for (const t of ['pointerdown', 'touchmove']) root.addEventListener(t, () => hold(8000), { passive: true });
$('items').addEventListener('scroll', () => hold(8000), { passive: true });
setInterval(() => {
  const busy = !playing || open || drag || !inView || document.hidden || !stage.clientWidth || document.querySelector('dialog[open]')
    || root.matches(':has(:focus-visible)') || (fine.matches && root.matches(':has(.figure:hover, .panel:hover, .bar:hover)'));
  if (busy) return hold(1800);
  if (performance.now() >= nextAt) { nextAt = performance.now() + AUTOPLAY_MS; go(target + 1, true); }
}, 200);
$('play').addEventListener('click', () => setPlaying(!playing));
setPlaying(playing);

new ResizeObserver(measure).observe(stage);
measure();
fillPanel(0);
