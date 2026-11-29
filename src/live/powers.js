'use strict';
// The brothers' powers. They are opened when the brahmins are freed, and paid for with merit, which the brahmins' chanting
// earns each night (see DAWN, in nights.js). Merit is never on the screen during play: it is seen only on the powers'
// own screen, which comes up by itself on a morning when there is merit to spend, and at any time with P.
// There are eight powers, each of three levels, at 1, 2 and 4 merit. Five are Rama's and three are Lakshmana's, whose
// Rama pays for and who uses them himself. Nothing depends on anything else, with one exception: fire and wind, both at
// their second level, open the Manavastra, whose first level is the learning of it. (If it has not been opened by the
// sixth morning the sage gives it, because Maricha cannot be ended without it.) A level once taken is kept.
// The screen draws each power as a chain of three circles growing out of the brother's own.
// (This file comes before the level. PW holds what the powers have changed; the level and the weapons read it.)
const PW = { fireR: 1, fireStay: 0, fireBane: false, chill: 0, windTwice: false, volleyN: 0, volleyT: 10, lakMend: false, lakWard: false, cd: 3 },
  POW_PRICE = [1, 2, 4],
  P_FIRE = 1,
  P_WIND = 2,
  P_MAN = 3,
  scaleDmg = (h, k) => (h.dmg = h.dmg.map((v) => Math.round(v * k))),
  moreHp = (h, k) => {
    const add = Math.round(h.hpMax * (k - 1));
    h.hpMax += add;
    h.hp += add;
  },
  POWERS = [
    { w: 'r', n: 'Bow', y: 9, l: ['Arrows strike a quarter harder', 'Draws and looses a fifth faster', 'Every plain shot looses two arrows'], take: [() => scaleDmg(RAMA, 1.25), () => (RAMA.pace *= 0.8), () => (RAMA.twin = (RAMA.twin || 0) + 1)] },
    { w: 'r', n: 'Fire', key: '2', y: 25, l: ['The burst reaches a third further', 'The ground burns four seconds longer', 'A heavy blow to brutes and the great ones'], take: [() => (PW.fireR = 1.33), () => (PW.fireStay = 4), () => (PW.fireBane = true)] },
    { w: 'r', n: 'Wind', key: '3', y: 47, need: () => ASTRA.have.includes(2), why: 'The sage gives the wind astra on the fourth morning, after Tataka.', l: ['Throws them back half as far again', 'What it throws is slowed for three seconds', 'A second gust follows the first'], take: [() => (WIND.push = 18), () => (PW.chill = 3), () => (PW.windTwice = true)] },
    { w: 'r', n: 'Manava', key: '4', y: 36, x0: 70, need: () => POWER.lvl[P_FIRE] >= 2 && POWER.lvl[P_WIND] >= 2, why: 'Opens when fire and wind are both at their second level.', l: ['Learns the Manavastra: one bolt that flings what it hits out of the fight', 'Passes through a whole line of them', 'Half as heavy again, and cheaper to loose'], take: [() => giveAstra(3), () => (MANAVA.pierce = true), () => ((MANAVA.dmg = 900), (KINDS[3].cost = 30))] },
    { w: 'r', n: 'Body', y: 63, l: ['A quarter more health', 'Astra power returns twice as fast', 'He mends three times as fast'], take: [() => moreHp(RAMA, 1.25), () => (RAMA.mpRegen *= 2), () => (RAMA.mend = 3)] },
    { w: 'l', n: 'Bow', y: 13, l: ['Arrows strike a quarter harder', 'Shoots from a quarter further off', 'He does not tire'], take: [() => scaleDmg(LAK, 1.25), () => (LAK.range = Math.round(LAK.range * 1.25)), () => (LAK.tireless = true)] },
    { w: 'l', n: 'Volley', y: 36, l: ['Every ten seconds, five arrows at once', 'Eight arrows', 'A volley every six seconds'], take: [() => (PW.volleyN = 5), () => (PW.volleyN = 8), () => (PW.volleyT = 6)] },
    { w: 'l', n: 'Guard', y: 59, l: ['A third more health', 'Left at a post, he mends as he stands', 'Demons near his post are slowed by a third'], take: [() => moreHp(LAK, 1.33), () => (PW.lakMend = true), () => (PW.lakWard = true)] },
  ];
POWER.lvl = POWERS.map(() => 0);
const powerLeft = () => POWER.merit - POWER.spent,
  // can level j of power i be taken now? 'can', or the reason not
  powerWhy = (i, j) => {
    const p = POWERS[i];
    if (j < POWER.lvl[i]) return 'Taken.';
    if (p.need && !p.need()) return p.why;
    if (j > POWER.lvl[i]) return 'Take the level before it first.';
    if (POW_PRICE[j] > powerLeft()) return 'Not enough merit yet. The brahmins earn more each night.';
    return 'can';
  };
function powerTake(i, j) {
  if (powerWhy(i, j) !== 'can') return false;
  POWER.lvl[i]++;
  POWER.spent += POW_PRICE[j];
  POWERS[i].take[j]();
  return true;
}
// ---------- what the powers do, where it is not a number on a brother ----------
// (set up once, by the level: the fire astra's burst and the wind's gust are wrapped, and the wind and the Manava told
// what they do to a demon of this level)
function powersInit() {
  const agni0 = agniHit,
    wind0 = windGust;
  agniHit = (p) => {
    agni0(p);
    const z = zones[zones.length - 1];
    z.r *= PW.fireR;
    z.end += PW.fireStay;
    if (PW.fireR > 1) ring(tmpA.set(p.x, 0.08, p.z), z.r, 0xff8a20, 0.5);
    // (the third level: brutes and the great ones in the burst take a heavy blow besides)
    if (PW.fireBane)
      for (const d of grunts)
        if (!d.dead && (d.br || d.boss) && Math.hypot(d.g.position.x - p.x, d.g.position.z - p.z) < z.r + 1) {
          d.dmg = 300;
          d.wob = 1;
          d.pw = -1;
        }
  };
  windGust = (o, dir) => {
    wind0(o, dir);
    if (!PW.windTwice) return;
    const at = o.clone(),
      d2 = dir.clone();
    let t = 0;
    fx.push((dt) => (t += dt) < 0.55 || (wind0(at, d2), false));
  };
  // in this level the wind is a shove and a light blow, not the heavy one it deals a straw dummy; and what the Manava
  // flings does not come back
  WIND.dmg = 40;
  WIND.onHit = (d) => PW.chill && (d.chillT = T + PW.chill);
  MANAVA.dmg = 600;
}
// how much slower a demon goes for the brothers' powers: chilled by the wind, or near Lakshmana at his post
function powerSlow(d) {
  let k = d.chillT > T ? 0.5 : 1;
  if (PW.lakWard && LAK.hp > 0 && LAK !== SEL && !FOLLOW && Math.hypot(d.g.position.x - LAK.group.position.x, d.g.position.z - LAK.group.position.z) < 7) k *= 0.67;
  return k;
}
function powersUpdate(dt) {
  // Lakshmana's volley: on his own, with demons in reach, every so often he looses several arrows at once, one at each
  // of the nearest of them. (They fly as the stone archers' do: at their mark, wherever it has got to)
  if (PW.volleyN && LAK.hp > 0 && LAK !== SEL) {
    PW.cd -= dt;
    if (PW.cd <= 0) {
      const P = LAK.group.position,
        near = grunts
          .filter((d) => !d.dead && !d.flung && !d.asleep && Math.hypot(d.g.position.x - P.x, d.g.position.z - P.z) < LAK.range)
          .sort((a, b) => Math.hypot(a.g.position.x - P.x, a.g.position.z - P.z) - Math.hypot(b.g.position.x - P.x, b.g.position.z - P.z))
          .slice(0, PW.volleyN);
      if (near.length) {
        PW.cd = PW.volleyT;
        for (const d of near) {
          const m = new THREE.Mesh(TOWER_ARROW, TOWER_ARROW_M);
          m.position.set(P.x, P.y + 1.4, P.z);
          scene.add(m);
          TOWER_SHOTS.push({ m, d, dmg: Math.round((LAK.dmg[0] + LAK.dmg[1]) / 2) });
        }
        puff(tmpA.set(P.x, P.y + 1.4, P.z), 0xfff0c8, 14, 2.4, 0.3, 0, 0.15);
      } else PW.cd = 0.5;
    }
  }
  // (left at a post, he mends as he stands)
  if (PW.lakMend && LAK.hp > 0 && LAK.hp < LAK.hpMax && LAK !== SEL && !FOLLOW) LAK.hp = Math.min(LAK.hpMax, LAK.hp + LAK.hpMax * 0.02 * dt);
  // the screen comes up by itself on a morning when there is merit to spend
  if (POWER.auto && POWER.open && powerLeft() > 0 && !LOCK && !talking() && !NIGHT.on && NIGHT.k <= 0 && (POWER.autoT = (POWER.autoT || 0) + dt) > 2.5) {
    POWER.auto = false;
    POWER.autoT = 0;
    powersShow();
  }
}
// ---------- the screen ----------
function powersShow(done) {
  if (POWER.el) return;
  if (!POWER.css) {
    POWER.css = document.createElement('style');
    POWER.css.textContent = `
    #powers { position: fixed; inset: 0; z-index: 32; display: flex; flex-direction: column; align-items: center; justify-content: safe center; gap: 14px; padding: 16px; box-sizing: border-box; overflow-y: auto;
      background: rgba(12, 12, 14, .8); color: #fff3df; font-family: var(--f, Marcellus, Georgia, serif); user-select: none; opacity: 0; transition: opacity .25s; }
    #powers.on { opacity: 1; }
    #powers h2 { margin: 0; font: 600 15px var(--f, Marcellus, Georgia, serif); letter-spacing: .22em; text-transform: uppercase; color: #ffd08a; }
    #powers .m { font: 500 20px var(--f, Marcellus, Georgia, serif); }
    #powers .g { display: flex; gap: 14px; align-items: stretch; justify-content: center; width: min(1040px, 100%); }
    #powers .g > div { background: rgba(24, 24, 26, .92); border-radius: 10px; padding: 8px 10px 4px; }
    #powers .g > div:first-child { flex: 104; } #powers .g > div:last-child { flex: 72; }
    #powers .g b { font: 600 12px var(--f, Marcellus, Georgia, serif); letter-spacing: .16em; text-transform: uppercase; color: #ffd08a; opacity: .8; }
    #powers svg { display: block; width: 100%; height: auto; max-height: 46vh; }
    #powers .info { min-height: 3.2em; width: min(760px, 100%); text-align: center; font: 500 19px/1.35 var(--f, Marcellus, Georgia, serif); }
    #powers .info small { display: block; font-size: 15px; opacity: .75; }
    #powers button { font: 600 16px var(--f, Marcellus, Georgia, serif); padding: 8px 22px; border-radius: 999px; border: none; cursor: pointer; background: #ffd08a; color: #1a1a1c; }
    #powers .e { stroke: rgba(255, 243, 223, .16); stroke-width: .5; } #powers .e.on { stroke: #ffd08a; stroke-width: .8; }
    #powers .n { cursor: pointer; } #powers .n circle { fill: #1c1c1e; stroke: rgba(255, 243, 223, .25); stroke-width: .45; }
    #powers .n.can circle { stroke: #fff3df; stroke-width: .8; } #powers .n.can:hover circle { fill: #3a3326; }
    #powers .r .n.own circle { fill: #f0a93a; stroke: #f0a93a; } #powers .l .n.own circle { fill: #58c0c2; stroke: #58c0c2; }
    #powers .n text { font: 600 3px var(--f, Marcellus, Georgia, serif); text-anchor: middle; dominant-baseline: central; fill: rgba(255, 243, 223, .45); pointer-events: none; }
    #powers .n.can text { fill: #fff3df; } #powers .n.own text { fill: #1a1a1c; }
    #powers .root circle { fill: #fff3df; } #powers .root text { fill: #1a1a1c; font: 400 3.1px var(--f, Marcellus, Georgia, serif); text-anchor: middle; dominant-baseline: central; }
    #powers .cl { fill: #fff3df; font: 400 3.6px var(--f, Marcellus, Georgia, serif); text-anchor: middle; } #powers .cl.off { fill: rgba(255, 243, 223, .4); }`;
    document.head.append(POWER.css);
  }
  const el = document.createElement('div'),
    ROM = ['I', 'II', 'III'],
    NX = (p, j) => (p.x0 || 28) + j * (p.x0 ? 13 : 18),
    S = (tag, at, txt) => '<' + tag + Object.entries(at).map(([k, v]) => ` ${k}="${v}"`).join('') + '>' + (txt === undefined ? '' : txt) + '</' + tag + '>';
  el.id = 'powers';
  el.innerHTML =
    '<h2>The brahmins’ merit</h2><div class="m"></div>' +
    '<div class="g"><div class="r"><b>Rama</b><svg viewBox="0 0 104 70"></svg></div><div class="l"><b>Lakshmana</b><svg viewBox="0 0 72 70"></svg></div></div>' +
    '<div class="info"></div><button>Done</button>';
  const [svgR, svgL] = el.querySelectorAll('svg'),
    info = el.querySelector('.info'),
    say = (i, j) => {
      const p = POWERS[i],
        s = powerWhy(i, j);
      info.innerHTML = `${p.l[j]}<small>${p.w === 'r' ? 'Rama' : 'Lakshmana'} · ${p.n} ${ROM[j]} · ${POW_PRICE[j]} merit · ${s === 'can' ? 'Click to take it' : s}</small>`;
    },
    draw = () => {
      el.querySelector('.m').textContent = powerLeft() + ' to spend';
      for (const who of ['r', 'l']) {
        let e = '',
          nd = '';
        POWERS.forEach((p, i) => {
          if (p.w !== who) return;
          const off = p.need && !p.need();
          for (let j = 0; j < 3; j++) {
            const x = NX(p, j),
              own = j < POWER.lvl[i],
              can = powerWhy(i, j) === 'can';
            if (j) e += S('line', { class: 'e' + (own ? ' on' : ''), x1: NX(p, j - 1), y1: p.y, x2: x, y2: p.y });
            else if (i === P_MAN) for (const q of [P_FIRE, P_WIND]) e += S('line', { class: 'e' + (own ? ' on' : ''), x1: NX(POWERS[q], 1), y1: POWERS[q].y, x2: x, y2: p.y });
            else e += S('line', { class: 'e' + (own ? ' on' : ''), x1: 8, y1: 35, x2: x, y2: p.y });
            nd += S('g', { class: 'n' + (own ? ' own' : can ? ' can' : ''), 'data-i': i, 'data-j': j }, S('circle', { cx: x, cy: p.y, r: 4.3 }) + S('text', { x, y: p.y }, ROM[j]));
          }
          nd += S('text', { class: 'cl' + (off ? ' off' : ''), x: NX(p, 1), y: p.y - 6.3 }, p.n);
        });
        (who === 'r' ? svgR : svgL).innerHTML = e + S('g', { class: 'root' }, S('circle', { cx: 8, cy: 35, r: 5.6 }) + S('text', { x: 8, y: 35 }, who === 'r' ? 'Rama' : 'Lak.')) + nd;
      }
    },
    close = () => {
      if (!POWER.el) return;
      POWER.el = null;
      GUARD.pause = null;
      removeEventListener('keydown', key, true);
      el.classList.remove('on');
      setTimeout(() => el.remove(), 260);
      if (done) done();
    },
    key = (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'Enter')) close();
    };
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.addEventListener('pointermove', (e) => {
    const g = e.target.closest && e.target.closest('.n');
    if (g) say(+g.dataset.i, +g.dataset.j);
  });
  el.addEventListener('click', (e) => {
    const g = e.target.closest('.n');
    if (g) {
      const i = +g.dataset.i,
        j = +g.dataset.j;
      if (powerTake(i, j)) {
        flash(tmpA.copy((POWERS[i].w === 'r' ? RAMA : LAK).group.position).setY(1.3), 0xffd08a, 10);
        draw();
      }
      say(i, j);
    } else if (e.target.tagName === 'BUTTON') close();
  });
  info.innerHTML = 'Each circle is a level. Fire and wind, both at their second, open the Manavastra.<small>Point at a circle to read it; click to take it. What is taken is kept.</small>';
  document.body.append(el);
  addEventListener('keydown', key, true);
  POWER.el = el;
  // (the level stands still behind it, as it does behind any choice)
  GUARD.pause = POWER;
  draw();
  requestAnimationFrame(() => el.classList.add('on'));
}
