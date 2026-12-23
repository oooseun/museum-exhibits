// Picks, the flower, the Braille cells and the gearbox. No tracking and no server: picks live in this browser until they are emailed.
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Each idea is one of the nine pieces of the real flower.
const PETAL = 'M-36-78A86 86 0 0 1 36-78C66-110 58-145 0-182-58-145-66-110-36-78Z';
const ORANGE = '#f4762f', LEAF = '#2f8fe0';
const IDEAS = [
  { id: 'gearbox', name: 'Gearbox', full: 'Gearbox kids can drive', color: '#9a5230', at: [0, 0], kind: 'centre' },
  { id: 'braille', name: 'Braille', full: 'Spell your name in Braille', color: LEAF, at: [-92, 340], kind: 'leaf', d: 'M-22 425C-100 418-166 350-156 258-84 276-28 334-22 425Z' },
  { id: 'garden', name: 'Garden', full: 'Garden wall', color: ORANGE, turn: 0, kind: 'petal' },
  { id: 'creature', name: 'Creature', full: 'Build a creature', color: ORANGE, turn: 72, kind: 'petal' },
  { id: 'tangram', name: 'Tangram', full: 'Giant tangram', color: ORANGE, turn: 144, kind: 'petal' },
  { id: 'shadow', name: 'Shadow', full: 'Shadow match', color: ORANGE, turn: 216, kind: 'petal' },
  { id: 'bridge', name: 'Bridge', full: 'Bridge builder', color: ORANGE, turn: 288, kind: 'petal' },
  { id: 'bolts', name: 'Bolts', full: 'Giant nuts and bolts', color: '#1f8a4c', at: [0, 250], kind: 'stem', d: 'M0 104 18 134 18 372 0 414-18 372-18 134Z' },
  { id: 'repair', name: 'A repair', full: 'Fix something you already have', color: LEAF, at: [92, 340], kind: 'leaf', d: 'M22 425C100 418 166 350 156 258 84 276 28 334 22 425Z' },
];
const byId = Object.fromEntries(IDEAS.map(i => [i.id, i]));

function flowerSVG(mini) {
  const turns = [0, 72, 144, 216, 288];
  const frame = turns.map(t => `<path transform="rotate(${t})" d="M-58-48C-98-95-82-150 0-208 82-150 98-95 58-48Z"/>`).join('')
    + '<circle r="88"/><path d="M-36 60H36V400L0 456-36 400Z"/>'
    + '<path d="M0 456C-118 456-206 366-184 224-84 246-6 316 0 456Z"/><path d="M0 456C118 456 206 366 184 224 84 246 6 316 0 456Z"/>';
  const pieces = IDEAS.map(i => {
    let at = i.at, shape;
    if (i.kind === 'petal') {
      const a = (i.turn - 90) * Math.PI / 180; at = [Math.cos(a) * 124, Math.sin(a) * 124];
      shape = c => `<path class="${c}" transform="rotate(${i.turn})" d="${PETAL}"/>`;
    } else if (i.kind === 'centre') shape = c => `<circle class="${c}" r="66"/>`;
    else shape = c => `<path class="${c}" d="${i.d}"/>`;
    const dy = i.kind === 'stem' ? at[1] - 48 : at[1];
    const words = mini ? '' : `<text class="fl-name" ${i.kind === 'stem' ? `transform="translate(6 ${at[1] + 6}) rotate(-90)"` : `x="${at[0]}" y="${at[1] + 6}"`}>${i.name}</text>`
      + `<circle class="fl-knob" cx="${at[0]}" cy="${dy - 10}" r="17"/><text class="fl-num" x="${at[0]}" y="${dy - 2}"></text>`;
    const piece = i.kind === 'petal'
      ? `<g class="fl-piece" style="fill:${i.color}">${shape('')}</g>` : shape('fl-piece').replace('class', `style="fill:${i.color}" class`);
    return `<g data-id="${i.id}" class="${i.kind}"><g fill="#d8ae00">${shape('')}</g>${piece}${words}${mini ? '' : `<title>${i.full}</title>`}</g>`;
  }).join('');
  return `<svg viewBox="-212 -214 424 676" aria-hidden="true"><g fill="#f8d21c">${frame}</g>${pieces}</svg>`;
}

const STORE = 'museum-picks-2027';
let state = { picks: [], note: '' };
try { state = Object.assign(state, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch {}
state.picks = state.picks.filter(id => byId[id]);

$('#flower').innerHTML = flowerSVG(false);
$('#tray-flower').innerHTML = flowerSVG(true);
$('#chips').innerHTML = IDEAS.map(i => `<button type="button" data-id="${i.id}" aria-pressed="false"><i></i>${i.full}</button>`).join('');
$$('.pick').forEach(b => {
  const i = byId[b.dataset.id];
  b.style.setProperty('--piece', i.color);
  const box = { petal: '-66 -190 132 124', centre: '-70 -70 140 140', leaf: '-172 252 160 180', stem: '-80 100 160 318' }[i.kind];
  b.innerHTML = `<svg viewBox="${box}" aria-hidden="true">${i.kind === 'centre' ? '<circle class="slot" r="66"/>' : `<path class="slot" d="${i.d || PETAL}"/>`}</svg><span></span>`;
});

function toggle(id) {
  state.picks = state.picks.includes(id) ? state.picks.filter(p => p !== id) : [...state.picks, id];
  save(); paint();
}
function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} }
function paint() {
  const n = state.picks.length;
  $$('[data-id]').forEach(el => {
    const at = state.picks.indexOf(el.dataset.id), on = at >= 0;
    if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', on);
    else el.classList.toggle('on', on);
    const num = $('.fl-num, .chips i, i', el);
    if (num && !el.classList.contains('pick')) num.textContent = on ? at + 1 : '';
    if (el.classList.contains('pick')) $('span', el).textContent = on ? `Your pick, number ${at + 1}` : 'Pick this one';
  });
  $('#tray-text').textContent = `${n} picked`;
  trayVisible(); draft();
}
document.addEventListener('click', e => { const el = e.target.closest('[data-id]'); if (el) toggle(el.dataset.id); });

const tray = $('#tray');
let atPicker = false;
const trayVisible = () => { tray.hidden = !state.picks.length || atPicker; };
new IntersectionObserver(([e]) => { atPicker = e.isIntersecting; trayVisible(); }, { rootMargin: '0px 0px -20% 0px' }).observe($('#pick'));

const note = $('#note');
note.value = state.note;
note.addEventListener('input', () => { state.note = note.value; save(); draft(); });

function message() {
  const list = state.picks.map((id, k) => `${k + 1}. ${byId[id].full}`).join('\n');
  return `Hi Ope,\n\n${list ? `My picks for 2027, favorite first:\n${list}\n` : ''}${state.note.trim() ? `\n${state.note.trim()}\n` : ''}\n`;
}
const status = $('#status');
const ready = () => {
  if (state.picks.length || state.note.trim()) return true;
  status.textContent = 'Pick at least one piece, or write a note first.'; return false;
};
// The draft opens without a recipient, so no address sits on a public page.
const send = $('#send');
const draft = () => { send.href = `mailto:?subject=${encodeURIComponent('Exhibit picks for 2027')}&body=${encodeURIComponent(message())}`; };
send.addEventListener('click', e => {
  if (!ready()) { e.preventDefault(); return; }
  status.textContent = 'Your email should be open with the picks filled in. Add my name in the To line and send. If nothing opened, copy them and reply to my email.';
});
$('#copy').addEventListener('click', async () => {
  if (!ready()) return;
  try { await navigator.clipboard.writeText(message()); status.textContent = 'Copied. Paste it into a reply to my email.'; }
  catch { status.textContent = message(); }
});
paint();

// Braille, uncontracted: dots 1-2-3 run down the left column, 4-5-6 down the right.
const DOTS = { a: 1, b: 12, c: 14, d: 145, e: 15, f: 124, g: 1245, h: 125, i: 24, j: 245, k: 13, l: 123, m: 134, n: 1345, o: 135, p: 1234, q: 12345, r: 1235, s: 234, t: 2345, u: 136, v: 1236, w: 2456, x: 1346, y: 13456, z: 1356 };
const cells = $('#cells'), nameBox = $('#name');
function spell() {
  const word = nameBox.value.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '');
  cells.innerHTML = [...word].map(c => `<div class="cell"><b>${c.toUpperCase()}</b><span>${[1, 4, 2, 5, 3, 6].map(d => `<i class="${String(DOTS[c]).includes(d) ? 'on' : ''}"></i>`).join('')}</span></div>`).join('');
  cells.setAttribute('aria-label', word ? `${word} in Braille` : 'No letters yet');
}
nameBox.addEventListener('input', spell); spell();

// Gearbox: loads when it is near the screen, runs only while it is visible.
const LINES = [
  '3 turns of the crank, 1 turn of the wheel. Slow, and easy on the arm.',
  '5 turns of the crank, 3 turns of the wheel. Picking up speed.',
  '1 turn of the crank, 1 turn of the wheel. An even match.',
  '3 turns of the crank, 5 turns of the wheel. Fast, and harder to turn.',
];
const machine = $('#machine'), canvas = $('#gearbox'), pause = $('#pause');
let box, gear = 0, running = !calm.matches, visible = false, last = 0, spin = 0, drag = null, frame = 0;
const label = () => { pause.textContent = running ? 'Pause' : 'Crank it'; pause.setAttribute('aria-pressed', !running); };
label();
function loop(t) {
  frame = 0; if (!visible || !box) return;
  const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
  if (drag) spin = 0; else spin += ((running ? 2.6 : 0) - spin) * Math.min(1, dt * 3);
  box.advance((drag ? drag.step : spin * dt), dt); if (drag) drag.step = 0;
  box.render(); frame = requestAnimationFrame(loop);
}
const wake = () => { if (!frame && visible && box) { last = 0; frame = requestAnimationFrame(loop); } };
$$('.shifter button').forEach(b => b.addEventListener('click', () => {
  gear = +b.dataset.gear; box?.setGear(gear);
  $$('.shifter button').forEach(o => o.setAttribute('aria-pressed', o === b));
  $('#readout').textContent = LINES[gear];
}));
pause.addEventListener('click', () => { running = !running; label(); wake(); });
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, step: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (drag) { drag.step += (e.clientX - drag.x) * 0.018; drag.x = e.clientX; } });
['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { drag = null; }));
let asked = false;
new IntersectionObserver(async ([e]) => {
  if (!e.isIntersecting || asked) return; asked = true;
  try {
    const { createGearbox } = await import('./gearbox.js');
    box = createGearbox(canvas); box.setGear(gear); root.dataset.gearbox = 'ready'; wake();
    new ResizeObserver(() => { box.resize(); box.render(); }).observe(canvas);
  } catch (err) { console.warn('Gearbox model could not start:', err); machine.classList.add('flat'); }
}, { rootMargin: '600px' }).observe(machine);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(machine);
window.museum = { turns: () => box?.turns() };
