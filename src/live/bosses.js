'use strict';
// The three great ones of the first level: Tataka and her two sons.
//   Tataka    a yakshini with the strength of a thousand elephants, cursed into a rakshasi. Vast, slow, and she does not
//             come quietly: from far off she hurls boulders at whoever she sees, at the lamps and at the fire. Hurt to a
//             little over half her health she calls up her maya and goes unseen: only a faint grain of her shows, and the
//             dust of her footfalls. Lamplight and the altar's fire show her whole, and so does a blow. Unseen she is quicker.
//   Subahu    the bruiser. He makes for the fire and beats at it, and every so often he rains blood and flesh on the altar
//             from where he stands, which fouls the fire. He loses his temper often. Fire is his bane: the Agneyastra burns
//             him twice as fast as anyone.
//   Maricha   the trickster, lean and golden, antlered like the deer he will one day be. He keeps his distance and shoots.
//             He is never where he was (every few seconds he is somewhere else), and he makes two likenesses of himself
//             that shoot as he does and vanish at a touch. And he cannot be killed: brought to nothing he only reels. Then
//             the Manavastra, and only that, ends it: it takes him up and throws him a hundred yojanas, into the sea.
// Each is built from the demons' own body (the brute's for the first two, the archer's for Maricha), in his own colours, with
// what is his alone added at the head. (This file comes after the enemies. A page calls bossesUpdate each frame.)
FOES.tataka = { hp: 6500, dmg: [130, 160], speed: 1.7, reach: 6.0, swing: 1.9, radius: 1.1, mass: 40, aimY: 2.6, barY: 3.6 };
FOES.subahu = { hp: 30000, dmg: [110, 140], speed: 2.4, reach: 6.0, swing: 1.6, radius: 0.9, mass: 24, aimY: 2.1, barY: 3.6 };
FOES.maricha = { hp: 18000, dmg: [40, 52], speed: 3.4, reach: 13, swing: 1.5, radius: 0.45, mass: 3, aimY: 1.4, barY: 2.2 };
const bR = (a, b) => a + Math.random() * (b - a),
  BOSS_M = {},
  bossMat = (k, c, o) => BOSS_M[k] || (BOSS_M[k] = toon(c, o)),
  // a tapering limb between two points of a head's own space
  bossLimb = (g, a, b, r0, r1, m) => {
    const A = V3(...a),
      B = V3(...b),
      c = cyl(g, r1, r0, A.distanceTo(B), m, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
    c.quaternion.setFromUnitVectors(V3(0, 1, 0), B.clone().sub(A).normalize());
    return c;
  };
BOSS_MAKE.tataka = (d, seed) => {
  d.br = true;
  d.boss = 'tataka';
  d.k = 1.5;
  d.look = { skin: 0x3f6152, cloth: 0x6e1414 };
  makeGrunt(d, seed);
  // her hair: a great dark mass, wild, falling down her back in heavy locks, with a lock before each shoulder
  const h = d.headG,
    hair = bossMat('hair', 0x120c14, { rim: 0.3 }),
    bone = bossMat('bone', 0xd8cdb0, { rim: 0.4 }),
    red = bossMat('red', 0xb01c14, { rim: 0.2, emissive: 0x300402 });
  sph(h, 0.16, hair, [0, 0.07, -0.04], [1.22, 1.05, 1.2]);
  for (const [x, y, z, r, sy] of [
    [0, -0.16, -0.16, 0.13, 2.4],
    [0.13, -0.2, -0.1, 0.085, 2.6],
    [-0.13, -0.2, -0.1, 0.085, 2.6],
    [0.17, -0.14, 0.02, 0.05, 2.8],
    [-0.17, -0.14, 0.02, 0.05, 2.8],
  ])
    sph(h, r, hair, [x, y, z], [1, sy, 1]);
  // (a red mark on her brow, and a ring of bone in each ear)
  sph(h, 0.022, red, [0, 0.06, 0.128], [1, 1.5, 0.5]);
  for (const s of [-1, 1]) tor(h, 0.05, 0.012, bone, [s * 0.145, -0.07, 0.0], [0, Math.PI / 2, 0]);
  for (const o of h.children) if (o.isMesh) o.castShadow = true;
};
BOSS_MAKE.subahu = (d, seed) => {
  d.br = true;
  d.boss = 'subahu';
  d.k = 1.2;
  d.look = { skin: 0x7a2620, cloth: 0x1f2f5a };
  makeGrunt(d, seed);
  // a low crown of gold with a crest, and a gold plate on the brow
  const h = d.headG,
    gold = bossMat('gold', 0xe0a02a, { emissive: 0x3a2000, rim: 0.5 });
  tor(h, 0.118, 0.022, gold, [0, 0.075, 0], [Math.PI / 2, 0, 0]);
  cyl(h, 0.07, 0.115, 0.13, gold, [0, 0.15, 0]);
  sph(h, 0.045, gold, [0, 0.24, 0], [1, 1.3, 1]);
  sph(h, 0.04, gold, [0, 0.13, 0.11], [0.9, 1.5, 0.4]);
  for (const o of h.children) if (o.isMesh) o.castShadow = true;
};
BOSS_MAKE.maricha = (d, seed) => {
  d.ar = true;
  d.boss = 'maricha';
  d.k = 1.25;
  d.look = { skin: 0xc29a48, cloth: 0x1f4a3a };
  makeGrunt(d, seed);
  // antlers: a beam rising from each side of the brow and leaning out, with three tines
  const h = d.headG,
    horn = bossMat('antler', 0xe8dcc0, { rim: 0.4 });
  for (const s of [-1, 1]) {
    const a = [s * 0.07, 0.09, 0.0],
      b = [s * 0.17, 0.3, -0.03],
      c = [s * 0.2, 0.5, -0.06];
    bossLimb(h, a, b, 0.022, 0.017, horn);
    bossLimb(h, b, c, 0.017, 0.006, horn);
    bossLimb(h, [s * 0.12, 0.2, -0.01], [s * 0.1, 0.33, 0.1], 0.014, 0.004, horn);
    bossLimb(h, b, [s * 0.3, 0.38, -0.02], 0.014, 0.004, horn);
    bossLimb(h, [s * 0.185, 0.4, -0.045], [s * 0.1, 0.5, -0.09], 0.012, 0.004, horn);
  }
  for (const o of h.children) if (o.isMesh) o.castShadow = true;
};
// what a level shows in its instruction line for a moment (where there is one)
function bossSay(t, secs = 7) {
  if (typeof WAVE === 'undefined') return;
  WAVE.msg = t;
  clearTimeout(bossSay.t);
  bossSay.t = setTimeout(() => WAVE.msg === t && (WAVE.msg = ''), secs * 1000);
}
const BOSS_STONE = new THREE.DodecahedronGeometry(0.75, 0),
  nearHero = (P) => {
    let b = null,
      bd = 1e9;
    for (const h of HEROES) {
      const l = h.hp === undefined || h.hp > 0 ? Math.hypot(h.group.position.x - P.x, h.group.position.z - P.z) : 1e9;
      if (l < bd) (bd = l), (b = h);
    }
    return [b, bd];
  };
const BOSS_AI = {
  tataka(d, dt) {
    const P = d.g.position;
    if (!d.b) {
      d.b = { cd: 3, step: 0, seen: 0 };
      bossSay('Tataka comes. The ground shakes under her.');
    }
    const B = d.b;
    // boulders, at the nearest brother if he is in her sight, else at the fire
    B.cd -= dt;
    if (B.cd <= 0) {
      const [h, hd] = nearHero(P),
        tx = h && hd < 30 ? h.group.position.x : 0,
        tz = h && hd < 30 ? h.group.position.z : 0,
        l = Math.hypot(tx - P.x, tz - P.z);
      if (l > 7 && l < 34) {
        B.cd = d.unseen ? 2.6 : 3.4;
        const m = new THREE.Mesh(BOSS_STONE, bossMat('stone', 0x8f887a, { rim: 0.2 })),
          a = Math.random() * 6.283,
          r = Math.random() * 1.2,
          to = V3(tx + Math.cos(a) * r, 0, tz + Math.sin(a) * r);
        to.y = groundY(to.x, to.z);
        m.position.set(P.x, P.y + 4.4, P.z);
        m.castShadow = true;
        scene.add(m);
        STONES.push({ m, gy: to.y, from: m.position.clone(), to, t: 0, by: d, dmg: [60, 80], spin: V3(2, 3, 1) });
        puff(m.position, 0xb9a88a, 12, 2, 0.5, 2, 0.3);
      } else B.cd = 0.6;
    }
    // her maya: below a little over half her health she goes unseen
    if (!d.unseen && d.hp < d.hp0 * 0.55) {
      d.unseen = true;
      bossSay('Tataka is gone from sight. Watch the dust, and the lamplight.', 9);
      puff(tmpA.set(P.x, P.y + 2.5, P.z), 0x6a5a8a, 60, 4, 1.2, 0, 0.6);
    }
    if (d.unseen) {
      if (d.wob > 0.3) B.seen = 0.5;
      B.seen -= dt;
      let lit = B.seen > 0 || Math.hypot(P.x, P.z) < 8;
      if (typeof LAMPS !== 'undefined') for (const l of LAMPS) if (l.lit && Math.hypot(l.x - P.x, l.z - P.z) < 7) lit = true;
      for (const m of d.mats) if (m.userData.dis) m.userData.dis.value += ((lit ? 0 : 0.84) - m.userData.dis.value) * Math.min(1, dt * 5);
      d.slowK = (d.slowK || 1) * 1.35;
      if ((B.step -= dt) <= 0) {
        B.step = 0.42;
        puff(tmpA.set(P.x + bR(-0.5, 0.5), P.y + 0.1, P.z + bR(-0.5, 0.5)), 0xcbb48a, 10, 1.6, 0.6, 2, 0.35);
      }
    }
  },
  subahu(d, dt) {
    const P = d.g.position;
    if (!d.b) {
      d.b = { rain: 6, fx: 0 };
      bossSay('Subahu and Maricha: the sons of Tataka have come for the fire.', 8);
    }
    const B = d.b;
    if (!d.rage && !d.rageCd && Math.random() < dt * 0.25) rageOn(d);
    // the rain of blood on the altar
    B.rain -= dt;
    if (B.rain <= 0) {
      B.rain = 7;
      B.fx = 2.2;
      bossSay('Subahu rains blood on the altar. The fire is fouled while he lives.', 6);
      if (typeof fireHurt === 'function') fireHurt(6);
    }
    if (B.fx > 0) {
      B.fx -= dt;
      for (let i = 0; i < 3; i++) puff(tmpA.set(bR(-2.2, 2.2), 5 + bR(0, 2), bR(-2.2, 2.2)), 0x9a1410, 1, 0.3, 0.9, 16, 0.14);
    }
  },
  maricha(d, dt) {
    const P = d.g.position;
    if (!d.b) d.b = { blink: 5, split: 9, kids: [] };
    const B = d.b;
    if (d.illusion) return;
    if (d.down) {
      // brought to nothing, he only reels: slowed, and no longer anywhere but here
      d.slowK = (d.slowK || 1) * 0.3;
      if (!B.told) {
        B.told = true;
        bossSay('Maricha will not die. Only the Manavastra can end it: press 4.', 12);
      }
      if (Math.random() < dt * 8) puff(tmpA.set(P.x + bR(-0.4, 0.4), P.y + bR(0.4, 1.8), P.z + bR(-0.4, 0.4)), 0xbfe6ff, 1, 0.6, 0.5, -1, 0.2);
      return;
    }
    // never where he was
    if ((B.blink -= dt) <= 0) {
      B.blink = 7;
      puff(tmpA.set(P.x, P.y + 1.2, P.z), 0xe8c060, 30, 3, 0.6, 0, 0.4);
      const a = Math.random() * 6.283,
        r = 17 + Math.random() * 8;
      P.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      // (onto open ground: never into a wall or a house)
      if (typeof navOpen === 'function' && NAV.wall) {
        const c = navOpen(navCell(P.x, P.z));
        if (c >= 0) P.set(NAV.x0 + (c % NAV.w) + 0.5, 0, NAV.z0 + (c - (c % NAV.w)) / NAV.w + 0.5);
      }
      puff(tmpA.set(P.x, 1.2, P.z), 0xe8c060, 30, 3, 0.6, 0, 0.4);
      ring(tmpA.setY(0.08), 1.4, 0xe8c060, 0.5);
    }
    // two likenesses, that vanish at a touch
    B.kids = B.kids.filter((k) => grunts.includes(k) && !k.dead);
    if ((B.split -= dt) <= 0 && B.kids.length < 2 && typeof waveDemon === 'function') {
      B.split = 14;
      for (let i = B.kids.length; i < 2; i++) {
        const n = WAVE.live.length;
        waveDemon('maricha', 0);
        const k = WAVE.live[n];
        if (!k) break;
        const a = Math.random() * 6.283;
        k.illusion = true;
        k.hpK = 1 / FOES.maricha.hp;
        k.dmgK = 0.3;
        k.g.position.set(P.x + Math.cos(a) * 4, 0, P.z + Math.sin(a) * 4);
        if (typeof navOpen === 'function' && NAV.wall) {
          const c = navOpen(navCell(k.g.position.x, k.g.position.z));
          if (c >= 0) k.g.position.set(NAV.x0 + (c % NAV.w) + 0.5, 0, NAV.z0 + (c - (c % NAV.w)) / NAV.w + 0.5);
        }
        puff(tmpA.set(k.g.position.x, 1.2, k.g.position.z), 0xe8c060, 24, 3, 0.6, 0, 0.4);
        B.kids.push(k);
      }
    }
  },
};
function bossesUpdate(dt) {
  if (HOLD_FOES) return;
  for (const d of grunts) {
    if (!d.boss || d.hp === undefined) continue;
    if (d.dead) {
      // Tataka's hoard: what she carried is counted when she falls
      if (d.boss === 'tataka' && !d.hoard && typeof coinToCounter === 'function') {
        d.hoard = true;
        for (let i = 0; i < 10; i++) coinToCounter(tmpB.set(d.g.position.x + bR(-1, 1), d.g.position.y + 1.5, d.g.position.z + bR(-1, 1)), DAWN.hoard / 10, 0.3 + i * 0.09);
      }
      continue;
    }
    // (Maricha cannot be killed, only thrown: see the damage in gruntUpdate)
    d.undying = d.boss === 'maricha' && !d.illusion;
    BOSS_AI[d.boss](d, dt);
  }
}
