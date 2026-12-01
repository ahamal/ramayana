'use strict';
// The fort: what the masons raise round the hermitage once they are free.
// Rama does not design it and does not pay for it. He chooses one of three plans, once, and the masons build it: its first
// walls at once, its second stage on the fourth morning, and on the fifth they dress every wall in finer stone, which
// makes it twice as strong. Whatever is broken in a night stands again at dawn.
// Each plan has sixteen plinths in eight pairs, and what stands on a plinth is fixed by the plan: mace-bearers in pairs at
// the openings, as a temple's door-guardians stand, and archers in pairs behind the walls. A plinth is a place to build
// like a lamp's platform (see the level's SITES): stand at it and hold fire. The first holding stands the guardian there;
// the next two raise him a level each, for twice the price each time (GUARD_COST).
//   the Star    an eight-pointed star; every other notch is a gate, so the walls close in on whoever enters
//   the Ring    an inner ring with gates north and south and, later, an outer one with gates east and west
//   the Lotus   four petals, each closed over a lamp, with an open mouth between each two
// (This file comes after the statues and before the level. Everything here is in the level's own measure: x east, z south,
// angles in degrees counted from south round toward east, so that pol(a, r) is r paces from the fire in direction a.)
const GUARD_COST = [5, 10, 20],
  RAMPART = { hp: 2000, dressed: 4000, h: 1.5 },
  FORT = { plan: -1, stage: 0, dressed: false, walls: [], slots: [], mats: null },
  pol = (a, r) => [Math.sin((a * Math.PI) / 180) * r, Math.cos((a * Math.PI) / 180) * r];
const FORT_PLANS = (() => {
  const add2 = (c, t, d) => [
      [c[0] + t[0] * d, c[1] + t[1] * d],
      [c[0] - t[0] * d, c[1] - t[1] * d],
    ],
    // (a wall from a to b, stopped short of b by so much)
    short = (a, b, cut) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [a[0], a[1], b[0] + ((a[0] - b[0]) * cut) / l, b[1] + ((a[1] - b[1]) * cut) / l];
    },
    star = () => {
      const P = (k) => pol(45 * k, 24),
        N = (k) => pol(22.5 + 45 * k, 18.4),
        gates = [1, 5, 3, 7],
        w = [],
        maces = [],
        archs = [];
      for (let k = 0; k < 8; k++) {
        const g = gates.includes(k) ? 3.2 : 0;
        w.push([1, ...short(P(k), N(k), g)], [1, ...short(P(k + 1), N(k), g)]);
      }
      for (const k of gates) {
        const a = 22.5 + 45 * k,
          [m1, m2] = add2(pol(a, 16.4), pol(a + 90, 1), 3.3);
        maces.push(['statue', 1, [...m1, a], [...m2, a]]);
        archs.push(['tower', 2, [...pol(45 * k, 19.6), 45 * k], [...pol(45 * k + 45, 19.6), 45 * k + 45]]);
      }
      return { w, gates: gates.map((k) => 22.5 + 45 * k), p: [maces[0], maces[1], maces[2], archs[0], maces[3], archs[1], archs[2], archs[3]] };
    },
    octagon = (R, st, gates) => {
      const v = Array.from({ length: 8 }, (_, k) => pol(22.5 + 45 * k, R)),
        w = [],
        G = 2.6;
      for (let k = 0; k < 8; k++) {
        const a = v[k],
          b = v[(k + 1) % 8],
          side = { 1: 'E', 3: 'N', 5: 'W', 7: 'S' }[k];
        if (!side || !gates.includes(side)) w.push([st, a[0], a[1], b[0], b[1]]);
        else if (k === 1 || k === 5) w.push([st, a[0], a[1], a[0], G * Math.sign(a[1])], [st, b[0], b[1], b[0], G * Math.sign(b[1])]);
        else w.push([st, a[0], a[1], G * Math.sign(a[0]), a[1]], [st, b[0], b[1], G * Math.sign(b[0]), b[1]]);
      }
      return w;
    },
    lotus = () => {
      const w = [],
        maces = {},
        archs = {};
      for (const a of [45, 135, 225, 315]) {
        const T = pol(a, 27);
        w.push([1, ...T, ...pol(a - 30, 16.5)], [1, ...T, ...pol(a + 30, 16.5)]);
        archs[a] = ['tower', 2, [...pol(a - 9, 20.5), a - 35], [...pol(a + 9, 20.5), a + 35]];
      }
      for (const c of [0, 90, 180, 270]) {
        const [m1, m2] = add2(pol(c, 16.2), pol(c + 90, 1), 2.7),
          [s1, s2] = add2(pol(c, 23), pol(c + 90, 1), 4.5);
        maces[c] = ['statue', 1, [...m1, c], [...m2, c]];
        w.push([2, ...s1, ...s2]);
      }
      return { w, gates: [0, 90, 180, 270], p: [maces[90], maces[270], maces[180], archs[135], maces[0], archs[45], archs[315], archs[225]] };
    };
  return [
    { name: 'The Star', says: 'Eight points. Every other notch is a gate, and the walls close in on whoever enters.', ...star() },
    {
      name: 'The Ring',
      says: 'Two rings, their gates a quarter turn apart. Whoever enters must walk round under your archers.',
      w: [...octagon(18.5, 1, 'NS'), ...octagon(26, 2, 'EW')],
      gates: [0, 180],
      p: [
        ['statue', 1, [-3.4, -14.9, 180], [3.4, -14.9, 180]],
        ['statue', 1, [-3.4, 14.9, 0], [3.4, 14.9, 0]],
        ['tower', 1, [14.8, -4.2, 90], [14.8, 4.2, 90]],
        ['tower', 1, [-14.8, -4.2, 270], [-14.8, 4.2, 270]],
        ['tower', 1, [-7.4, -14.6, 180], [7.4, -14.6, 180]],
        ['tower', 1, [-7.4, 14.6, 0], [7.4, 14.6, 0]],
        ['statue', 2, [21.6, -3.6, 90], [21.6, 3.6, 90]],
        ['statue', 2, [-21.6, -3.6, 270], [-21.6, 3.6, 270]],
      ],
    },
    { name: 'The Lotus', says: 'Four petals, each closed over a lamp. Four wide mouths, and archers inside every petal.', ...lotus() },
  ];
})();
// ---------- a rampart ----------
// A length of the masons' wall, from one point to another: a plinth course wider than the wall; two courses of large
// sandstone blocks, the joints of the upper over the middles of the lower, no two blocks quite one shade; a band of red
// ochre under the top; a rounded coping along it; and at each end a round post with a low dome and a bud. Dressed, it is
// paler and finer, and each post carries a small gilded pot. It is a wall to everything that walks (a row of SOLIDS), and
// is broken as the level's other walls are (it is one of WALLS: see wallHurt and wallInWay, with the statues)
function makeRampart(x1, z1, x2, z2, dressed) {
  const M =
      FORT.mats ||
      (FORT.mats = {
        st: [toon(0xc6b086, { rim: 0.16 }), toon(0xb9a274, { rim: 0.15 }), toon(0x9a8868, { rim: 0.12 })],
        fine: [toon(0xdcd0b2, { rim: 0.2 }), toon(0xcfc2a2, { rim: 0.18 }), toon(0xb3a486, { rim: 0.14 })],
        cope: toon(0xe6dabd, { rim: 0.2 }),
        geru: toon(0xb4553c, { rim: 0.12 }),
        gold: toon(0xe9b23a, { rim: 0.3, emissive: 0x2a1a04 }),
      }),
    st = dressed ? M.fine : M.st,
    len = Math.hypot(x2 - x1, z2 - z1),
    x = (x1 + x2) / 2,
    z = (z1 + z2) / 2,
    yaw = Math.atan2(z1 - z2, x2 - x1),
    ux = Math.cos(yaw),
    uz = -Math.sin(yaw),
    G = new THREE.Group(),
    top = new THREE.Group(),
    H = RAMPART.h,
    parts = [[], [], [], [], [], []],
    box = (k, w, h, d, px, py) => parts[k].push(new THREE.BoxGeometry(w, h, d).translate(px, py, 0)),
    solids = [];
  G.position.set(x, groundY(x, z), z);
  G.rotation.y = yaw;
  G.add(top);
  box(2, len, 0.22, 0.98, 0, 0.11);
  for (let c = 0; c < 2; c++) {
    let at = -len / 2 - (c ? 0.9 : 0);
    for (let i = 0; at < len / 2; i++) {
      const w0 = 1.7 + 0.35 * Math.abs(Math.sin(i * 12.9898 + c * 78.233 + x)),
        a = Math.max(at, -len / 2),
        b = Math.min(at + w0, len / 2);
      at += w0;
      if (b - a < 0.15) continue;
      box((i + c) % 2, b - a - 0.03, 0.5, 0.72 + 0.03 * Math.sin(i * 3.1 + c), (a + b) / 2, 0.47 + c * 0.51);
    }
  }
  box(3, len, 0.15, 0.76, 0, 1.3);
  parts[4].push(new THREE.CylinderGeometry(0.42, 0.42, len, 10).rotateZ(Math.PI / 2).scale(1, 0.5, 1).translate(0, H - 0.08, 0));
  for (const e of [-1, 1]) {
    const px = (e * len) / 2;
    parts[1].push(new THREE.CylinderGeometry(0.5, 0.56, H + 0.2, 12).translate(px, (H + 0.2) / 2, 0));
    parts[4].push(new THREE.SphereGeometry(0.52, 12, 8).scale(1, 0.55, 1).translate(px, H + 0.2, 0));
    parts[dressed ? 5 : 4].push(new THREE.SphereGeometry(0.16, 8, 6).scale(1, 1.3, 1).translate(px, H + 0.55, 0));
  }
  [st[0], st[1], st[2], M.geru, M.cope, M.gold].forEach((m, k) => {
    if (!parts[k].length) return;
    const mesh = new THREE.Mesh(mergeGeos(parts[k]), m);
    mesh.castShadow = mesh.receiveShadow = true;
    top.add(mesh);
  });
  scene.add(G);
  for (let t = -len / 2; t <= len / 2 + 1e-6; t += Math.min(0.8, len)) {
    const q = { x: x + ux * t, z: z + uz * t, r: 0.55 };
    solids.push(q);
    SOLIDS.push(q);
  }
  const hp = dressed ? RAMPART.dressed : RAMPART.hp,
    W = { x, z, y: G.position.y, yaw, len, ux, uz, G, top, solids, hp, hp0: hp, dead: false, st, seg: [x1, z1, x2, z2], dressed };
  // (down: its blocks lie tumbled along where it stood)
  W.fall = () => {
    for (let i = 0; i < Math.round(len * 1.1); i++) {
      const t = (i / (len * 1.1) - 0.5) * len,
        w = 0.5 + (i % 3) * 0.22;
      add(G, new THREE.BoxGeometry(w * 1.5, 0.42, 0.6), st[i % 3], [t + 0.2 * Math.sin(i * 3.3), 0.2 + (i % 2) * 0.1, Math.sin(i * 1.9) * 0.7], [i * 0.3, i * 1.7, i * 0.4]).castShadow = true;
    }
    for (let t = -len / 2; t <= len / 2; t += 1.5) puff(tmpA.set(x + ux * t, W.y + 0.8, z + uz * t), 0xd9c9a8, 16, 3.4, 0.8, 4, 0.5);
  };
  WALLS.push(W);
  return W;
}
function rampartRemove(W) {
  scene.remove(W.G);
  if (!W.dead) for (const q of W.solids) SOLIDS.splice(SOLIDS.indexOf(q), 1);
  const i = WALLS.indexOf(W);
  if (i >= 0) WALLS.splice(i, 1);
}
// ---------- the plan chosen, and its stages ----------
// (anyone standing where a wall goes up is put just clear of it)
function fortClear(W) {
  for (const h of HEROES) {
    const P = h.group.position,
      t = Math.max(-W.len / 2, Math.min(W.len / 2, (P.x - W.x) * W.ux + (P.z - W.z) * W.uz)),
      dx = P.x - W.x - W.ux * t,
      dz = P.z - W.z - W.uz * t,
      d = Math.hypot(dx, dz);
    if (d >= 1.2) continue;
    const nx = d > 0.01 ? dx / d : -W.uz,
      nz = d > 0.01 ? dz / d : W.ux;
    P.x += nx * (1.2 - d);
    P.z += nz * (1.2 - d);
  }
}
function fortStage(n, quiet) {
  const D = FORT_PLANS[FORT.plan];
  FORT.stage = Math.max(FORT.stage, n);
  for (const [s, x1, z1, x2, z2] of D.w) {
    if (s !== n) continue;
    const W = makeRampart(x1, z1, x2, z2, FORT.dressed);
    FORT.walls.push(W);
    fortClear(W);
    if (!quiet) for (let t = -W.len / 2; t <= W.len / 2; t += 1.6) puff(tmpA.set(W.x + W.ux * t, W.y + 0.7, W.z + W.uz * t), 0xe6dccb, 12, 2.6, 0.7, 3, 0.45);
  }
  D.p.forEach(([kind, s, a, b], pair) => {
    if (s !== n) return;
    for (const [x, z, ang] of [a, b]) {
      const y = groundY(x, z),
        // (the empty plinth: a low round of stone with a lotus rim, waiting for its guardian)
        ped = new THREE.Group(),
        q = { slot: true, x, y, z, kind, cost: GUARD_COST[0], face: (ang * Math.PI) / 180, len: 0, built: false, lv: 0, base: ped, ghost: new THREE.Group(), S: null, pair };
      cyl(ped, 0.8, 0.88, 0.2, FORT.mats.st[2], [0, 0.1, 0]);
      cyl(ped, 0.66, 0.74, 0.1, FORT.mats.st[0], [0, 0.25, 0]);
      ped.position.set(x, y, z);
      ped.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
      scene.add(ped);
      q.ghost.position.set(x, y, z);
      scene.add(q.ghost);
      FORT.slots.push(q);
      PLACES.push(q);
      SITES.push({ x, y, z, cost: q.cost, open: () => PLACES.on && !q.built, ghost: q.ghost, of: q });
      if (!quiet) {
        puff(tmpA.set(x, y + 0.3, z), 0xe6dccb, 14, 2, 0.5, 3, 0.4);
        flash(tmpA, 0xffd08a, 6);
      }
    }
  });
  PLACES.on = true;
}
// the plan is chosen: its first stage stands at once (and its later ones too, if their mornings have already come)
function fortChoose(i, quiet) {
  if (FORT.plan >= 0) return;
  FORT.plan = i;
  FORT.dressed = dayN() >= 5;
  fortStage(1, quiet);
  if (dayN() >= 4) fortStage(2, quiet);
}
// A guardian stood on his plinth, or raised a level: he is made anew at the new level, in a burst of stone dust
function slotBuilt(q) {
  q.lv++;
  if (q.S) statueRemove(q.S);
  q.base.visible = false;
  q.S = (q.kind === 'tower' ? makeTower : makeStatue)(q.x, q.z, q.face, q.lv);
  q.built = q.lv >= GUARD_COST.length;
  q.cost = GUARD_COST[Math.min(q.lv, GUARD_COST.length - 1)];
  stepClear(q);
  puff(tmpA.set(q.x, q.y + 1.2, q.z), q.lv > 1 ? 0xffe2a8 : 0xe6dccb, 40, 3.4, 0.8, 3, 0.5);
  if (q.lv > 1) ring(tmpA.setY(q.y + 0.1), 1.6, 0xffd08a, 0.7);
}
// Dawn: what was broken stands again, at the level it had; what was hurt is whole; and the masons' next stage is up if its
// morning has come (the second stage on the fourth, the dressing of every wall on the fifth)
function fortDawn() {
  if (FORT.plan < 0) return;
  const day = dayN(),
    dress = day >= 5 && !FORT.dressed;
  if (dress) FORT.dressed = true;
  FORT.walls = FORT.walls.map((W) => {
    if (!W.dead && !dress) {
      W.hp = W.hp0;
      return W;
    }
    rampartRemove(W);
    const N = makeRampart(...W.seg, FORT.dressed);
    puff(tmpA.set(N.x, N.y + 0.8, N.z), dress ? 0xfff0d0 : 0xe6dccb, 14, 2.4, 0.7, 3, 0.45);
    return N;
  });
  for (const q of FORT.slots) {
    if (!q.S) continue;
    if (q.S.dead) {
      statueRemove(q.S);
      q.S = (q.kind === 'tower' ? makeTower : makeStatue)(q.x, q.z, q.face, q.lv);
      puff(tmpA.set(q.x, q.y + 1.2, q.z), 0xe6dccb, 24, 3, 0.7, 3, 0.45);
    } else q.S.hp = q.S.hp0;
  }
  if (day >= 4 && FORT.stage < 2) fortStage(2);
}
