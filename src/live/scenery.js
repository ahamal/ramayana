'use strict';
// The scenery kit: what a level's country is made of, with nothing placed. Trees, bushes, rocks, grass and herbs, the sheet of
// ground, roads, river water, round thatched houses and the things that stand in a yard. A level says where each goes.
// (It needs world.js before it; it adds nothing to the scene until a level calls on it.)
const R = (a, b) => a + Math.random() * (b - a),
  ease = (t) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t));

// ---------- scenery in bulk ----------
// A map this size has hundreds of trees, bushes and rocks. Each kind is drawn as one batch instead of one by one:
// a lot is a list of placements [x, y, z, rx, ry, rz, sx, sy, sz] that all share a shape and a material
const LOTS = [],
  lot = (geo, mat) => {
    const l = [];
    l.geo = geo;
    l.mat = mat;
    LOTS.push(l);
    return l;
  };
// A mass of leaves is not a smooth ball. It is a lump: a rough, faceted shape, uneven all over and flattened underneath,
// so that light falls on it in flat planes. There are three such shapes, so neighbouring masses differ
function lump(seed) {
  const geo = new THREE.IcosahedronGeometry(1, 1),
    P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      // the same point always moves the same way, so the facets that meet at it stay joined
      h = Math.sin(Math.round(x * 50) * 12.9898 + Math.round(y * 50) * 78.233 + Math.round(z * 50) * 37.719 + seed * 4.1) * 43758.5453,
      k = 1 + (h - Math.floor(h) - 0.5) * 0.36,
      yy = y * k;
    P.setXYZ(i, x * k, yy < -0.25 ? -0.25 + (yy + 0.25) * 0.35 : yy, z * k);
  }
  geo.computeVertexNormals();
  return geo;
}
// the head of a palm, made in one piece: eleven fronds springing from the top of the trunk. Each is a long leaf, folded along
// its middle, that rises a little and then arches over and droops, widest a third of the way out and running to a point.
// Every other one is shorter and hangs lower, as the older fronds of a palm do
function palmHead() {
  const P = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.283 + (i % 2) * 0.14,
      old = i % 2,
      L = old ? 2.0 : 2.6,
      lift = old ? 0.08 : 0.5,
      ca = Math.cos(a),
      sa = Math.sin(a),
      at = (t, side) => {
        const r = L * t,
          w = 0.34 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.98 + 0.02)), 0.7) * side;
        return [ca * r - sa * w, L * (lift * 1.3 * t - t * t * (0.55 + lift * 0.5)) - Math.abs(side) * 0.09, sa * r + ca * w];
      };
    for (let k = 0; k < 7; k++)
      for (const side of [-1, 1])
        P.push(...at(k / 7, 0), ...at((k + 1) / 7, 0), ...at((k + 1) / 7, side), ...at(k / 7, 0), ...at((k + 1) / 7, side), ...at(k / 7, side));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.computeVertexNormals();
  return geo;
}
const BUSHM = [toon(0x3c7a34, { rim: 0.2 }), toon(0x4f8f3a, { rim: 0.2 }), toon(0x2f6a3a, { rim: 0.2 })],
  ROCKM = [toon(0x8a8f96, { rim: 0.12 }), toon(0x73777f, { rim: 0.12 })],
  LUMPS = [lump(1), lump(2), lump(3)],
  rockG = new THREE.DodecahedronGeometry(1, 0),
  // a tree is made of limbs (a trunk is a limb too: a tapering length of wood between two points) and masses of leaves.
  // Its leaves are of one green, in two tones: the darker for the under and inner masses, the lighter for those on top in the sun.
  // There are three such greens. LEAF[green][tone] is the three lump shapes in that colour
  LIMB = lot(new THREE.CylinderGeometry(0.62, 1, 1, 7), TREE_MATS.trunk),
  LEAF = [
    [0x2f6a3a, 0x40883f],
    [0x3d7a3a, 0x5c9a44],
    [0x4f8a38, 0x7aa848],
  ].map((pair) => pair.map((c) => LUMPS.map((geo) => lot(geo, toon(c, { rim: 0.2 }))))),
  PALM = lot(palmHead(), toon(0x5f9a3e, { rim: 0.2 })),
  NUT = lot(new THREE.IcosahedronGeometry(1, 0), toon(0x6a4a2a, { rim: 0.1 })),
  BUSH = BUSHM.map((m, i) => lot(LUMPS[i], m)),
  ROCK = ROCKM.map((m) => lot(rockG, m)),
  WOODS = [];

// ---------- trees ----------
const LQ = new THREE.Quaternion(),
  LE = new THREE.Euler(),
  LUP = V3(0, 1, 0),
  LD = V3();
// a limb from one point to another, r thick at its foot
function limb(ax, ay, az, bx, by, bz, r) {
  LD.set(bx - ax, by - ay, bz - az);
  const len = LD.length();
  LE.setFromQuaternion(LQ.setFromUnitVectors(LUP, LD.divideScalar(len)));
  LIMB.push([(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, LE.x, LE.y, LE.z, r, len, r]);
}
// Four kinds of tree, so that no two neighbours need look alike, and within a kind no two are quite the same.
// Each has a proper trunk, swelling at the foot, and a head built up of many overlapping lumps that read as one crown:
// darker ones low and inside, lighter ones on top.
//   0  round-headed: the trunk forks into boughs under a full, domed crown
//   1  tall and narrow: a straight trunk carrying a slim crown that tapers to a point, like a cypress or an ashoka
//   2  wide and spreading: a short thick trunk, long boughs, and a broad low canopy, like a banyan or a rain tree
//   3  a palm: a slender curving trunk with a head of arching, drooping fronds and a few nuts under them
function tree(x, z, s, kind) {
  const fam = LEAF[(Math.random() * 3) | 0],
    turn = R(0, 6.283),
    // one mass of leaves: tone 0 dark, 1 light; r across, flat is how squat it is
    leaf = (tone, px, py, pz, r, flat) => fam[tone][(Math.random() * 3) | 0].push([px, py, pz, 0, R(0, 6.283), 0, r, r * flat, r]),
    // the trunk: a swelling at the foot, then the bole up to height h
    bole = (h, r) => {
      limb(x, -0.3, z, x, 0.5 * s, z, r * 1.5);
      limb(x, 0.3 * s, z, x, h, z, r);
    };
  let trunk = 0.24 * s;
  if (kind === 0) {
    const fork = R(2.0, 2.6) * s,
      n = 4;
    bole(fork, trunk);
    for (let i = 0; i < 3; i++) {
      const a = turn + i * 2.1;
      limb(x, fork - 0.2 * s, z, x + Math.cos(a) * 1.0 * s, fork + 1.2 * s, z + Math.sin(a) * 1.0 * s, trunk * 0.55);
    }
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 6.283 + R(-0.25, 0.25),
        out = R(1.0, 1.35) * s;
      leaf(0, x + Math.cos(a) * out * 0.85, fork + R(0.9, 1.2) * s, z + Math.sin(a) * out * 0.85, R(0.9, 1.1) * s, 0.72);
    }
    leaf(1, x, fork + 1.8 * s, z, 1.45 * s, 0.8);
  } else if (kind === 1) {
    const h = R(5.8, 7) * s;
    trunk = 0.2 * s;
    bole(h * 0.8, trunk);
    for (let i = 0; i < 4; i++) {
      const t = i / 3,
        a = turn + i * 2.4,
        r = (1.05 - 0.55 * t) * s,
        off = 0.22 * s * (1 - t);
      leaf(i < 2 ? 0 : 1, x + Math.cos(a) * off, h * (0.4 + 0.56 * t), z + Math.sin(a) * off, r, i === 3 ? 1.5 : 1.1);
    }
  } else if (kind === 2) {
    const fork = R(1.5, 1.9) * s,
      n = 5;
    trunk = 0.36 * s;
    bole(fork + 0.4 * s, trunk);
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 6.283 + R(-0.2, 0.2),
        out = R(1.7, 2.2) * s,
        up = fork + R(0.9, 1.3) * s,
        bx = x + Math.cos(a) * out,
        bz = z + Math.sin(a) * out;
      if (i % 2 === 0) limb(x, fork, z, bx, up - 0.2 * s, bz, trunk * 0.42);
      leaf(0, bx, up, bz, R(1.1, 1.35) * s, 0.55);
    }
    leaf(1, x, fork + 1.6 * s, z, 2.0 * s, 0.5);
  } else {
    // the trunk leans and curves: three lengths of it, each a little slimmer, bending over toward the top
    const h = R(5, 6.4) * s,
      cx = Math.cos(turn) * s,
      cz = Math.sin(turn) * s,
      at = (t) => [x + cx * 1.3 * t * t, h * t, z + cz * 1.3 * t * t];
    trunk = 0.19 * s;
    limb(x, -0.3, z, x, 0.4 * s, z, trunk * 1.5);
    for (let i = 0; i < 4; i++) limb(...at(i / 4), ...at((i + 1) / 4), trunk * (1 - i * 0.12));
    const [tx, ty, tz] = at(1);
    PALM.push([tx, ty, tz, 0, turn, 0, s, s, s]);
    for (let i = 0; i < 3; i++)
      NUT.push([
        tx + Math.cos(turn + i * 2.1) * 0.2 * s,
        ty - 0.2 * s,
        tz + Math.sin(turn + i * 2.1) * 0.2 * s,
        0,
        0,
        0,
        0.15 * s,
        0.17 * s,
        0.15 * s,
      ]);
  }
  SOLIDS.push({ x, z, r: trunk + 0.06 });
  WOODS.push({ x, z, s });
}
// rocks: small ones anywhere, and a few boulders nobody can walk through
function rock(x, z, r, solid) {
  ROCK[(Math.random() * 2) | 0].push([x, r * 0.45, z, R(0, 6), R(0, 6), R(0, 6), r * R(0.9, 1.4), r * R(0.6, 0.9), r * R(0.9, 1.3)]);
  if (solid) SOLIDS.push({ x, z, r: r * 0.95 });
}
// when a level has placed everything, each lot becomes one batch (it may be called again after placing more)
function lotsBuild() {
for (const l of LOTS) {
  const m = new THREE.InstancedMesh(l.geo, l.mat, l.length),
    o = new THREE.Object3D();
  l.forEach((p, i) => {
    // (each thing's height is counted from the ground where it stands)
    o.position.set(p[0], p[1] + groundY(p[0], p[2]), p[2]);
    o.rotation.set(p[3], p[4], p[5]);
    o.scale.set(p[6], p[7], p[8]);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
    l.length = 0;
  }
}

// ---------- the ground ----------
// The ground is a sheet of small squares pulled to the shape groundY gives, grass-coloured except where it is steep, where it
// shows as bare earth. From (xa, za), nx by nz squares of st metres
// (hole(x, z): true where the sheet is to be left open, for a cave's mouth: the squares whose middles lie there are not drawn)
function landSheet(xa, za, nx, nz, st = 1, hole = null) {
  const pos = [],
    col = [],
    idx = [],
    // (the tint that turns the ground's own green to the brown of a bank of earth)
    rockTint = [0.96, 0.65, 0.81];
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = xa + i * st,
        z = za + j * st,
        steep = Math.hypot(groundY(x + 0.5, z) - groundY(x - 0.5, z), groundY(x, z + 0.5) - groundY(x, z - 0.5)),
        k = ease((steep - 0.55) / 0.6);
      pos.push(x, groundY(x, z), z);
      col.push(1 + (rockTint[0] - 1) * k, 1 + (rockTint[1] - 1) * k, 1 + (rockTint[2] - 1) * k);
      if (i < nx && j < nz && !(hole && hole(x + st / 2, z + st / 2))) {
        const a = j * (nx + 1) + i;
        idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const land = new THREE.Mesh(g, GROUND);
  land.receiveShadow = true;
  // (a finger's breadth below true, as the scene's own ground was, so that the altar's stone floor, which lies exactly at
  // ground level, is not fought over by the two surfaces)
  land.position.y = -0.02;
  scene.add(land);
  GROUND.vertexColors = true;
  GROUND.needsUpdate = true;
  return land;
}

// ---------- cliffs ----------
// A cliff is rock standing along a line of points, wherever the land on one side of that line is higher than on the other
// (it measures the land itself, so it dies away where the drop does). The low side is on the right of the way the line runs.
// It is kept simple: a few long plain slabs set end to end, each with one flat face, standing a little forward or back of
// the next so the wall is not one straight sheet, with a narrow dark notch at each join. The face is dark; the top of each
// slab is a narrow rim of paler stone just proud of the grass. Behind them runs a plain dark wall, seen only in the notches,
// and the turf of the high ground comes up to its edge.
// (skip(p): no rock at this point, whatever the land does: where a road or a river goes through)
const CLIFF_M = toon(0xffffff, { rim: 0.04 });
CLIFF_M.vertexColors = true;
CLIFF_M.side = THREE.DoubleSide;
function cliff(line, { back = 1.3, out = 1.5, min = 0.8, skip = null } = {}) {
  const sideC = new THREE.Color(0x7e6c57),
    topC = new THREE.Color(0xa08e72),
    wallC = new THREE.Color(0x5f5144),
    turf = new THREE.Color(0x6f7f45),
    pos = [],
    col = [],
    tri = (a, b, c, C, f) => {
      pos.push(...a, ...b, ...c);
      for (let v = 0; v < 3; v++) col.push(C.r * f, C.g * f, C.b * f);
    },
    quad = (a, b, c, d, C, f) => (tri(a, b, c, C, f), tri(a, c, d, C, f)),
    // each point of the line: which way is out, how high the land stands behind it and how low before it
    P = line.map((p, i) => {
      const a = line[Math.max(0, i - 1)],
        b = line[Math.min(line.length - 1, i + 1)],
        l = Math.hypot(b.x - a.x, b.z - a.z) || 1,
        nx = -(b.z - a.z) / l,
        nz = (b.x - a.x) / l,
        top = groundY(p.x - nx * back, p.z - nz * back),
        bot = groundY(p.x + nx * (out + 1.2), p.z + nz * (out + 1.2));
      return { x: p.x, z: p.z, nx, nz, top, bot, h: top - bot, ok: top - bot >= min && !(skip && skip(p)) };
    }),
    at = (q, d, y) => [q.x + q.nx * d, y, q.z + q.nz * d],
    step = line.length > 1 ? Math.hypot(line[1].x - line[0].x, line[1].z - line[0].z) || 0.5 : 0.5;
  // the wall behind, and the turf running back from its top
  for (let i = 0; i < P.length - 1; i++) {
    const A = P[i],
      B = P[i + 1];
    if (!A.ok || !B.ok) continue;
    quad(at(A, 0.12, A.bot - 0.6), at(B, 0.12, B.bot - 0.6), at(B, 0.12, B.top + 0.04), at(A, 0.12, A.top + 0.04), wallC, 1);
    quad(at(A, 0.12, A.top + 0.04), at(B, 0.12, B.top + 0.04), at(B, -back, B.top + 0.03), at(A, -back, A.top + 0.03), turf, 1);
  }
  // the blocks
  let i = 0;
  while (i < P.length - 1) {
    if (!P[i].ok) {
      i++;
      continue;
    }
    let j = Math.min(P.length - 1, i + Math.max(3, Math.round(R(4.5, 9.5) / step)));
    // (a slab is straight, so it ends where the rock stops, and also where the line has turned more than a little since
    // the slab began: laid across a bend it hung in the air, the ground set back behind it)
    for (let k = i + 1; k <= j; k++)
      if (!P[k].ok || P[i].nx * P[k].nx + P[i].nz * P[k].nz < 0.94) {
        j = k - 1;
        break;
      }
    // (round a tight bend the slabs are short, down to a single pace)
    if (j - i < 1) {
      i++;
      continue;
    }
    const A = P[i],
      B = P[j],
      M = P[(i + j) >> 1],
      // (where the cliff is low, near its ends, the blocks stand out less and rise less above it)
      k = Math.min(1, (Math.min(A.h, B.h) - min) / 1.5 + 0.25),
      low = false,
      dF = out * 0.35 + R(0.1, 0.55) * k,
      cut = R(0.03, 0.07),
      rise = R(0.05, 0.16) * k,
      part = R(0.42, 0.72),
      tone = R(0.95, 1.04),
      // a corner of the block's plan: t of the way from one end to the other, d out from the line
      corner = (t, d) => {
        const x = A.x + (B.x - A.x) * t + M.nx * d,
          z = A.z + (B.z - A.z) * t + M.nz * d,
          top = A.top + (B.top - A.top) * t,
          bot = A.bot + (B.bot - A.bot) * t;
        return { lo: [x, bot - 0.6, z], hi: [x, low ? bot + (top - bot) * part : top + rise, z] };
      },
      c = [corner(0, 0), corner(cut, dF * R(0.85, 1)), corner(0.5, dF), corner(1 - cut, dF * R(0.85, 1)), corner(1, 0)];
    for (let e = 0; e < 4; e++) quad(c[e].lo, c[e + 1].lo, c[e + 1].hi, c[e].hi, sideC, tone);
    for (let e = 1; e < 4; e++) tri(c[0].hi, c[e].hi, c[e + 1].hi, topC, tone);
    i = j;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, CLIFF_M);
  // (shadows fall on it as on the ground: the turf along its top is part of it, and a shadow that stopped at the turf's
  // edge made the cliff's top look like a wall)
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  return m;
}

// ---------- roads ----------
// road(line, wide): a strip of bare trodden earth along a line of points. wide: half its width, for a footpath
const road = (() => {
  const strip = (line, wide) => {
    // how far along the road each point is, and the whole length
    const along = [0];
    for (let i = 1; i < line.length; i++) along.push(along[i - 1] + line[i].distanceTo(line[i - 1]));
    const LEN = along[along.length - 1],
      pos = [],
      uv = [],
      idx = [];
    line.forEach((p, i) => {
      const a = line[Math.max(0, i - 1)],
        b = line[Math.min(line.length - 1, i + 1)],
        l = Math.hypot(b.x - a.x, b.z - a.z) || 1,
        nx = -(b.z - a.z) / l,
        nz = (b.x - a.x) / l,
        s = along[i],
        // it keeps its width to the very end and stops in a blunt, rounded tip
        e = wide ? Math.min(1, (LEN - s) / 5, s / 5) : Math.min(1, (LEN - s) / 1.5),
        end = wide ? 0.08 + 0.92 * e * e * (3 - 2 * e) : Math.sqrt(1 - (1 - e) * (1 - e)),
        // (the strip is cut a little wider than the road looks, because the picture laid on it fades out toward both edges)
        w = wide ? (wide + 0.22 * Math.sin(s * 0.9) + 0.12 * Math.sin(s * 2.3)) * end : (1.85 + 0.25 * Math.sin(s * 0.7)) * end,
        w2 = w * (0.9 + 0.15 * Math.sin(s * 0.31 + 1));
      // (it lies on the ground, just clear of it, whatever the ground's height)
      {
        const ax = p.x - nx * w,
          az = p.z - nz * w,
          bx = p.x + nx * w2,
          bz = p.z + nz * w2;
        pos.push(ax, groundY(ax, az) + 0.07, az, bx, groundY(bx, bz) + 0.07, bz);
      }
      uv.push(0, s / 9, 1, s / 9);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  // The road is the plain flat earth colour it always was. The only thing the picture laid along it adds is the edge:
  // instead of a hard line, each side wanders a little and melts into the grass. The picture repeats every nine paces, and joins itself without a seam
  const W = 128,
    H = 512,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d'),
    im = ctx.createImageData(W, H),
    // a wavering line that comes back to where it began after the full length, so the picture tiles
    wave = (y, k) =>
      Math.sin((y / H) * 6.283 * 2 + k) * 0.5 + Math.sin((y / H) * 6.283 * 5 + k * 2.3) * 0.3 + Math.sin((y / H) * 6.283 * 11 + k * 0.7) * 0.2,
    rnd = (x, y) => {
      const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
  for (let y = 0; y < H; y++) {
    const e1 = 9 + 4 * wave(y, 0.4),
      e2 = W - 9 + 4 * wave(y, 3.1);
    for (let x = 0; x < W; x++) {
      const d = Math.min(x - e1, e2 - x),
        // how much road there is here: none outside the edge, all of it a hand's breadth inside, crumbling in between
        t = Math.max(0, Math.min(1, d / 11)),
        cover = t * t * (3 - 2 * t),
        v = 143,
        i = (y * W + x) * 4;
      im.data[i] = v * 1.08;
      im.data[i + 1] = v * 0.93;
      im.data[i + 2] = v * 0.68;
      im.data[i + 3] = 255 * Math.max(0, Math.min(1, cover));
    }
  }
  ctx.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  const roadM = toon(0xffffff, { map: tex, transparent: true, depthWrite: false, rim: 0 });
  return (line, wide) => {
    const m = new THREE.Mesh(strip(line, wide), roadM);
    m.receiveShadow = true;
    m.renderOrder = -1;
    scene.add(m);
    return m;
  };
})();

// ---------- grass and herbs ----------
// grassPatch(x, z, n, spread, herbs, open): n tufts scattered within spread of a spot, and a few herbs with them; open(x, z)
// is the level's own rule for whether anything may grow at a spot
const grassPatch = (() => {
  // a tuft: seven blades fanned out from one root, each a short, broad blade leaning well outward, so the tuft is a low soft clump
  const blades = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283 + R(-0.3, 0.3),
      lean = R(0.1, 0.24),
      h = R(0.11, 0.2),
      cx = Math.cos(a),
      cz = Math.sin(a);
    blades.push(cx * 0.03 - cz * 0.045, 0, cz * 0.03 + cx * 0.045, cx * 0.03 + cz * 0.045, 0, cz * 0.03 - cx * 0.045, cx * lean, h, cz * lean);
  }
  const tuftG = new THREE.BufferGeometry();
  tuftG.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
  tuftG.computeVertexNormals();
  // a herb's rosette: six pointed leaves lying out from the middle and tipped up a little
  const leaves = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283,
      cx = Math.cos(a),
      cz = Math.sin(a),
      at = (r, y, side) => [cx * r - cz * side, y, cz * r + cx * side];
    leaves.push(
      ...at(0.02, 0.02, 0),
      ...at(0.11, 0.07, 0.045),
      ...at(0.2, 0.1, 0),
      ...at(0.02, 0.02, 0),
      ...at(0.2, 0.1, 0),
      ...at(0.11, 0.07, -0.045),
    );
  }
  const herbG = new THREE.BufferGeometry();
  herbG.setAttribute('position', new THREE.Float32BufferAttribute(leaves, 3));
  herbG.computeVertexNormals();
  const TUFT = [lot(tuftG, toon(0x7da548, { rim: 0.1 })), lot(tuftG, toon(0x6a9440, { rim: 0.1 }))],
    HERB = lot(herbG, toon(0x4c8a3c, { rim: 0.1 })),
    STEM = lot(new THREE.CylinderGeometry(0.008, 0.008, 1, 4), toon(0x5a9440, { rim: 0 })),
    bloomG = new THREE.IcosahedronGeometry(1, 0),
    BLOOM = [0xf4f0e6, 0xf2cf3a, 0x9a78d8].map((c) => lot(bloomG, toon(c, { rim: 0.15 })));
  return (px, pz, n, spread, herbs, open) => {
    for (let k = 0; k < n; k++) {
      const x = px + R(-spread, spread),
        z = pz + R(-spread, spread),
        sc = R(0.8, 1.2);
      if (open(x, z)) TUFT[(Math.random() * 2) | 0].push([x, 0, z, 0, R(0, 6.28), 0, sc, sc * R(0.8, 1.2), sc]);
    }
    const kind = (Math.random() * 3) | 0;
    for (let k = 0; k < herbs; k++) {
      const x = px + R(-spread, spread),
        z = pz + R(-spread, spread),
        sc = R(0.9, 1.5),
        h = R(0.16, 0.3) * sc;
      if (!open(x, z)) continue;
      HERB.push([x, 0, z, 0, R(0, 6.28), 0, sc, sc, sc]);
      STEM.push([x, h / 2, z, 0, 0, 0, 1, h, 1]);
      for (let b = 0; b < 3; b++)
        BLOOM[kind].push([x + R(-0.04, 0.04) * sc, h + R(-0.03, 0.03), z + R(-0.04, 0.04) * sc, 0, 0, 0, 0.03 * sc, 0.03 * sc, 0.03 * sc]);
    }
  };
})();

// ---------- river ----------
// Water is drawn by its own small shader, kept plain: one blue, a little paler toward the banks, with broad soft bands drifting from the
// fall toward the camera, a thin white line along each bank and white where the fall lands. The same shader, told it is falling, draws the waterfall.
const WATER_T = { value: 0 };
function waterMat(fall, head = 0) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: !fall,
    side: THREE.DoubleSide,
    uniforms: {
      uT: WATER_T,
      uFall: { value: fall ? 1 : 0 },
      uHead: { value: head },
      uDeep: { value: new THREE.Color(0x1f5f96) },
      uShallow: { value: new THREE.Color(0x4fa3cf) },
      uFoam: { value: new THREE.Color(0xf2fbff) },
      uFog: { value: scene.fog.color },
      uFogD: { value: scene.fog.density },
    },
    vertexShader: `varying vec2 vUv; varying float vZ; varying float vDepth;
      void main(){ vUv = uv; vZ = position.z; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT, uFall, uHead, uFogD; uniform vec3 uDeep, uShallow, uFoam, uFog; varying vec2 vUv; varying float vZ; varying float vDepth;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 1.7) * 0.15; }
      void main(){
        bool falling = uFall > 0.5;
        float edge = abs(vUv.x - 0.5) * 2.0;
        float flow = falling ? vUv.y * 6.4 + uT * 4.0 : vUv.y - uT * 1.4;
        // plain water: one colour, a little paler toward the banks, with broad soft bands drifting along it
        float band = fbm(vec2(vUv.x * 3.0, flow * 0.3));
        vec3 col = mix(uDeep, uShallow, smoothstep(0.3, 1.0, edge) * 0.6);
        col = mix(col, uShallow, smoothstep(0.45, 0.75, band) * 0.25);
        // a thin clean line of white along each bank, and white where the fall comes down
        float foam = smoothstep(0.9, 0.97, edge);
        if (falling) foam = max(foam, 0.35 + smoothstep(0.4, 0.7, band) * 0.35);
        else foam = max(foam, (1.0 - smoothstep(0.0, 3.0, vUv.y - uHead)) * 0.8);
        col = mix(col, uFoam, clamp(foam, 0.0, 1.0));
        float fogF = 1.0 - exp(-uFogD * uFogD * vDepth * vDepth);
        float alpha = falling ? 0.9 * smoothstep(1.0, 0.85, edge) : 0.95;
        gl_FragColor = vec4(mix(col, uFog, fogF), alpha);
      }`,
  });
}
// A river's water: a ribbon laid along its course (a line of points), hw to either side, at the height yOf(p). Where gap(p) is
// true the ribbon stops and begins again beyond, as at a crossing. head: how far along the foam of a fall at its head lies
function riverRibbon(line, hw, yOf, gap, head = -999) {
  const pos = [],
    uv = [],
    idx = [];
  let s = 0,
    last = -2;
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(line.length - 1, i + 1)],
      l = Math.hypot(b.x - a.x, b.z - a.z) || 1,
      nx = -(b.z - a.z) / l,
      nz = (b.x - a.x) / l,
      y = yOf(p);
    if (i) s += p.distanceTo(line[i - 1]);
    pos.push(p.x - nx * hw, y, p.z - nz * hw, p.x + nx * hw, y, p.z + nz * hw);
    uv.push(0, s, 1, s);
    if (!(gap && gap(p))) {
      if (last === i - 1) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
      last = i;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, waterMat(false, head));
  scene.add(m);
  return m;
}
// a course drawn through a list of [x, z] points: a smooth line of points step apart
function courseOf(pts, step = 0.5) {
  const c = new THREE.CatmullRomCurve3(
    pts.map(([x, z]) => V3(x, 0, z)),
    false,
    'centripetal',
  );
  return c.getSpacedPoints(Math.ceil(c.getLength() / step));
}

// ---------- houses ----------
// what it is built of: mud walls on a stone footing with a painted band at the foot, timber, plank doors, and hay for the roofs
// thatch is drawn with a picture of straw: a greyish, weathered ground covered in fine strands running down the slope, some paler,
// some darker, with the odd deep gap between bundles
function strawPicture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#a39b85';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) {
    const v = 110 + Math.random() * 100,
      x = Math.random() * 256,
      y = Math.random() * 256,
      len = 30 + Math.random() * 110;
    g.strokeStyle = `rgba(${v | 0},${(v * 0.95) | 0},${(v * 0.8) | 0},${0.25 + Math.random() * 0.5})`;
    g.lineWidth = 0.6 + Math.random() * 1.4;
    for (const oy of [0, -256]) {
      g.beginPath();
      g.moveTo(x, y + oy);
      g.lineTo(x + (Math.random() - 0.5) * 5, y + oy + len);
      g.stroke();
    }
  }
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(40,34,26,${0.25 + Math.random() * 0.3})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random(), 20 + Math.random() * 60);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  t.anisotropy = 8;
  return t;
}
const STRAW = strawPicture();
const HM = {
  mud: toon(0xc9a36f, { rim: 0.1 }),
  band: toon(0x9c4a2c, { rim: 0.1 }),
  lime: toon(0xefe6d2, { rim: 0.05 }),
  // the roofs are thatch: grey weathered straw, its strands showing, laid in courses each with a darker edge
  thatch: toon(0xffffff, { map: STRAW, rim: 0.1 }),
  thatch2: toon(0xb9b2a4, { map: STRAW, rim: 0.05 }),
  plank: toon(0x8a5a30, { rim: 0.1 }),
  dark: toon(0x20140f, { rim: 0 }),
  clay: toon(0xb5603a, { rim: 0.2 }),
};
// a group standing at a site [x, z, turn], and a way to turn a spot measured inside it into a place on the map
function site([x, z, a, k = 1]) {
  const g = new THREE.Group();
  g.position.set(x, groundY(x, z), z);
  g.rotation.y = a;
  // (a fourth number at a site makes everything built there that much larger or smaller)
  g.scale.setScalar(k);
  scene.add(g);
  g.at = (lx, lz) => ({ x: x + k * (lx * Math.cos(a) + lz * Math.sin(a)), z: z + k * (-lx * Math.sin(a) + lz * Math.cos(a)) });
  return g;
}
// A round house, R across the wall from the middle. A round stone footing with a step at the door; a mud wall with a painted band
// and a white line at the foot, timber posts set into it and a timber ring along its top; plank doors in a timber frame; shuttered
// windows; and a low cone of thatch, gentler in its upper half, with a darker edge under its eave, that
// overhangs all round on a ring of posts to make a veranda.
//   wins: how far round from the door (in radians) each window is
function house(q, { R: r, wins }) {
  const g = site(q),
    { mud, band, lime, thatch, thatch2, plank, dark } = HM,
    FH = 2.7,
    Y0 = 0.6,
    top = Y0 + FH,
    over = 1.4,
    RR = r + over,
    ry = top - 0.32,
    // something set against the wall, a given way round from the door: it is built facing out along z and then turned
    wall = (a) => {
      const w = new THREE.Group();
      w.rotation.y = a;
      g.add(w);
      return (x, y, z, m, p) => add(w, new THREE.BoxGeometry(x, y, z), m, [p[0], p[1], r + p[2]]);
    };
  // footing, wall, the band and line at its foot, and the timber: posts round the wall and a ring along its top
  add(g, new THREE.CylinderGeometry(RR - 0.1, RR + 0.05, Y0, 48), STONE, [0, Y0 / 2, 0]);
  add(g, new THREE.CylinderGeometry(r, r, FH, 40), mud, [0, Y0 + FH / 2, 0]);
  add(g, new THREE.CylinderGeometry(r + 0.03, r + 0.04, 0.5, 40), band, [0, Y0 + 0.25, 0]);
  add(g, new THREE.CylinderGeometry(r + 0.035, r + 0.035, 0.07, 40), lime, [0, Y0 + 0.56, 0]);
  tor(g, r + 0.02, 0.09, WOOD, [0, top - 0.08, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    cyl(g, 0.1, 0.1, FH, WOOD, [Math.sin(a) * r, Y0 + FH / 2, Math.cos(a) * r]);
  }
  // a pair of plank doors in a timber frame, with a stone step up to the footing
  {
    const bx = wall(0);
    bx(1.4, 2.15, 0.12, plank, [0, Y0 + 1.075, -0.02]);
    bx(0.03, 2.15, 0.14, dark, [0, Y0 + 1.075, -0.02]);
    for (const sx of [-1, 1]) bx(0.18, 2.3, 0.24, WOOD, [sx * 0.79, Y0 + 1.15, -0.02]);
    bx(2.0, 0.2, 0.28, WOOD, [0, Y0 + 2.36, -0.02]);
    bx(2.2, 0.16, 0.6, STONE, [0, 0.08, over + 0.75]);
  }
  // a window: a dark opening in a timber frame, its two shutters folded back against the wall
  for (const a of wins) {
    const bx = wall(a),
      y = Y0 + 1.6;
    bx(0.7, 0.75, 0.12, dark, [0, y, -0.03]);
    bx(0.86, 0.09, 0.18, WOOD, [0, y + 0.42, -0.01]);
    bx(0.94, 0.09, 0.22, WOOD, [0, y - 0.42, 0]);
    for (const sx of [-1, 1]) bx(0.33, 0.75, 0.05, plank, [sx * 0.53, y, -0.03]);
  }
  // The roof is thatch, in the shape of a cone that eases off half way up: steeper from the eave to the middle, then at a
  // gentler angle up to the peak, so the top is low and blunt. The eave comes well past the posts and the footing.
  // Under it is a second, slightly darker layer of the same shape that reaches a little further out, so only its edge shows.
  // The straw picture is wrapped many times round, so its strands stay fine and run from the peak down to the eave
  const RT = RR + 0.8,
    HT = RT * 0.52,
    low = (0.64 * HT) / (RT * 0.5),
    yb = ry - 0.45,
    shape = new THREE.LatheGeometry([new THREE.Vector2(RT, 0), new THREE.Vector2(RT * 0.5, HT * 0.64), new THREE.Vector2(0.001, HT)], 44);
  {
    const uv = shape.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.round(RT * 1.1));
  }
  add(g, shape, thatch, [0, yb, 0]);
  add(g, shape, thatch2, [0, yb - 0.06, 0], [0, 0, 0], [1 + 0.07 / RT, 1, 1 + 0.07 / RT]);
  // the veranda: a ring of posts on stone bases round the edge of the footing, under the eave
  // (few of them, and stout)
  const n = Math.round((2 * Math.PI * (RR - 0.4)) / 4.4),
    ph = yb + low * (RT - (RR - 0.4)) - Y0 - 0.4;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2,
      x = Math.sin(a) * (RR - 0.4),
      z = Math.cos(a) * (RR - 0.4);
    cyl(g, 0.17, 0.2, ph, WOOD, [x, Y0 + ph / 2, z]);
    add(g, new THREE.BoxGeometry(0.52, 0.22, 0.52), STONE, [x, Y0 + 0.11, z], [0, a, 0]);
    add(g, new THREE.BoxGeometry(0.46, 0.14, 0.46), WOOD, [x, Y0 + ph - 0.07, z], [0, a, 0]);
  }
  SOLIDS.push({ x: q[0], z: q[1], r: (r + 1.1) * (q[3] || 1) });
  return g;
}

// ---------- what stands in a yard ----------
const hutBox = (g, w, h, d, m, p, r) => add(g, new THREE.BoxGeometry(w, h, d), m, p, r);
  // the wood store, between the sage's house and the hall: a small lean-to on four posts with one stack of split logs under it, and the chopping block beside it
function woodStore(q) {
  const { mud, band, lime, thatch, thatch2, clay } = HM,
    box = hutBox;
  {
    const g = site(q),
      LOGM = [toon(0x7a4a22, { rim: 0.1 }), toon(0x8a5a2c, { rim: 0.1 })];
    for (const sx of [-1, 1]) {
      cyl(g, 0.07, 0.09, 1.8, WOOD, [sx * 1.2, 0.9, 0.8]);
      cyl(g, 0.07, 0.09, 1.4, WOOD, [sx * 1.2, 0.7, -0.8]);
    }
    box(g, 3.1, 0.32, 2.5, thatch, [0, 1.86, 0], [-0.22, 0, 0]);
    box(g, 3.3, 0.12, 2.7, thatch2, [0, 1.68, 0], [-0.22, 0, 0]);
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 5 - (row % 2); i++)
        cyl(g, 0.11, 0.12, 1.5, LOGM[row % 2], [R(-0.04, 0.04), 0.14 + row * 0.21, -0.5 + i * 0.25 + (row % 2) * 0.12], [0, 0, Math.PI / 2]);
    cyl(g, 0.3, 0.34, 0.42, WOOD, [1.9, 0.21, 0.9]);
    cyl(g, 0.025, 0.03, 0.75, WOOD, [2.05, 0.7, 0.9], [0, 0, -0.5]);
    box(g, 0.22, 0.14, 0.05, toon(0x55585e, { rim: 0.3 }), [1.9, 0.48, 0.9], [0, 0, -0.5]);
    SOLIDS.push({ ...g.at(0, 0), r: 1.3 }, { ...g.at(1.9, 0.9), r: 0.4 });
  }
}
  // The masons' yard, out behind the top right house: a small open workshop, left as it was on the morning they were taken. Under a
  // thatch on four posts stands their bench, with a mallet and chisels still on it. To one side a guardian is half out of
  // its stone: head, shoulders and one arm cut, and below the waist still the square block, with a chisel left standing in
  // it. To the other side a second block lies across two logs with no more than a head roughed out at one end. Behind are
  // the blocks not yet begun. A hammer lies where it was dropped, a stool is on its side, and the ground is pale with dust
  // and chips. (Its near side, +z here, is toward the house)
// It gives back where each of the three masons stands to work
function masonYard(q) {
  const { mud, band, lime, thatch, thatch2, clay } = HM,
    box = hutBox;
  const MASON_AT = [];
  {
    const g = site(q),
      iron = toon(0x55585e, { rim: 0.3 }),
      pale = toon(0xb9b6ae, { rim: 0.15 }),
      dust = add(g, new THREE.CircleGeometry(4.2, 28), toon(0xd8d2c4, { rim: 0, transparent: true, depthWrite: false }), [0, 0.03, 0], [-Math.PI / 2, 0, 0]);
    dust.material.opacity = 0.32;
    dust.castShadow = false;
    // the shelter and the bench under it
    for (const sx of [-1, 1]) {
      cyl(g, 0.07, 0.09, 2.1, WOOD, [sx * 1.35, 1.05, 0.75]);
      cyl(g, 0.07, 0.09, 1.7, WOOD, [sx * 1.35, 0.85, -0.75]);
    }
    box(g, 3.3, 0.3, 2.3, thatch, [0, 2.12, 0], [-0.22, 0, 0]);
    box(g, 3.5, 0.12, 2.5, thatch2, [0, 1.95, 0], [-0.22, 0, 0]);
    box(g, 1.9, 0.09, 0.7, WOOD, [0, 0.82, -0.1]);
    for (const [lx, lz] of [
      [-0.85, -0.38],
      [0.85, -0.38],
      [-0.85, 0.18],
      [0.85, 0.18],
    ])
      cyl(g, 0.045, 0.05, 0.8, WOOD, [lx, 0.4, lz]);
    cyl(g, 0.09, 0.09, 0.2, WOOD, [-0.45, 0.94, -0.1], [0, 0, Math.PI / 2]);
    cyl(g, 0.02, 0.02, 0.34, WOOD, [-0.45, 0.94, 0.12], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++) cyl(g, 0.014, 0.018, 0.3, iron, [0.2 + i * 0.16, 0.885, -0.1 + i * 0.04], [Math.PI / 2, 0, 0.5 - i * 0.4]);
    // the guardian, half out of its block
    {
      const X = -2.7,
        Z = 0.3;
      box(g, 1.0, 0.3, 1.0, ROCKM[1], [X, 0.15, Z]);
      box(g, 0.86, 1.05, 0.62, ROCKM[0], [X, 0.82, Z]);
      // (the waist up is cut: chest, shoulders, head and tall crown, and his right arm down to the head of a mace)
      cyl(g, 0.3, 0.36, 0.62, pale, [X, 1.64, Z], [0, 0, 0], [1, 1, 0.72]);
      sph(g, 0.2, pale, [X, 2.14, Z + 0.02]);
      cyl(g, 0.1, 0.19, 0.3, pale, [X, 2.42, Z]);
      cyl(g, 0.09, 0.1, 0.62, pale, [X - 0.4, 1.62, Z + 0.06], [0, 0, -0.12]);
      sph(g, 0.15, pale, [X - 0.46, 1.24, Z + 0.1]);
      // (his left side is still the rough of the block)
      box(g, 0.36, 0.7, 0.5, ROCKM[0], [X + 0.36, 1.62, Z], [0, 0, 0.06]);
      // (a chisel left standing in the stone at his waist)
      cyl(g, 0.016, 0.02, 0.3, iron, [X + 0.1, 1.38, Z + 0.4], [1.1, 0, 0]);
      SOLIDS.push({ ...g.at(X, Z), r: 0.62 });
    }
    // the second, hardly begun, lying across two logs
    {
      const X = 2.7,
        Z = 0.2;
      for (const o of [-0.6, 0.6]) cyl(g, 0.11, 0.12, 1.0, WOOD, [X + o, 0.11, Z], [Math.PI / 2, 0, 0]);
      box(g, 2.0, 0.62, 0.72, ROCKM[1], [X, 0.53, Z], [0, 0.04, 0]);
      sph(g, 0.22, pale, [X - 1.0, 0.6, Z], [0.8, 1, 1]);
      SOLIDS.push({ ...g.at(X - 0.5, Z), r: 0.55 }, { ...g.at(X + 0.5, Z), r: 0.55 });
    }
    // the blocks not yet begun, at the back
    for (const [bx, by, bz, ry] of [
      [0.1, 0.24, -2.6, 0.1],
      [1.05, 0.24, -2.5, -0.15],
      [0.55, 0.72, -2.55, 0.3],
    ])
      box(g, 0.9, 0.48, 0.6, ROCKM[(bx * 10) & 1], [bx, by, bz], [0, ry, 0]);
    SOLIDS.push({ ...g.at(0.55, -2.55), r: 0.85 }, { ...g.at(0, -0.1), r: 0.9 });
    // left as it fell: a hammer on the ground, a stool on its side, a water pot tipped over, chips everywhere
    cyl(g, 0.02, 0.022, 0.8, WOOD, [-1.5, 0.03, 1.7], [Math.PI / 2, 0, 0.9]);
    box(g, 0.13, 0.13, 0.22, iron, [-1.2, 0.07, 1.46], [0, 0.9, 0]);
    cyl(g, 0.2, 0.2, 0.3, WOOD, [1.3, 0.2, 1.7], [0, 0.4, Math.PI / 2]);
    sph(g, 0.24, clay, [0.2, 0.2, 2.2], [1, 0.9, 1.15]);
    for (let i = 0; i < 26; i++) {
      const cx = i % 2 ? R(-3.6, -1.6) : R(1.4, 3.8),
        cz = R(-0.8, 1.6);
      box(g, R(0.06, 0.2), 0.05, R(0.05, 0.14), i % 3 ? pale : ROCKM[0], [cx, 0.04, cz], [0, R(0, 6), 0]).castShadow = false;
    }
    // where each of the three stands to work, and what he works at (h: how high his hammer falls)
    for (const [x, z, fx, fz, h] of [
      [-2.7, 1.3, -2.7, 0.3, 1.3],
      [2.7, 1.15, 2.7, 0.2, 0.75],
      [0.55, -1.35, 0.55, -2.55, 0.85],
    ])
      MASON_AT.push({ ...g.at(x, z), face: { ...g.at(fx, fz), h } });
  }
  return MASON_AT;
}
  // the cow's shelter: a low back wall, four posts and a sloping thatch roof, open at the front, with a trough and a heap of hay
function cowShed(q) {
  const { mud, band, lime, thatch, thatch2, clay } = HM,
    box = hutBox;
  {
    const g = site(q);
    box(g, 5.2, 0.14, 4.2, STONE, [0, 0.07, 0]);
    box(g, 4.6, 1.2, 0.3, mud, [0, 0.74, -1.6]);
    box(g, 4.66, 0.35, 0.36, band, [0, 0.31, -1.6]);
    for (const sx of [-1, 1]) {
      cyl(g, 0.09, 0.11, 2.2, WOOD, [sx * 2.2, 1.24, 1.5]);
      cyl(g, 0.09, 0.11, 1.7, WOOD, [sx * 2.2, 0.99, -1.6]);
      box(g, 0.1, 0.1, 3.3, WOOD, [sx * 2.2, 2.07, -0.05], [-0.16, 0, 0]);
    }
    box(g, 5.2, 0.18, 4.0, thatch, [0, 2.2, -0.05], [-0.16, 0, 0]);
    box(g, 5.4, 0.1, 4.2, thatch2, [0, 2.1, -0.05], [-0.16, 0, 0]);
    box(g, 1.8, 0.34, 0.55, WOOD, [-0.9, 0.31, -0.9]);
    sph(g, 0.75, thatch, [1.3, 0.5, -0.7], [1.2, 0.7, 1]);
    SOLIDS.push({ ...g.at(-1.1, -0.6), r: 1.6 }, { ...g.at(1.1, -0.6), r: 1.6 });
  }
}
  // three water jars of different sizes at the back of the sage's house
function waterJars(q) {
  const { mud, band, lime, thatch, thatch2, clay } = HM,
    box = hutBox;
  {
    const g = site(q);
    for (const [x, z, r] of [
      [0, 0, 0.42],
      [0.75, 0.25, 0.3],
      [0.3, 0.7, 0.24],
    ]) {
      sph(g, r, clay, [x, r * 0.85, z], [1, 0.9, 1]);
      tor(g, r * 0.4, r * 0.1, clay, [x, r * 1.72, z], [Math.PI / 2, 0, 0]);
    }
    SOLIDS.push({ ...g.at(0.3, 0.3), r: 0.8 });
  }
}
// ---------- the lotus pond ----------
// A round pond lying flat in the ground. Lotus leaves float
// on it, flat and round; among them are open flowers, pink with a yellow heart, and a few buds still closed on their stalks
function lotusPond(POND, A = 3.8) {
  const [PX, PZ, PA] = POND,
    B = A,
    g = site(POND),
    many = (geo, mat, list, shadow) => {
      const m = new THREE.InstancedMesh(geo, mat, list.length),
        o = new THREE.Object3D();
      list.forEach((q, i) => {
        o.position.set(q[0], q[1], q[2]);
        o.rotation.set(q[3], q[4], q[5], 'YXZ');
        o.scale.set(q[6], q[7], q[8]);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.castShadow = !!shadow;
      m.receiveShadow = true;
      g.add(m);
    },
    // a random spot on the water, no nearer the kerb than k (1 is the kerb itself)
    spot = (k) => {
      const a = R(0, 6.283),
        r = Math.sqrt(Math.random()) * k;
      return [Math.cos(a) * A * r, Math.sin(a) * B * r];
    };
  // the water lies flat in the ground, darker in the middle where it is deep, with a narrow margin of damp earth round it
  // and a few stones on the bank. There is no kerb
  const flat = (r, mat, y) => (add(g, new THREE.CircleGeometry(r, 56), mat, [0, y, 0], [-Math.PI / 2, 0, 0]).castShadow = false);
  flat(A + 0.45, toon(0x6e6044, { rim: 0 }), 0.006);
  flat(A, toon(0x3f8a94, { rim: 0 }), 0.012);
  flat(A * 0.62, toon(0x2f7484, { rim: 0 }), 0.016);
  for (let i = 0; i < 7; i++) {
    const a = R(0, 6.283),
      r = R(0.16, 0.34);
    add(
      g,
      new THREE.DodecahedronGeometry(r, 0),
      ROCKM[i % 2],
      [Math.cos(a) * (A + 0.35), r * 0.4, Math.sin(a) * (A + 0.35)],
      [R(0, 6), R(0, 6), R(0, 6)],
      [1.2, 0.8, 1],
    );
  }
  // leaves
  const pads = [];
  for (let i = 0; i < 26; i++) {
    const [x, z] = spot(0.88),
      r = R(0.24, 0.46);
    pads.push([x, 0.03 + i * 0.0005, z, -Math.PI / 2, R(0, 6.28), 0, r, r, 1]);
  }
  many(new THREE.CircleGeometry(1, 12, 0.35, 5.6), toon(0x3f8f45, { rim: 0.1 }), pads);
  // flowers: two rings of petals, the outer ones spread wide and the inner ones more upright, round a yellow heart
  const petals = [],
    hearts = [],
    stalks = [],
    buds = [];
  for (let i = 0; i < 7; i++) {
    const [x, z] = spot(0.8),
      s = R(0.85, 1.2),
      y = 0.07;
    for (let k = 0; k < 8; k++) petals.push([x, y, z, 1.05, (k / 8) * 6.283, 0, 0.075 * s, 0.2 * s, 0.03 * s]);
    for (let k = 0; k < 6; k++) petals.push([x, y + 0.01, z, 0.5, ((k + 0.5) / 6) * 6.283, 0, 0.06 * s, 0.17 * s, 0.03 * s]);
    hearts.push([x, y + 0.04, z, 0, 0, 0, 0.055 * s, 0.045 * s, 0.055 * s]);
  }
  for (let i = 0; i < 4; i++) {
    const [x, z] = spot(0.8),
      h = R(0.3, 0.5);
    stalks.push([x, 0.02 + h / 2, z, 0, 0, 0, 1, h, 1]);
    buds.push([x, 0.02 + h + 0.1, z, 0, 0, 0, 0.07, 0.16, 0.07]);
  }
  // (a petal is a small pointed leaf shape standing on its base, so that tipping it leans it outward from the flower's heart)
  const petalG = new THREE.SphereGeometry(1, 8, 6);
  petalG.translate(0, 1, 0);
  const pink = toon(0xf08ab0, { rim: 0.25 });
  many(petalG, pink, petals, true);
  many(new THREE.SphereGeometry(1, 8, 6), toon(0xf2c53a, { rim: 0.2 }), hearts);
  many(new THREE.CylinderGeometry(0.015, 0.015, 1, 5), toon(0x4a8a3c, { rim: 0 }), stalks);
  many(new THREE.SphereGeometry(1, 8, 6), pink, buds, true);
  // nobody walks through it
  SOLIDS.push({ x: PX, z: PZ, r: A - 0.1 });
}
