'use strict';
// The character workshop: straw dummies and target boards to shoot at, the on-screen buttons, and the frame loop.
// It stands on the same ground as Level 1: the same clear morning, the same grass, and (from altar.js) the same fire on its
// plastered floor, looked at from the same height and distance
setDay();
TREE_MATS.trunk.color.set(0x7b5a3d);
// (a thin line of trees along the far side only: none between the camera and the ground, and none close in)
[...TREES].forEach((t, i) => {
  if (!(t.z > 2 || Math.hypot(t.x, t.z) < 27 || i % 2)) return;
  t.parts.forEach((m) => scene.remove(m));
  SOLIDS.splice(SOLIDS.indexOf(t.solid), 1);
  TREES.splice(TREES.indexOf(t), 1);
});
yaw = 0;
dist = 28;
pitch = 0.62;
// (here the camera may be drawn back as far as you like)
CAMLIM.dist[1] = Infinity;
// (and so that the ground is not cut away when it is, the camera sees further here than it need elsewhere)
// (it also stops seeing things nearer than half a pace: with so long a reach, measuring depth from a hand's breadth away
// left too little fineness for things lying close together far off)
cam.far = 2000;
cam.near = 0.5;
cam.updateProjectionMatrix();
// (no haze here either: from far back it greyed everything out)
scene.fog.density = 0;
// (the brother not being played holds his fire here unless told otherwise, so that what is summoned can be watched)
CALM = true;
// ---------- practice dummies and target boards ----------
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * 6.283 + 0.15,
    r = 7.2 + (i % 3) * 1.6,
    g = new THREE.Group(),
    mat = toon(0xc9a45a);
  g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  g.rotation.y = Math.atan2(-g.position.x, -g.position.z);
  scene.add(g);
  cyl(g, 0.04, 0.05, 0.6, WOOD, [0, 0.3, 0]);
  cyl(g, 0.24, 0.3, 0.85, mat, [0, 0.98, 0]);
  sph(g, 0.2, mat, [0, 1.6, 0], [1, 1.05, 1]);
  cyl(g, 0.07, 0.07, 1.0, mat, [0, 1.25, 0], [0, 0, Math.PI / 2]);
  for (const y of [0.75, 1.2]) tor(g, 0.28 - (y - 0.75) * 0.06, 0.02, WOOD, [0, y, 0], [Math.PI / 2, 0, 0]);
  dummies.push({ g, mat, home: g.position.clone(), vel: V3(), wob: 0, rest: 9, char: 0, flung: false, ft: 0 });
}
for (let i = 0; i < 7; i++) {
  const a = (i / 7) * Math.PI * 2 + 0.3,
    r = 11 + (i % 3) * 2.5,
    g = new THREE.Group();
  g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
  g.lookAt(0, 0, 0);
  scene.add(g);
  add(g, new THREE.CylinderGeometry(0.62, 0.62, 0.22, 28), [straw, face, straw], [0, 1.15, 0], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) cyl(g, 0.03, 0.03, 1.5, WOOD, [s * 0.35, 0.72, -0.25], [-0.3, 0, s * 0.12]);
  cyl(g, 0.03, 0.03, 1.5, WOOD, [0, 0.72, -0.5], [0.45, 0, 0]);
  targets.push({ g, c: V3(g.position.x, 1.15, g.position.z), n: V3(-Math.cos(a), 0, -Math.sin(a)), wob: 0 });
}
// the Night button: the same night as the level's, coming on and going over a couple of seconds
const DARK_ON = { on: false, k: 0 };
function ui() {
  const mv = who !== 'sage' ? move : SG.move;
  $('arrows').style.display = who === 'rama' ? '' : 'none';
  document.querySelector('#tabs [data-f]').textContent = who === 'sage' ? 'Lightning' : 'Rapid fire';
  document.querySelector('#tabs [data-g]').style.display = who === 'sage' ? 'none' : '';
  document
    .querySelectorAll('#tabs button, #who button')
    .forEach((b) =>
      b.classList.toggle(
        'on',
        b.dataset.w ? b.dataset.w === who : b.dataset.n ? (who !== 'sage' ? namaste : SG.namaste) : b.dataset.f ? latch : b.dataset.g ? FOLLOW : b.dataset.c ? CALM : b.dataset.t ? DARK_ON.on : b.dataset.m === mv,
      ),
    );
}
$('tabs').onclick = (e) => {
  const d = e.target.dataset;
  if (d.w) selectHero(d.w);
  else if (d.m) setMove(d.m);
  else if (d.n) toggleNam();
  else if (d.g) FOLLOW = !FOLLOW;
  else if (d.c) CALM = !CALM;
  else if (d.t) DARK_ON.on = !DARK_ON.on;
  else if (d.f) {
    latch = !latch;
    if (latch) press();
    else release();
  } else return;
  ui();
};
$('who').onclick = $('tabs').onclick;
$('summon').onclick = (e) => {
  e.stopPropagation();
  const k = e.target.dataset.k;
  if (k === 'statue') {
    // (a guard statue: set down a little way out from the fire, on the side the camera is on, facing outward; each new
    // one a step further round)
    const a = 0.5 + STATUES.length * 0.9;
    // (each one a level higher than the last, so all three can be seen side by side)
    makeStatue(Math.sin(a) * 9.5, Math.cos(a) * 9.5, a, 1 + (STATUES.length % 3));
  } else if (k === 'tower') {
    // (an archer statue: further out, and round the other way)
    const a = -0.6 - STATUES.length * 0.9;
    makeTower(Math.sin(a) * 12, Math.cos(a) * 12, a, 1 + (STATUES.length % 3));
  } else if (k === 'tataka') tkCall();
  else if (k === 'sons') {
    if (!BR && HAS_BROS) {
      BR = BROS.pair(0, -22);
      rowShow('br', true);
      brUi();
    }
  }
  else if (k) summon(k);
};
// Tataka: she is called up beyond the fire, facing it, and stays until she is sent away. Her own row of buttons says what
// she does: stand, walk (up and down a line across the far side of the fire), strike either way, or roar. "Look at her"
// puts the camera on her, and takes it off again
let TK = null;
// (where the camera looks when it is on her: her middle, not her feet)
const TK_AT = V3();
function tkCall() {
  if (TK && TATAKA.ALL.includes(TK)) return;
  // (she is the same Tataka the level has, whole, but here she does nothing until she is told to)
  const d = spawn(0, 'tataka', V3(0, 0, -13));
  d.g.rotation.y = 0;
  TK = d.tk;
  TK.F.manual = true;
  puff(tmpA.set(0, 3, -13), 0x9a5ad0, 60, 6, 0.9, -1, 2);
  rowShow('tk', true);
  tkUi();
}
function tkUi() {
  const live = TK && TATAKA.ALL.includes(TK);
  document
    .querySelectorAll('#tk button')
    .forEach((b) => b.classList.toggle('on', !!live && (b.dataset.a === 'look' ? CAM === TK_AT : b.dataset.a === 'fight' ? !TK.F.manual : b.dataset.a === TK.mode)));
}
$('tk').onclick = (e) => {
  e.stopPropagation();
  const a = e.target.dataset.a;
  if (!a || !TK || !TATAKA.ALL.includes(TK)) return;
  if (a === 'idle') {
    TK.mode = 'idle';
    TK.to = null;
  } else if (a === 'walk') {
    TK.mode = 'walk';
    TK.to = { x: TK.g.position.x > 0 ? -12 : 12, z: -13 };
    TK.onArrive = (t) => (t.to = { x: t.to.x > 0 ? -12 : 12, z: -13 });
  } else if (a === 'look') {
    CAM = CAM === TK_AT ? null : TK_AT;
    // (and from lower and nearer, so that she is seen whole and from the front)
    if (CAM) {
      pitch = 0.22;
      dist = 17;
    }
  } else if (a === 'gone') {
    if (CAM === TK_AT) CAM = null;
    TATAKA.gone(TK);
    TK = null;
    rowShow('tk', false);
  } else if (['sweep', 'slam', 'roar'].includes(a)) TATAKA.act(TK, a);
  else {
    // (a move of her fight, or the whole fight left to her)
    if (a !== 'fight' && a !== 'kill' && a !== 'stun') {
      TK.mode = 'idle';
      TK.to = null;
    }
    TATAKA.order(TK, a);
  }
  tkUi();
};
$('tk').onpointerdown = (e) => e.stopPropagation();
// The sons of Tataka, together: they are called up beyond the fire, dancing, and their own row of buttons says what
// they do. (Their fight is not here yet: this is the two of them and how they move.)
// (Their button and their row are put on the page from here, and not written into it: the page itself is kept by the
// browser from one visit to the next, and an old copy of it has neither. If the old page did not ask for their file
// at all, there is nothing to show until the page is loaded afresh, and it says so)
const HAS_BROS = typeof BROS !== 'undefined';
if (!document.querySelector('#summon [data-k=sons]')) {
  const b = document.createElement('button');
  b.dataset.k = 'sons';
  b.textContent = HAS_BROS ? 'The sons' : 'The sons (reload the page: Cmd+Shift+R)';
  $('summon').insertBefore(b, document.querySelector('#summon [data-k=statue]'));
}
if (!$('br')) {
  const d = document.createElement('div');
  d.id = 'br';
  d.style.display = 'none';
  d.innerHTML =
    '<span>The sons</span><button data-a="dance">Dance</button><button data-a="angry">Angry</button><button data-a="charge">Charge</button><button data-a="foul">Foul the fire</button><button data-a="su">Subahu falls</button><button data-a="ma">Maricha falls</button><button data-a="look">Look at them</button><button data-a="gone">Send away</button>';
  document.body.append(d);
}
// (Both rows are placed and dressed from here too, and not by the stylesheet: the browser keeps that from one visit to
// the next as well, and with an old copy of it these rows were on the page but lay unstyled underneath everything)
for (const [id, top] of [
  ['tk', 64],
  ['br', 116],
]) {
  const el = $(id);
  if (!el) continue;
  Object.assign(el.style, { position: 'fixed', right: '16px', top: top + 'px', zIndex: 5, flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: '6px', padding: '8px 10px', maxWidth: 'min(760px, calc(100vw - 32px))', background: 'rgba(22,22,24,.5)', borderRadius: '6px', backdropFilter: 'blur(5px)' });
  const sp = el.querySelector('span');
  if (sp) Object.assign(sp.style, { font: '12px Marcellus, serif', letterSpacing: '.14em', textTransform: 'uppercase', opacity: 0.7, marginRight: '4px' });
}
// (shown as a row of buttons, and hidden, by these)
const rowShow = (id, on) => ($(id).style.display = on ? 'flex' : 'none');
// (and a button for their fight, whichever copy of the page this is)
if (!document.querySelector('#br [data-a=fight]')) {
  const b = document.createElement('button');
  b.dataset.a = 'fight';
  b.textContent = 'Fight';
  $('br').insertBefore(b, document.querySelector('#br [data-a=look]'));
}
let BR = null;
const BR_AT = V3();
function brUi() {
  document.querySelectorAll('#br button').forEach((b) => b.classList.toggle('on', !!BR && (b.dataset.a === 'look' ? CAM === BR_AT : b.dataset.a === 'fight' ? !!BR.own : b.dataset.a === BR.mode)));
}
$('br').onclick = (e) => {
  e.stopPropagation();
  const a = e.target.dataset.a;
  if (!a || !BR) return;
  if (a === 'look') {
    CAM = CAM === BR_AT ? null : BR_AT;
    if (CAM) {
      pitch = 0.24;
      dist = 22;
    }
  } else if (a === 'gone') {
    if (CAM === BR_AT) CAM = null;
    BR.own ? BROS.endFight(BR) : BROS.removeDuo(BR);
    BR = null;
    rowShow('br', false);
  } else if (a === 'fight') {
    // (the two as they are in the level: they fight whoever is here, as they would there. The brothers are let shoot)
    if (BR.own) return;
    const at = BR.c.clone();
    BROS.removeDuo(BR);
    BR = BROS.fightAt(at.x, at.z);
    CALM = false;
  } else if (BR.own) {
    // (in their fight they do as they will, and are not told)
  } else if (a === 'su' || a === 'ma') BROS.cmd(BR, 'lose', a);
  else if (a === 'charge') BROS.cmd(BR, 'charge', [RAMA, LAK]);
  else BROS.cmd(BR, a);
  brUi();
};
$('br').onpointerdown = (e) => e.stopPropagation();
let fpsN = 0,
  fpsT = 0,
  shown = 0;
function frame(now) {
  fpsN++;
  if (now - fpsT >= 500) {
    $('fps').textContent = Math.round((fpsN * 1000) / (now - fpsT)) + ' fps · ' + grunts.length + ' enemies';
    fpsN = 0;
    fpsT = now;
  }
  requestAnimationFrame(frame);
  const dt = tick(now);
  heroUpdate(dt);
  shotsUpdate(dt);
  worldUpdate(dt);
  statuesUpdate(dt);
  bossesUpdate(dt);
  TATAKA.update(dt);
  if (HAS_BROS) BROS.update(dt);
  if (BR && !BR.both.length) {
    // (both ended)
    if (CAM === BR_AT) CAM = null;
    BR = null;
    rowShow('br', false);
  }
  if (BR && BR.both.length) BR_AT.set(BR.both.reduce((q, t) => q + t.g.position.x, 0) / BR.both.length, 1.6, BR.both.reduce((q, t) => q + t.g.position.z, 0) / BR.both.length);
  if (TK && !TATAKA.ALL.includes(TK)) {
    // (dead and gone)
    if (CAM === TK_AT) CAM = null;
    TK = null;
    rowShow('tk', false);
  }
  if (TK) TK_AT.set(TK.g.position.x, 2.0, TK.g.position.z);
  hearthUpdate(dt);
  if (DARK_ON.k !== (DARK_ON.on ? 1 : 0)) {
    DARK_ON.k = Math.max(0, Math.min(1, DARK_ON.k + ((DARK_ON.on ? 1 : -1) * dt) / 2));
    skyNight(DARK_ON.k);
  }
  cameraUpdate(dt);
  composer.render();
  if (!shown && T > 0.8) {
    shown = 1;
    $('load').style.opacity = 0;
    setTimeout(() => $('load').remove(), 700);
  } // the curtain lifts only once the scene has run for a moment: shaders are compiled and everything has settled
}
ui();
pickKind(0);
requestAnimationFrame(frame);
window.L = {
  TATAKA,
  BROS: typeof BROS !== 'undefined' ? BROS : null,
  br: () => BR,
  tk: () => TK,
  tkCall,
  cam: (o) => (CAM = o),
  PB,
  renderer,
  camDbg: () => [tgt.x, tgt.z, shake, cam.position.x, cam.position.y, cam.position.z].map((v) => +v.toFixed(3)),
  grunts,
  summon,
  bone,
  rama,
  pickKind,
  set: (m, f) => {
    move = m;
    firing = !!f;
    ui();
  },
  sage: (m) => {
    SG.move = m;
    ui();
  },
  SG,
  view: (y, p, d) => {
    yaw = y;
    pitch = p;
    dist = d;
  },
  pick: (w) => {
    selectHero(w);
  },
  V,
  state: () => ({
    back,
    twist: +twist.toFixed(2),
    face: +facing.toFixed(2),
    mface: +mface.toFixed(2),
    move,
    firing,
    shots: shots.length,
    hits,
    draw,
    wAim,
    wWalk,
    wRun,
  }),
};
