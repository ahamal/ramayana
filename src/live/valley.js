'use strict';
// The valley: Siddhashrama on a hill. The hermitage is on the hilltop, under a mountain. Below it the hill steps down in three
// terraces that coil round it: each is parted from the next by a lip of rock, tall along most of its length and dying away to
// nothing at one end, and that end is the way up. So the road winds: west along the fields, back east, west again, and in
// from the left. A river falls from the mountain, runs down the west side in a cleft, and swings east round the foot of the
// hill. The demons come from the forest in the south, over a ford; on later nights from the west and the east as well.
// For now this is the map alone: nothing happens on it yet.
//   north is -z (up the screen), east is +x. The fire is at 0, 0, as everything else in the game takes it to be

// ---------- the stage ----------
setDay();
scene.fog.density = 0.0008;
TREE_MATS.trunk.color.set(0x7b5a3d);
shadowFollow = true;
BOUND = 1e5;
PLAYABLE = ['rama', 'lak'];
FOLLOW = true;
// (everything below is laid out in the first plan's measures and then made larger all together by this much)
// (and then moved by OX, the fire staying where it is: the map is slid west under it, so the hermitage stands well
// toward the right of its hilltop)
const VK = 1.06,
  OX = -17,
  // (and north by this much, so that the fire stands a little further down its hilltop, with more room behind it)
  OZ = -7,
  gx = (x) => x * VK + OX,
  gz = (z) => z * VK + OZ,
  grown = (pts) => pts.map(([x, z]) => [gx(x), gz(z)]),
  STEP = 2.6,
  // how far the way up at the end of a lip reaches: within this of the lip's end the higher ground comes down, little by
  // little, to meet the lower, so the lip thins away along a good length and does not stop short
  FAN = 22,
  // Each terrace is everything inside a line drawn round it; the higher lies inside the lower. A line begins at the
  // lip's low end (its tip), goes round the south and east of the hill, far into the mountain, and back down the west
  // side, where it is the river's bank
  TERRACES = [
    [
      // (the hilltop is no round: its west side comes straight down, its south side runs level and then steps out in a
      // shoulder toward the south-east before it turns north. Its low end, where the road comes up, is on the west)
      [-25, 8],
      [-23.5, 14.5],
      [-20, 18.5],
      [-11, 21],
      [1, 21],
      [9, 23],
      [17, 26.5],
      [27, 25.5],
      [35, 21],
      [38.5, 12],
      [39, 0],
      [38, -8],
      [38, -42],
      [-20, -42],
      [-20, -15],
      [-22, -12],
      [-24, -7],
      [-25.5, 0],
    ],
    [
      // (the lower lip does not wrap round the hill: it runs nearly straight across, a long way east, and ends there)
      [46.5, 29.5],
      [48, 16],
      [48.2, 0],
      [48.2, -42],
      // (its west edge is the river's own bank: the rock stands straight over the water all the way down that side, and the
      // lower lip runs right to it, so there is no way round its end)
      [-21, -42],
      [-21, -15.5],
      [-25.5, -11.5],
      [-33.6, -0.5],
      [-35.8, 9.5],
      [-34.6, 14.5],
      [-34.6, 27.5],
      [-34.2, 33],
      // (the corner where the lip leaves the river's bank is eased round, not turned sharp)
      [-32.6, 36.6],
      [-28, 38.6],
      [-18, 40],
      [-4, 43],
      [12, 42.5],
      [26, 39],
      [36, 34.5],
    ],
  ].map((pts, i) => {
    const c = new THREE.CatmullRomCurve3(
      grown(pts).map(([x, z]) => V3(x, 0, z)),
      true,
      'centripetal',
    );
    // Where each lip comes down to nothing, and the road goes up. The upper lip's is its west end. The lower lip's is not
    // at its end at all but two thirds of the way along: it sinks slowly to level there, and beyond it slowly rises again
    // toward the stream. Either way the lip is low for a long stretch, so the way through is broad
    return { tip: grown([[-25, 8], [33, 35.9]])[i], fan: FAN, line: c.getSpacedPoints(Math.ceil(c.getLength() / 0.5)) };
  }),
  // the foot of the mountain: how far north the open ground reaches at a given x
  HEAD = grown([
    [-70, -9],
    [-43, -12.5],
    [-30.5, -18],
    [-18, -15.5],
    [-8, -17],
    [9.5, -15.5],
    [22, -11.5],
    [35, -5],
    [64, 3],
  ]),
  headN = (x) => {
    let i = 1;
    while (i < HEAD.length - 1 && HEAD[i][0] < x) i++;
    const a = HEAD[i - 1],
      b = HEAD[i];
    return a[1] + (b[1] - a[1]) * ease((x - a[0]) / (b[0] - a[0]));
  },
  // The water. The river falls from the mountain beside the hilltop, runs down the west side in a cleft, and swings east
  // round the foot of the hill. A stream comes off the mountain far to the east and runs straight down that side to meet the
  // river at its bend. The terraces end at it: their east faces stand over its bank, as if the stream had cut them
  RW = 2.6,
  WIDER = [0, -0.3],
  CHANNEL = 1.5,
  DEEP = 0.8,
  COURSES = [
    [
      [-20, -30],
      [-24, -15.5],
      [-28.5, -10],
      [-36.5, -0.5],
      [-39, 9.5],
      [-37.5, 14.5],
      [-37.5, 29.5],
      [-36, 44.5],
      [-29.5, 59.5],
      [-15, 69.5],
      [2, 73],
      [19.5, 70],
      [35, 65],
      [56, 60],
      [72, 58],
    ],
    [
      [51, -26],
      [50.5, -10],
      [50.8, 5],
      [50.3, 18],
      [50, 30],
      [49, 45],
      [46.3, 57],
      [44.2, 61.4],
    ],
  ].map((c) => courseOf(grown(c))),
  // the fords: the south one, where the road comes over; the west one; and where the road crosses the stream, twice
  FORDS = grown([
    [2, 73],
    [-35.4, 47],
    [49.8, 36.5],
  ]),
  FORD_R = 4.2,
  atFord = (p, pad) => FORDS.some((f) => Math.hypot(p.x - f[0], p.z - f[1]) < FORD_R + pad),
  // the road, winding up the hill, and the two other ways in, which join it part way
  LANES = [
    [
      [2, 99],
      [2, 84],
      [2, 73],
      [3, 65],
      [10, 59],
      [22, 51.5],
      [30, 46],
      [34, 40.5],
      [34, 34.5],
      [30.5, 31],
      [21, 33.5],
      [9, 35.5],
      [-3, 35],
      [-15, 32],
      [-22.5, 26.5],
      [-27, 19],
      [-28, 11],
      [-27.3, 5.5],
      [-24, 3],
      [-17, 2],
      [-7, 0.8],
      [3, 1.4],
      [9.5, 0.8],
    ],
    [
      [-58, 48],
      [-44, 47.5],
      [-35.4, 47],
      [-25, 48],
      [-11, 54.5],
      [0, 60],
      [6, 60.5],
      [10, 59],
    ],
    [
      [68, 42],
      [58, 39],
      [49.8, 36.5],
      [43.5, 38.4],
      [38.5, 38.4],
      [35, 36.8],
      [34, 34.5],
    ],
  ].map((l) => courseOf(grown(l), 0.6)),
  ROADLINE = LANES.flat(),
  nearRoad = (x, z, pad) => ROADLINE.some((p) => Math.abs(p.x - x) < pad && Math.abs(p.z - z) < pad && Math.hypot(p.x - x, p.z - z) < pad),
  // where things stand: [x, z, the way it faces, how large]. Each house faces the fire, or the road
  toFire = (x, z, k) => [x * VK, z * VK, Math.atan2(-x, -z), k],
  SAGE_HOUSE = toFire(-8, -6, 0.64),
  HALL = toFire(1.5, -10.5, 0.68),
  LONG = toFire(10, -3.8, 0.6),
  SMALL = [],
  VILLAGE = [
    [gx(8), gz(31), 0.2, 0.5],
    [gx(-9), gz(29.5), -0.3, 0.5],
  ],
  POND = [-31, -12.5, 0, 0.6],
  // the cave in the mountain's foot, behind the houses: where its mouth is
  // (its mouth's lower edge, at the very foot of the slope, on a whole half metre so that the opening cut in the ground is square to the ground's own squares)
  CAVE = [-20, Math.round(headN(-20) * 2) / 2, 0],
  WOODSHED = [19, -9, -0.7, 0.7],
  WORKSHOP = [gx(-14), gz(15), 2.6, 0.7],
  JARS = [9, -15, 0, 0.8],
  // The brothers' stairs: a narrow flight cut straight down each cliff. Only the brothers use them: to everyone else that
  // stretch of cliff is as shut as the rest. Each is which terrace's lip it goes down, and whereabouts on it
  STAIRS = [
    [1, [2, 42.9]],
    [0, [15.5, 25.8]],
  ].map(([t, [x, z]]) => {
    const ln = TERRACES[t].line,
      X = gx(x),
      Z = gz(z);
    let i = 0;
    for (let k = 1; k < ln.length; k++) if (Math.hypot(ln[k].x - X, ln[k].z - Z) < Math.hypot(ln[i].x - X, ln[i].z - Z)) i = k;
    const a = ln[Math.max(0, i - 2)],
      b = ln[Math.min(ln.length - 1, i + 2)],
      l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    // (where its head is, on the lip; and which way is down)
    return { x: ln[i].x, z: ln[i].z, nx: -(b.z - a.z) / l, nz: (b.x - a.x) / l, len: 3.2, wide: 0.45 };
  }),
  // (how far down a stair a spot is, and how far to one side of its middle)
  onStair = (q, x, z) => ({ d: (x - q.x) * q.nx + (z - q.z) * q.nz, w: Math.abs((x - q.x) * q.nz - (z - q.z) * q.nx) }),
  // Where a guardian statue can be stood. Three kinds, for the three ways of holding ground:
  //   gate   a pair of square plinths either side of the road where it passes a ford or comes up a level: door-guardians
  //   perch  a raised round platform on the edge of a cliff, looking down on the road below: for an archer
  //   post   a plain round base on open ground beside the road
  // [x, z, kind], in the plan's own measures, except the two by the fire
  PLATFORMS = [
    ...[
      [-1.2, 66.3, 'gate'],
      [7.2, 66.3, 'gate'],
      [37.2, 31.2, 'gate'],
      [28, 34.8, 'gate'],
      [-21, 6.6, 'gate'],
      [-21, -2.2, 'gate'],
      [-29, 44.4, 'gate'],
      [-29, 51.2, 'gate'],
      [45.4, 34.8, 'gate'],
      [45.4, 41.6, 'gate'],
      [24, 37.2, 'perch'],
      [40.5, 30.6, 'perch'],
      [-17.5, 17, 'perch'],
      [24.5, 21.6, 'perch'],
      [5, 56, 'post'],
      [-10, 29, 'post'],
    ].map(([x, z, kind]) => ({ x: gx(x), z: gz(z), kind })),
    { x: -13, z: 6, kind: 'post' },
    { x: -13, z: -4.5, kind: 'post' },
  ],
  YARDS = [
    ...PLATFORMS.map((q) => [[q.x, q.z], 1.9, true]),
    [SAGE_HOUSE, 4.4],
    [HALL, 4.8],
    [LONG, 4.2],
    ...SMALL.map((q) => [q, 3.6]),
    ...VILLAGE.map((q) => [q, 3.6]),
    [POND, 3.2],
    [WOODSHED, 2.2],
    [WORKSHOP, 3.6],
    [JARS, 1.4],
    [CAVE, 7],
  ],
  inYard = (x, z, pad) => YARDS.some(([q, r]) => Math.hypot(x - q[0], z - q[1]) < r + pad),
  // the worn ground round the fire
  inCourt = (x, z, pad) => Math.hypot(x, z) < 6.5 + pad,
  COURSE = COURSES[0];

// ---------- the lie of the land ----------
// The land is worked out once, on a grid of half-metre squares, and everything afterwards (the ground itself, where rock
// shows, where nobody can walk) is read from that one grid, so none of them can disagree.
const LAND = { x0: -84, z0: -56, c: 0.5, w: 290, h: 320 };
{
  const { x0, z0, c, w, h } = LAND,
    N = w * h,
    // how far each square is from the river (a ford counts as land)
    rd = new Float32Array(N).fill(99),
    // (and from the big river alone, as far as thirty metres off: for the bank on its hill side)
    rdW = new Float32Array(N).fill(99);
  for (const p of COURSES[0]) {
    const ci = Math.round((p.x - x0) / c),
      cj = Math.round((p.z - z0) / c);
    for (let j = Math.max(0, cj - 40); j <= Math.min(h - 1, cj + 40); j++)
      for (let i = Math.max(0, ci - 40); i <= Math.min(w - 1, ci + 40); i++) {
        const d = Math.hypot(x0 + i * c - p.x, z0 + j * c - p.z);
        if (d < rdW[j * w + i]) rdW[j * w + i] = d;
      }
  }
  COURSES.forEach((line, r) => {
    for (const p of line) {
      if (atFord(p, 1.5)) continue;
      const ci = Math.round((p.x - x0) / c),
        cj = Math.round((p.z - z0) / c);
      for (let j = Math.max(0, cj - 16); j <= Math.min(h - 1, cj + 16); j++)
        for (let i = Math.max(0, ci - 16); i <= Math.min(w - 1, ci + 16); i++) {
          // (a narrower stream counts every spot as that much further from its water)
          const d = Math.hypot(x0 + i * c - p.x, z0 + j * c - p.z) - WIDER[r];
          if (d < rd[j * w + i]) rd[j * w + i] = d;
        }
    }
  });
  LAND.rd = rd;
  // for each terrace: which squares are inside its line, and how far each square is from the line
  const steps = TERRACES.map(({ line, tip, fan }) => {
    const inside = new Uint8Array(N),
      dist = new Float32Array(N).fill(12);
    for (let j = 0; j < h; j++) {
      const z = z0 + j * c,
        xs = [];
      for (let k = 0; k < line.length - 1; k++) {
        const a = line[k],
          b = line[k + 1];
        if (a.z > z !== b.z > z) xs.push(a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let i = Math.max(0, Math.ceil((xs[k] - x0) / c)); i <= Math.min(w - 1, Math.floor((xs[k + 1] - x0) / c)); i++) inside[j * w + i] = 1;
    }
    for (const p of line) {
      const ci = Math.round((p.x - x0) / c),
        cj = Math.round((p.z - z0) / c);
      for (let j = Math.max(0, cj - 22); j <= Math.min(h - 1, cj + 22); j++)
        for (let i = Math.max(0, ci - 22); i <= Math.min(w - 1, ci + 22); i++) {
          const d = Math.hypot(x0 + i * c - p.x, z0 + j * c - p.z);
          if (d < dist[j * w + i]) dist[j * w + i] = d;
        }
    }
    return { inside, dist, tip, fan };
  });
  // (how far every square is from the nearest terrace edge of any kind: for keeping trees and stones out of the rock)
  LAND.lip = new Float32Array(N).fill(12);
  for (const s of steps) for (let n = 0; n < N; n++) if (s.dist[n] < LAND.lip[n]) LAND.lip[n] = s.dist[n];
  const H = new Float32Array(N),
    H0 = new Float32Array(N),
    HS = new Float32Array(N),
    landAt0 = (x, z) => H0[Math.round((z - z0) / c) * w + Math.round((x - x0) / c)];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = x0 + i * c,
        z = z0 + j * c,
        n = j * w + i,
        // how far into the mountain this is. There is no face of rock at its foot: the terraces simply run up into it
        dm = headN(x) - z,
        lift = ease(dm / 8);
      // (soft: an easy bank in place of a face of rock. There is none now: the hill stands in rock over the river too)
      const soft = 0;
      let y = -steps.length * STEP,
        ys = y,
        inner = 0,
        innerS = 0;
      for (const s of steps) {
        // (the ground comes down toward a lip's end only as far in as the next lip: what stands above that stays level)
        const sd = (s.inside[n] ? 1 : -1) * s.dist[n],
          near = ease(Math.hypot(x - s.tip[0], z - s.tip[1]) / s.fan),
          inn = ease(sd / (1.6 + 7.5 * soft) + 0.5 + 0.5 * soft),
          innS = ease(sd / 1.6 + 0.5);
        y += STEP * Math.max(inn * Math.max(near, inner), lift);
        // (and the same land with every edge sharp: what nobody can walk across is read from this, so the bank, easy as
        // it looks, is no way round the end of a lip)
        ys += STEP * Math.max(innS * Math.max(near, innerS), lift);
        inner = inn;
        innerS = innS;
      }
      HS[n] = ys;
      const up = Math.max(dm, 0);
      y += up * 0.9 + (2.5 * Math.abs(Math.sin(x * 0.11 + up * 0.07)) + 1.5 * Math.abs(Math.sin(x * 0.23 - up * 0.16 + 1))) * ease(up / 8);
      H0[n] = y;
      H[n] = y - CHANNEL * ease(1 - (rd[n] - RW + 1.4) / 2.4);
    }
  // Under every house and yard the ground is made level, at the height of its middle, and eased back into the lie of the
  // land round it. (The hilltop slopes a little toward its low end, and a pond or a yard floor laid flat on a slope was half
  // under the grass)
  // (not under the statue platforms: they are small, and some stand at a cliff's edge, where levelling the ground bent the
  // cliff)
  for (const [q, r, small] of YARDS) {
    if (q === CAVE || small) continue;
    const ci = Math.round((q[0] - x0) / c),
      cj = Math.round((q[1] - z0) / c),
      yc = H0[cj * w + ci],
      reach = Math.ceil((r + 3) / c);
    for (let j = Math.max(0, cj - reach); j <= Math.min(h - 1, cj + reach); j++)
      for (let i = Math.max(0, ci - reach); i <= Math.min(w - 1, ci + reach); i++) {
        const n = j * w + i,
          k = ease(1 - (Math.hypot(x0 + i * c - q[0], z0 + j * c - q[1]) - r) / 3),
          dy = (yc - H0[n]) * k;
        H0[n] += dy;
        H[n] += dy;
      }
  }
  // Under each stair the ground is a straight slope from the top of the cliff to its foot, so whoever goes down it goes down
  // steadily and not off the edge
  for (const q of STAIRS) {
    const top = landAt0(q.x - q.nx * 1.6, q.z - q.nz * 1.6),
      bot = landAt0(q.x + q.nx * (q.len + 1.2), q.z + q.nz * (q.len + 1.2));
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = x0 + i * c,
          z = z0 + j * c,
          { d, w: side } = onStair(q, x, z);
        if (d < -1 || d > q.len + 1 || side > q.wide + 0.5) continue;
        const n = j * w + i,
          k = ease(1 - (side - q.wide) / 0.5),
          dy = (top + (bot - top) * Math.max(0, Math.min(1, d / q.len)) - H0[n]) * k;
        H0[n] += dy;
        H[n] += dy;
      }
  }
  LAND.H = H;
  LAND.H0 = H0;
  LAND.HS = HS;
}
// reading a grid at any spot
const landAt = (G, x, z) => {
    const { x0, z0, c, w, h } = LAND,
      fx = Math.max(0, Math.min(w - 1.001, (x - x0) / c)),
      fz = Math.max(0, Math.min(h - 1.001, (z - z0) / c)),
      ix = Math.floor(fx),
      iz = Math.floor(fz),
      tx = fx - ix,
      tz = fz - iz,
      i = iz * w + ix;
    return (G[i] * (1 - tx) + G[i + 1] * tx) * (1 - tz) + (G[i + w] * (1 - tx) + G[i + w + 1] * tx) * tz;
  },
  riverDist = (x, z) => landAt(LAND.rd, x, z),
  nearRiver = (x, z, pad) => riverDist(x, z) < RW - 0.4 + pad,
  inMountain = (x, z, pad) => headN(x) - z > -pad;
groundY = (x, z) => landAt(LAND.H, x, z);
// nobody leaves the valley
hem = (P) => {
  P.x = Math.max(-72, Math.min(44, P.x));
  P.z = Math.max(headN(P.x) + 2, Math.min(92, P.z));
};
{
  const far = scene.children.find((m) => m.material === GROUND);
  far.scale.setScalar(2.6);
  far.position.set(0, -16, 30);
  // (it lies sixteen metres under the valley, so the shadows of the trees at the land's edge fell on it far from the trees)
  far.receiveShadow = false;
  far.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(far.geometry.attributes.position.count * 3).fill(1), 3));
  // (drawn at the same half-metre squares it is measured on: drawn coarser, it stood a little proud of the roads and the
  // yards in places, in patches)
  landSheet(-84, -56, 288, 318, 0.5);
}
// the far peaks stand close behind the mountain, higher than it
scene.children
  .filter((m) => HILL_MATS.includes(m.material))
  .forEach((m, i) => {
    m.position.set(-146 + i * 30 + R(-6, 6), 32 + R(0, 10), -94 - R(0, 22));
    m.scale.setScalar(2.6);
  });
// the scene's own ring of trees goes: this level plants its own
for (const t of [...TREES]) {
  t.parts.forEach((m) => scene.remove(m));
  SOLIDS.splice(SOLIDS.indexOf(t.solid), 1);
  TREES.splice(TREES.indexOf(t), 1);
}

// ---------- what cannot be walked through ----------
// Wherever the land breaks too steeply to walk, a circle stands: read straight from the land, a metre apart, so every lip is
// shut exactly as far along as it is too high to step over, and open at its low end. And the water, except at the fords
// (small circles, half a metre apart, so that what is shut is the face itself and half a pace either side of it. They were
// larger and a metre apart, and then the ground was shut for two paces back from every edge, with nothing there to see)
for (let z = -30; z <= 96; z += 0.5)
  for (let x = -72; x <= 46; x += 0.5) {
    if (inMountain(x, z, 0.4) || riverDist(x, z) < RW + 1) continue;
    const y = landAt(LAND.HS, x, z),
      d = Math.max(
        Math.abs(landAt(LAND.HS, x + 0.5, z) - y),
        Math.abs(landAt(LAND.HS, x - 0.5, z) - y),
        Math.abs(landAt(LAND.HS, x, z + 0.5) - y),
        Math.abs(landAt(LAND.HS, x, z - 0.5) - y),
      );
    // On a stair the circle stands as everywhere, but the brothers pass it: for them the cliff has a doorway there, exactly
    // as wide as the steps, with the cliff's ordinary circles for its two sides. Nothing else holds them to it
    // On a stair the circle stands as everywhere, but the brothers pass it: for them the cliff has a doorway there, as wide
    // as the steps, with the cliff's ordinary circles for its two sides. Nothing else holds them to it
    // (only the lower half of a face is shut: its foot, not its top. Shut the whole way up, the circles reached a pace and a
    // half back onto the high ground, and whoever walked to the edge was stopped well short of it by nothing he could see)
    if (d > 0.3) {
      const hi = Math.max(landAt(LAND.HS, x + 0.9, z), landAt(LAND.HS, x - 0.9, z), landAt(LAND.HS, x, z + 0.9), landAt(LAND.HS, x, z - 0.9)),
        lo = Math.min(landAt(LAND.HS, x + 0.9, z), landAt(LAND.HS, x - 0.9, z), landAt(LAND.HS, x, z + 0.9), landAt(LAND.HS, x, z - 0.9));
      if (y > lo + 0.55 * (hi - lo)) continue;
    }
    if (d > 0.3) SOLIDS.push({ x, z, r: 0.48, hero: STAIRS.some((q) => ((q = onStair(q, x, z)), q.d > -2.4 && q.d < 5 && q.w < 1.1)) });
  }
// (on the brothers' own map of the ground the doorway of each stair is opened by name, three squares wide, all the way
// through: a way a pace and a half wide may or may not fall on the middle of a metre square)
NAV.heroOpen = [];
for (const q of STAIRS)
  for (let d = -2.6; d <= q.len + 2.6; d += 0.4) for (const w of [-0.55, 0, 0.55]) NAV.heroOpen.push([q.x + q.nx * d + q.nz * w, q.z + q.nz * d - q.nx * w]);
// (and the mountain: a row along its foot. Without it the lower terraces, which run up into the mountain, were a way round
// the back of every lip)
for (let x = -96; x <= 70; x += 1) if (riverDist(x, headN(x)) > RW + 1 ) SOLIDS.push({ x, z: headN(x) - 0.3, r: 1.2 });
COURSES.forEach((line, r) => {
  const hw = RW + WIDER[r];
  for (let i = 0; i < line.length; i += 2) if (!atFord(line[i], hw - 0.8)) SOLIDS.push({ x: line[i].x, z: line[i].z, r: hw - 0.5 });
  for (let i = 0; i < line.length; i += 2) {
    const p = line[i];
    if (atFord(p, 0.6) || !atFord(p, 8)) continue;
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(line.length - 1, i + 1)],
      l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    for (const k of [-0.62, 0.62]) SOLIDS.push({ x: p.x - ((b.z - a.z) / l) * hw * k, z: p.z + ((b.x - a.x) / l) * hw * k, r: hw * 0.45 });
  }
});

// ---------- water, roads and rock ----------
// A river's water is one ribbon along its course. Where the course is steep (off the mountain, over a lip) that stretch is
// drawn as falling water, white and streaked; the rest as flat water, with foam for a little way below each fall
COURSES.forEach((line, r) => {
  const hw = RW + WIDER[r],
    ys = line.map((p) => landAt(LAND.H0, p.x, p.z) - DEEP - r * 0.01),
    steep = line.map((p, i) => {
      const a = Math.max(0, i - 2),
        b = Math.min(line.length - 1, i + 2);
      return (ys[a] - ys[b]) / (line[a].distanceTo(line[b]) || 1) > 0.4;
    }),
    pos = [],
    uvFlat = [],
    uvFall = [],
    flat = [],
    fall = [];
  let s = 0,
    foot = -999;
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(line.length - 1, i + 1)],
      l = Math.hypot(b.x - a.x, b.z - a.z) || 1,
      nx = -(b.z - a.z) / l,
      nz = (b.x - a.x) / l;
    if (i) s += p.distanceTo(line[i - 1]);
    pos.push(p.x - nx * hw, ys[i], p.z - nz * hw, p.x + nx * hw, ys[i], p.z + nz * hw);
    uvFlat.push(0, s, 1, s);
    uvFall.push(0, -s / 7, 1, -s / 7);
    if (steep[i]) foot = s;
    // (great stones lie where each fall comes down off the mountain, on either bank and one or two in the water)
    if (i > 2 && steep[i - 1] && !steep[i] && inMountain(p.x, p.z, 14)) {
      for (const k of [-1, 1]) {
        rock(p.x + nx * (hw + 1.1) * k + R(-0.5, 0.5), p.z + nz * (hw + 1.1) * k + R(-0.6, 1.4), R(1.0, 1.6));
        rock(p.x + nx * (hw + 0.4) * k + R(-0.5, 0.5), p.z + nz * (hw + 0.4) * k + R(2, 4), R(0.6, 1.0));
      }
      rock(p.x + R(-0.8, 0.8), p.z + R(1, 2.5), R(0.5, 0.8));
    }
    if (i && !atFord(p, 0) && !atFord(line[i - 1], 0)) (steep[i] && steep[i - 1] ? fall : flat).push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  for (const [idx, uv, mat] of [
    [flat, uvFlat, waterMat(false, foot)],
    [fall, uvFall, waterMat(true)],
  ]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    scene.add(new THREE.Mesh(g, mat));
  }
});
for (const l of LANES) road(l);
// every lip, and the river's bank where the hill stands over it, is a face of rock, wherever the drop is high enough to show
// (but not on the easy bank above the big river)
for (const t of TERRACES)
  cliff([...t.line, t.line[0]], {
    // (the rock stops where the drop is down to half a pace: carried on lower than that, it ended in thin slivers)
    min: 0.55,
    skip: (p) => STAIRS.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < q.wide + 0.2) || inMountain(p.x, p.z, 4) || Math.hypot(groundY(p.x + 0.6, p.z) - groundY(p.x - 0.6, p.z), groundY(p.x, p.z + 0.6) - groundY(p.x, p.z - 0.6)) < 0.5,
  });

// ---------- the fields ----------
// On the low ground the villagers have their plots, well back from the water: each a patch of tilled earth sown in rows, of no
// particular shape, with no bank or border, its edge fading into the grass. Anyone may walk across them.
// [x, z, turn, how long, how wide, what grows]
const FIELDS = [
    [28, 57, 0.5, 13, 9, 0],
    [38.5, 54.5, 0.75, 10, 8, 1],
    [16.5, 61.5, 0.25, 11, 8, 0],
    [-9, 61.5, -0.3, 12, 8, 0],
    [-20, 56, -0.55, 10, 8, 1],
  ].map(([x, z, ...r]) => [gx(x), gz(z), ...r]),
  inField = (x, z, pad) => FIELDS.some((f) => Math.hypot(x - f[0], z - f[1]) < f[3] * 0.55 + pad);
{
  // a patch: the rows drawn across the whole picture, then all of it cut away outside an uneven, soft-edged shape
  const patch = (L, W, ground, crop) => {
    const S = 256,
      c = document.createElement('canvas'),
      m = document.createElement('canvas');
    c.width = m.width = S;
    c.height = m.height = Math.round((S * W) / L);
    const g = c.getContext('2d'),
      H = c.height,
      n = Math.round(W / 0.75);
    g.fillStyle = ground;
    g.fillRect(0, 0, S, H);
    for (let r = 0; r < n; r++) {
      const y = ((r + 0.5) / n) * H;
      for (let x = 0; x < S; x += 4) {
        g.fillStyle = crop[(Math.random() * crop.length) | 0];
        g.fillRect(x + Math.random() * 2, y + Math.sin(x * 0.03 + r) * 1.2 - 2, 3, 4 + Math.random() * 2);
      }
    }
    const q = m.getContext('2d'),
      k1 = R(0, 6),
      k2 = R(0, 6);
    q.filter = 'blur(7px)';
    q.fillStyle = '#fff';
    q.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * 6.2832,
        rr = 0.36 + 0.05 * Math.sin(a * 2 + k1) + 0.035 * Math.sin(a * 3 + k2) + 0.02 * Math.sin(a * 5 + k1 * 2);
      q.lineTo(S / 2 + Math.cos(a) * rr * S, H / 2 + Math.sin(a) * rr * H);
    }
    q.fill();
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(m, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  for (const [x, z, a, L, W, k] of FIELDS) {
    const g = site([x, z, a]),
      // young rice standing in wet earth; or a bed of mustard in flower
      tex = k ? patch(L, W, '#7a6a48', ['#c9c046', '#a9b84a', '#8aa848']) : patch(L, W, '#6b5a3c', ['#7fb24a', '#93c257', '#6da043']),
      bed = add(g, new THREE.PlaneGeometry(L, W), toon(0xffffff, { map: tex, transparent: true, depthWrite: false, rim: 0 }), [0, 0.06, 0], [-Math.PI / 2, 0, 0]);
    bed.castShadow = false;
    bed.renderOrder = -1;
  }
}

// ---------- the forest ----------
// Thick beyond the river on the west, along the east side and across the bottom, where the demons come from. On the hill only
// a few groves, kept back from the road and small, since the camera looks north and a tree south of the road would stand in
// front of it
// (nothing grows or lies on a stair, nor for some way before its head and its foot)
const nearStair = (x, z, pad) => STAIRS.some((q) => ((q = onStair(q, x, z)), q.d > -5 && q.d < 11 && q.w < pad)),
  steepAt0 = 0;
const steepAt = (x, z) => Math.hypot(groundY(x + 0.5, z) - groundY(x - 0.5, z), groundY(x, z + 0.5) - groundY(x, z - 0.5)),
  wild = (x, z, pad) => !nearRiver(x, z, 1.5) && !nearRoad(x, z, pad) && !inYard(x, z, 2) && !inCourt(x, z, 5) && steepAt(x, z) < 0.4 && !inMountain(x, z, 1) && !inField(x, z, 1.5) && !nearStair(x, z, 2.2) && landAt(LAND.lip, x, z) > 2.4;
for (let i = 0; i < 2600; i++) {
  // (only a band of forest round the edge of what can be walked: enough to close the view, and no more)
  const x = R(-78, 56),
    z = R(-28, 94),
    out = x < riverXat(z) - 5 || x > 41 || z > 78,
    grove = Math.sin(x * 0.19 + 1.3) * Math.cos(z * 0.16 - 0.7) + 0.35 * Math.sin(x * 0.31 + z * 0.27);
  if (!out && grove < 0.2) continue;
  if (!wild(x, z, out ? 4 : 6)) continue;
  const k = Math.random(),
    wet = nearRiver(x, z, 6),
    kind = wet ? (k < 0.5 ? 3 : k < 0.75 ? 0 : 2) : k < 0.42 ? 0 : k < 0.68 ? 2 : k < 0.9 ? 1 : 3;
  // (and no tree within reach of another's branches: they were standing inside one another)
  const sz = out ? R(0.7, 1.1) : nearRoad(x, z, 10) ? R(0.42, 0.58) : R(0.5, 0.78);
  if (WOODS.some((t) => Math.hypot(t.x - x, t.z - z) < 1.2 + (t.s + sz) * 1.5)) continue;
  tree(x, z, sz, kind);
}
// (how far east the river's west reach lies at a given z: west of it is forest)
function riverXat(z) {
  let best = COURSE[0];
  for (const p of COURSE) if (p.z < 63 && Math.abs(p.z - z) < Math.abs(best.z - z)) best = p;
  return z > 60 ? -120 : best.x;
}
// the great banyan on the third terrace, north of the road so that it stands behind it
tree(gx(-10), gz(52), 1.5, 2);
// planted trees on the hilltop, behind the houses
for (const [x, z] of [
  [-11, -22],
  [-4, -24],
  [16.5, -17],
])
  tree(x, z, R(0.55, 0.75), [0, 2, 1][(Math.random() * 3) | 0]);
const bush = (x, z, r) => {
  if (!wild(x, z, 3)) return;
  for (let k = 0; k < 3; k++) {
    const q = r * R(0.6, 1);
    BUSH[(Math.random() * 3) | 0].push([x + R(-0.5, 0.5) * r, r * 0.45, z + R(-0.5, 0.5) * r, 0, R(0, 6), 0, q, q * 0.7, q]);
  }
};
WOODS.forEach((t, i) => {
  if (i % 2 === 0) bush(t.x + R(-1.2, 1.2), t.z + R(0.6, 1.6), R(0.4, 0.7));
});
const CRAG = lot(rockG, toon(0x857460, { rim: 0.1 })),
  crag = (x, z, r, solid) => {
    CRAG.push([x, r * 0.45, z, R(0, 6), R(0, 6), R(0, 6), r * R(0.9, 1.4), r * R(0.6, 0.9), r * R(0.9, 1.3)]);
    if (solid) SOLIDS.push({ x, z, r: r * 0.95 });
  };
// Great boulders lie along the lips, some at the foot where they have fallen and some still standing on the edge: at
// uneven intervals, and none on the road
for (const t of TERRACES) {
  let next = R(3, 9);
  for (let i = 2; i < t.line.length - 2; i++) {
    next -= 0.5;
    if (next > 0) continue;
    next = R(16, 34);
    const p = t.line[i],
      a = t.line[i - 2],
      b = t.line[i + 2],
      l = Math.hypot(b.x - a.x, b.z - a.z) || 1,
      nx = -(b.z - a.z) / l,
      nz = (b.x - a.x) / l,
      drop = groundY(p.x - nx * 2, p.z - nz * 2) - groundY(p.x + nx * 3, p.z + nz * 3),
      r = R(0.9, 1.7),
      // (clear of the rock: beyond the foot of the face, or well back from its top)
      d = Math.random() < 0.7 ? R(2.2, 3.2) + r * 0.7 : -(R(1.7, 2.4) + r * 0.6),
      x = p.x + nx * d,
      z = p.z + nz * d;
    // (nor within its own width of any edge of rock: at a corner, well back from one edge is on top of the next)
    if (landAt(LAND.lip, x, z) < r + 0.9) continue;
    if (drop < 1 || nearStair(x, z, 3.5) || inMountain(x, z, 3) || nearRoad(x, z, 4) || nearRiver(x, z, 1.5) || inYard(x, z, 1.5)) continue;
    // (and not on top of a tree)
    if (WOODS.some((t) => Math.hypot(t.x - x, t.z - z) < r + 1.6)) continue;
    // (of the cliff's own stone, not the grey of the stones in the fields)
    crag(x, z, r, true);
    if (Math.random() < 0.5) crag(x + R(-1.6, 1.6), z + R(-1.2, 1.2), r * R(0.4, 0.6));
  }
}
// and one stands in the river beside the south ford
rock(gx(6.2), gz(73.6), 1.3);
for (let i = 0; i < 70; i++) {
  const x = R(-64, 30),
    z = R(-20, 90),
    big = i % 9 === 0;
  if (!wild(x, z, 3.2) || nearRiver(x, z, big ? 1 : -1.2) || (big && WOODS.some((t) => Math.hypot(t.x - x, t.z - z) < 2.2))) continue;
  rock(x, z, big ? R(0.6, 1.0) : R(0.15, 0.4), big);
}
// grass and herbs: at the foot of the trees, along the verges of the road, and on the river's banks
{
  const open = (x, z) => !inMountain(x, z, 1.5) && z < 99 && !nearRiver(x, z, 0.4) && !inCourt(x, z, 0.3) && !inYard(x, z, 0) && !nearRoad(x, z, 2.4) && steepAt(x, z) < 0.6 && !inField(x, z, 0.5) && landAt(LAND.lip, x, z) > 1.8;
  for (const t of WOODS) if (Math.random() < 0.9) grassPatch(t.x, t.z, 6 + ((Math.random() * 5) | 0), 0.9 + t.s * 0.7, Math.random() < 0.35 ? 2 : 0, open);
  for (let i = 2; i < ROADLINE.length - 2; i++) {
    const p = ROADLINE[i],
      q = ROADLINE[i + 1],
      l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    for (const side of [-1, 1])
      if (Math.random() < l * 0.24) {
        const off = side * R(2.7, 3.7);
        grassPatch(p.x - ((q.z - p.z) / l) * off, p.z + ((q.x - p.x) / l) * off, 3 + ((Math.random() * 3) | 0), 0.7, Math.random() < 0.3 ? 2 : 0, open);
      }
  }
  for (const line of COURSES) for (let i = 4; i < line.length - 4; i += 5) {
    const p = line[i],
      q = line[i + 1],
      l = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    for (const side of [-1, 1])
      if (Math.random() < 0.6) {
        const off = side * R(RW + 1.2, RW + 2.4);
        grassPatch(p.x - ((q.z - p.z) / l) * off, p.z + ((q.x - p.x) / l) * off, 3 + ((Math.random() * 3) | 0), 0.7, Math.random() < 0.25 ? 2 : 0, open);
      }
  }
}
lotsBuild();

// ---------- the shrine ----------
// A small stone shrine at the mountain's foot, behind the houses: a plinth with a step, four squat pillars and a back wall,
// a roof of three slabs each smaller than the one under it, a ribbed stone and a brass pot on top. Inside it a Shiva linga;
// beside it a trident planted in a stone, a little drum tied to its shaft.
{
  const CX = CAVE[0],
    ZC = CAVE[1] + 1.6,
    top = groundY(CX, ZC + 1.0) + 0.3,
    wall = toon(0xa89e88, { rim: 0.06 }),
    roof = toon(0x8f8672, { rim: 0.06 }),
    seat = toon(0x5d6068, { rim: 0.2 }),
    lingam = toon(0x1f2128, { rim: 0.7 }),
    ash = toon(0xece7da, { rim: 0.1 }),
    gold = toon(0xe8961e, { rim: 0.2 }),
    amber = toon(0xf2c230, { rim: 0.2 }),
    brass = toon(0xc9a24a, { rim: 0.4 }),
    hide = toon(0xe6d8b8, { rim: 0.1 }),
    wood = toon(0x7a4322, { rim: 0.15 }),
    red = toon(0xb3261e, { rim: 0.15 }),
    box = (par, w, h, d, mat, p) => add(par, new THREE.BoxGeometry(w, h, d), mat, p),
    g = new THREE.Group();
  g.position.set(CX, top, ZC);
  scene.add(g);
  // the plinth (it runs well down into the ground, since the ground slopes under it) and its step
  box(g, 2.0, 2.4, 1.8, wall, [0, -1.2, 0]);
  box(g, 1.0, 2.2, 0.35, wall, [0, -1.26, 1.05]);
  // pillars, back wall, lintel
  for (const x of [-0.72, 0.72]) for (const z of [-0.62, 0.62]) {
    box(g, 0.2, 1.3, 0.2, wall, [x, 0.65, z]);
    box(g, 0.28, 0.08, 0.28, wall, [x, 1.26, z]);
  }
  box(g, 1.44, 1.3, 0.12, wall, [0, 0.65, -0.66]);
  box(g, 1.9, 0.14, 1.7, roof, [0, 1.37, 0]);
  // the roof, the ribbed stone, the pot
  box(g, 1.55, 0.22, 1.4, roof, [0, 1.55, 0]);
  box(g, 1.15, 0.22, 1.05, roof, [0, 1.77, 0]);
  box(g, 0.75, 0.2, 0.7, roof, [0, 1.98, 0]);
  sph(g, 0.24, roof, [0, 2.16, 0], [1, 0.5, 1]);
  sph(g, 0.09, brass, [0, 2.32, 0]);
  add(g, new THREE.ConeGeometry(0.045, 0.16, 8), brass, [0, 2.46, 0]);
  // the linga, toward the front where the light reaches it: a round seat of grey stone with a raised lip and a spout that
  // narrows to one side, the black stone standing in it, three lines of ash and a red mark across it, a garland of
  // marigolds round its foot, a small lamp before it
  {
    const sg = new THREE.Group();
    g.add(sg);
    sg.position.set(0, 0, 0.28);
    cyl(sg, 0.3, 0.36, 0.14, seat, [0, 0.07, 0]);
    cyl(sg, 0.2, 0.26, 0.1, seat, [0, 0.19, 0]);
    cyl(sg, 0.4, 0.34, 0.09, seat, [0, 0.285, 0]);
    add(sg, new THREE.TorusGeometry(0.38, 0.03, 8, 28), seat, [0, 0.33, 0], [Math.PI / 2, 0, 0]);
    add(sg, new THREE.CylinderGeometry(0.06, 0.13, 0.36, 4), seat, [-0.54, 0.285, 0], [0, Math.PI / 4, Math.PI / 2], [1, 1, 0.45]);
    cyl(sg, 0.15, 0.15, 0.36, lingam, [0, 0.5, 0]);
    sph(sg, 0.15, lingam, [0, 0.68, 0]);
    for (const y of [0.56, 0.6, 0.64]) add(sg, new THREE.CylinderGeometry(0.153, 0.153, 0.018, 14, 1, true, -0.65, 1.3), ash, [0, y, 0]);
    sph(sg, 0.022, red, [0, 0.6, 0.152]);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      sph(sg, 0.045, k % 2 ? gold : amber, [Math.cos(a) * 0.2, 0.36, Math.sin(a) * 0.2]);
    }
    cyl(sg, 0.06, 0.035, 0.04, brass, [0.3, 0.02, 0.42]);
    add(sg, new THREE.ConeGeometry(0.022, 0.07, 6), new THREE.MeshBasicMaterial({ color: 0xffb648 }), [0.3, 0.08, 0.42]);
  }
  // the trident, standing in the ground beside the shrine: a low stone, the shaft, the fork (a half ring opening upward)
  // and its three points
  const tg = new THREE.Group();
  scene.add(tg);
  tg.position.set(CX + 1.55, groundY(CX + 1.55, ZC + 0.7), ZC + 0.7);
  tg.scale.setScalar(0.55);
  cyl(tg, 0.5, 0.6, 0.5, STONE, [0, 0.05, 0]);
  cyl(tg, 0.04, 0.05, 2.2, brass, [0, 1.3, 0]);
  sph(tg, 0.09, brass, [0, 2.38, 0]);
  add(tg, new THREE.TorusGeometry(0.3, 0.035, 8, 18, Math.PI), brass, [0, 2.72, 0], [0, 0, Math.PI]);
  for (const x of [-0.3, 0, 0.3]) {
    const y0 = x ? 2.72 : 2.4,
      h = x ? 0.3 : 0.75;
    cyl(tg, 0.03, 0.035, h, brass, [x, y0 + h / 2, 0]);
    add(tg, new THREE.ConeGeometry(0.075, 0.28, 8), brass, [x, y0 + h + 0.14, 0]);
  }
  // the drum: two small cones set point to point, a skin on either end, hung from the shaft by a red cord
  for (const k of [-1, 1]) {
    add(tg, new THREE.ConeGeometry(0.14, 0.17, 12), wood, [0.2 + k * 0.085, 1.78, 0.08], [0, 0, (k * Math.PI) / 2]);
    add(tg, new THREE.CylinderGeometry(0.14, 0.14, 0.02, 12), hide, [0.2 + k * 0.18, 1.78, 0.08], [0, 0, Math.PI / 2]);
    sph(tg, 0.028, red, [0.2 + k * 0.1, 1.6, 0.14]);
  }
  cyl(tg, 0.012, 0.012, 0.36, red, [0.11, 1.94, 0.05], [0, 0, 0.5]);
  add(tg, new THREE.BoxGeometry(0.13, 0.22, 0.13), red, [0, 2.06, 0]);
}

// ---------- the brothers' stairs ----------
// Just slabs: five plain blocks of the cliff's own stone laid one below the next down the break in the cliff, each a little
// wider or narrower than the last and not quite square to it. No kerb, no dressed treads
{
  const slab = toon(0x93826a, { rim: 0.04 });
  for (const q of STAIRS) {
    const top = groundY(q.x - q.nx * 1.2, q.z - q.nz * 1.2),
      bot = groundY(q.x + q.nx * (q.len + 0.8), q.z + q.nz * (q.len + 0.8)),
      n = 5,
      g = new THREE.Group();
    g.position.set(q.x, 0, q.z);
    g.rotation.y = Math.atan2(q.nx, q.nz);
    scene.add(g);
    for (let i = 0; i < n; i++) {
      // (each stands at the height of the ground under its upper edge, so the ground is never seen above it)
      const y = top - (i / n) * (top - bot) + 0.03,
        z = ((i + 0.5) / n) * q.len;
      add(g, new THREE.BoxGeometry(q.wide * 2 + R(-0.08, 0.16), y - bot + 0.6, q.len / n + 0.04), slab, [R(-0.05, 0.05), (y + bot - 0.6) / 2, z], [0, R(-0.05, 0.05), 0]).castShadow = false;
    }
  }
}

// ---------- where statues can stand ----------
// (only the stone to stand them on: nothing is built on any of them yet)
{
  // (plain and low, in a weathered stone not far from the colour of the ground: they are to be found, not to shout)
  const slab = toon(0x9c927c, { rim: 0.05 });
  for (const q of PLATFORMS) {
    const g = site([q.x, q.z, 0]);
    if (q.kind === 'gate') add(g, new THREE.BoxGeometry(1.9, 0.1, 1.9), slab, [0, 0.05, 0]);
    else if (q.kind === 'perch') {
      add(g, new THREE.CylinderGeometry(1.15, 1.3, 0.34, 8), slab, [0, 0.17, 0], [0, Math.PI / 8, 0]);
      // (a man cannot walk through it: whoever builds on it stands beside it)
      SOLIDS.push({ x: q.x, z: q.z, r: 1.25 });
    } else add(g, new THREE.CylinderGeometry(1.05, 1.1, 0.08, 20), slab, [0, 0.04, 0]);
    for (const m of g.children) m.castShadow = false;
  }
}

// ---------- the hermitage and the village ----------
// (the houses are made small across, to suit the map, but not so low as that makes them: each stands nearly its full
// height, so that a man can go in at its door)
for (const [q, o] of [
  [SAGE_HOUSE, { R: 4.4, wins: [0.9, -0.9] }],
  [HALL, { R: 5.4, wins: [0.6, -0.6, 1.3, -1.3] }],
  [LONG, { R: 4.4, wins: [0.9, -0.9] }],
  ...[...SMALL, ...VILLAGE].map((v) => [v, { R: 4.4, wins: [0.9, -0.9] }]),
])
  house(q, o).scale.y = 0.92;
woodStore(WOODSHED);
masonYard(WORKSHOP);
waterJars(JARS);
lotusPond(POND);

// the diagram drawn on the ground round the fire is smaller here than in the first level: three quarters the size
{
  const d = scene.children.find((m) => m.geometry && m.geometry.parameters && m.geometry.parameters.width > 14 && Math.abs(m.position.y - 0.042) < 1e-3);
  if (d) d.scale.setScalar(0.75);
}

// ---------- the camera ----------
// It looks north, up the valley, from a little higher and further back than before
yaw = 0;
dist = 36;
pitch = 0.72;
CAMLIM.yaw = [-0.4, 0.4];
CAMLIM.pitch = [0.5, 1.3];
CAMLIM.dist = [12, 120];
cam.far = 900;
// (and it stops seeing things nearer than a pace: with so long a reach, measuring depth from a hand's breadth away left
// too little fineness far off, and the two layers of a thatched roof flickered one through the other)
cam.near = 1;
// (the sky is a dome round the camera, and it was nearer than the ground is from far back: drawn out, the land went pale
// behind it. Here it stands well beyond anything the camera can see)
SKY.scale.setScalar(4);
cam.updateProjectionMatrix();
// the brothers start on the far side of the river in the west, on the road that comes to the ford there
{
  const at = (x, z) => V3(gx(x), groundY(gx(x), gz(z)), gz(z)),
    lak = HEROES.find((h) => h.name === 'lak');
  rama.position.copy(at(-43, 47.5));
  if (lak) {
    lak.group.position.copy(at(-45.2, 48.6));
    if (lak.post) lak.post.copy(lak.group.position);
  }
}

// ---------- the loop ----------
function ui() {}
let shown = 0;
// The shadow map covers a box of ground round the middle of the view. Zoomed out, the view is far larger than the box was,
// and shadows stopped at its edge; so the box grows with the zoom (in quarter steps, so it is not resized all the time
// while zooming), and moves in steps as large as it has grown, so its shadows do not shimmer.
const SUN_DIR = shadowOff.clone().normalize();
let shadowK = 0;
function shadowFit() {
  const k = Math.min(4, Math.max(1, Math.ceil((dist / 36) * 4) / 4)),
    c = key.shadow.camera;
  if (k !== shadowK) {
    shadowK = k;
    Object.assign(c, { left: -48 * k, right: 48 * k, top: 40 * k, bottom: -40 * k, near: 1, far: 200 * k });
    c.updateProjectionMatrix();
    shadowOff.copy(SUN_DIR).multiplyScalar(80 * k);
    key.shadow.bias = -0.0008 * k;
  }
  key.target.position.set(Math.round(tgt.x / k) * k, groundY(tgt.x, tgt.z), Math.round(tgt.z / k) * k);
  key.position.copy(key.target.position).add(shadowOff);
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = tick(now);
  heroUpdate(dt);
  shotsUpdate(dt);
  worldUpdate(dt);
  cameraUpdate(dt);
  shadowFit();
  WATER_T.value = T;
  SKY.position.copy(cam.position);
  composer.render();
  if (!shown && T > 0.8) {
    shown = 1;
    $('load').style.opacity = 0;
    setTimeout(() => $('load').remove(), 700);
  }
}
ui();
pickKind(0);
requestAnimationFrame(frame);
window.L = { rama, PLATFORMS, STAIRS, view: (x, z, d = 32, p = 0.72) => ((CAM = x == null ? null : V3(x, groundY(x, z), z)), CAM && tgt.copy(CAM), (dist = d), (pitch = p)) };
