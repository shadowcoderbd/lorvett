import { Bag, $ } from './store.js';
import { added, fold } from './ui.js';

const track = $('track'), thumbs = [...document.querySelectorAll('#thumbs button')];
const smooth = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
thumbs.forEach((b, i) => b.addEventListener('click', () => track.scrollTo({ left: i * track.clientWidth, behavior: smooth() })));
track.addEventListener('scroll', () => {
  const at = track.scrollLeft / track.clientWidth;
  thumbs.forEach((b, i) => i === Math.round(at) ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
}, { passive: true });

$('buy').addEventListener('submit', e => {
  e.preventDefault();
  const v = new FormData(e.target).get('size');
  if (!v) {
    $('sizeErr').textContent = 'Choose a size first.';
    const first = e.target.querySelector('input:not(:disabled)');
    first.focus({ preventScroll: true }); first.closest('fieldset').scrollIntoView({ block: 'center', behavior: smooth() });
    return;
  }
  Bag.add(+v); added(1);
});
$('buy').addEventListener('change', () => { $('sizeErr').textContent = ''; });
// mark the chosen size in the measurements
$('buy').addEventListener('change', e => document.querySelectorAll('[data-row]').forEach(r => r.classList.toggle('mine', r.dataset.row === e.target.dataset.size)));
document.querySelector('.guide')?.addEventListener('click', e => {
  e.preventDefault();
  const m = $('measure'), see = () => m.scrollIntoView({ block: 'nearest', behavior: smooth() });
  m.querySelector('summary').focus({ preventScroll: true });
  if (m.open) see(); else fold(m, true).then(see);
  m.scrollIntoView({ block: 'center', behavior: smooth() });
});

/* colours: show the name being pointed at. Switching colour replaces this page, so Back still leads to where you came from. */
const name = $('colourName'), own = name.textContent;
document.querySelectorAll('.colours a').forEach(a => {
  for (const t of ['pointerenter', 'focus']) a.addEventListener(t, () => { name.textContent = a.dataset.name; });
  for (const t of ['pointerleave', 'blur']) a.addEventListener(t, () => { name.textContent = own; });
  a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); if (!a.hasAttribute('aria-current')) location.replace(a.href);
  });
});
/* Back: to the page before, with its scroll position. If there is none on this site, the link goes to the category. */
$('back').addEventListener('click', e => {
  const can = window.navigation ? navigation.canGoBack : document.referrer.startsWith(location.origin + '/') && history.length > 1;
  if (can && !(e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); history.back(); }
});
