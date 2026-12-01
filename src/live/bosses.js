'use strict';
// What the great ones of the first level share. They are not made here: Tataka has a body, a way of moving and a fight
// all her own (see tataka.js), and so have her sons, Subahu and Maricha, together (see brothers.js). This file keeps what
// is common to them: the line a level shows when one of them does something, and the counting of Tataka's hoard.
// (It comes after the enemies. A page calls bossesUpdate each frame.)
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
    // (Tataka fights in her own way: see tataka.js)
    if (BOSS_AI[d.boss]) BOSS_AI[d.boss](d, dt);
  }
}
