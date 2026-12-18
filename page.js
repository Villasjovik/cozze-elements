// The kitchen was built in Cozze's public configurator and captured angle by
// angle. The frames sweep slowly between two views; dragging turns it by hand.
const COUNT = 161;
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const frames = new Array(COUNT);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const START = 34;
let at = START, seen = true;

async function load(i) {
  const img = new Image();
  img.src = `kitchen/${String(i).padStart(3, '0')}.webp`;
  try { await img.decode(); frames[i] = img; } catch { /* a neighbour is drawn instead */ }
}
function nearest(i) {
  for (let d = 0; d < COUNT; d++) {
    if (frames[i - d]) return frames[i - d];
    if (frames[i + d]) return frames[i + d];
  }
}
function draw() {
  const low = Math.floor(at), rest = at - low;
  const base = nearest(low);
  if (!base) return;
  ctx.globalAlpha = 1;
  ctx.drawImage(base, 0, 0);
  if (rest > .02 && frames[low] && frames[low + 1]) {
    ctx.globalAlpha = rest;
    ctx.drawImage(frames[low + 1], 0, 0);
  }
}

const ends = [COUNT - 1, 0];
const ease = t => (1 - Math.cos(Math.PI * t)) / 2;
const tour = { step: 0, from: at, time: 0, wait: 1, held: false, last: 0 };
function move(now) {
  requestAnimationFrame(move);
  const passed = Math.min(.05, (now - tour.last) / 1000);
  tour.last = now;
  if (still.matches || tour.held || !seen || !tour.ready) return;
  if ((tour.wait -= passed) > 0) return;
  tour.time += passed;
  const length = 9 * Math.max(.5, Math.abs(ends[tour.step] - tour.from) / (COUNT - 1));
  at = tour.from + (ends[tour.step] - tour.from) * ease(Math.min(1, tour.time / length));
  draw();
  if (tour.time >= length) Object.assign(tour, { step: 1 - tour.step, from: at, time: 0, wait: .4 });
}
function turn(by) {
  at = Math.max(0, Math.min(COUNT - 1, at + by));
  Object.assign(tour, { from: at, time: 0, wait: 5 });
  draw();
}
let x;
canvas.onpointerdown = e => {
  if (e.button) return;
  canvas.setPointerCapture(e.pointerId); x = e.clientX; tour.held = true;
};
canvas.onpointermove = e => {
  if (!tour.held) return;
  turn((x - e.clientX) * 200 / canvas.clientWidth); x = e.clientX;
};
canvas.onlostpointercapture = () => { tour.held = false; turn(0); };
canvas.onkeydown = e => {
  const by = { ArrowLeft: 8, ArrowRight: -8 }[e.key];
  if (by) { turn(by); e.preventDefault(); }
};
new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);

await load(START); draw();
requestAnimationFrame(move);
// Load in the order the sweep needs them, and start moving as soon as there is a lead.
const order = [...Array(COUNT).keys()].slice(START).concat([...Array(START).keys()].reverse());
let next = 0, done = 0;
await Promise.all(Array.from({ length: 16 }, async () => {
  while (next < order.length) {
    const i = order[next++];
    if (!frames[i]) await load(i);
    if (++done === 48) tour.ready = true;
  }
}));
