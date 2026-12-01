'use strict';
// Tataka: a yakshini cursed into a rakshasi, with the strength of a thousand elephants. Nothing of her is borrowed from the
// other demons. She has her own skeleton (broad, long in the arm, short in the leg, with a bone for her belly and one for
// her jaw), her own body sculpted on it, her own face, her own hair (which hangs and swings by its own weight), and her
// own way of moving: her feet are planted where they fall and her bulk rolls over them.
//   Six metres tall, and stooped. Skin the blue-black of a storm cloud, smeared with ash. Unbound rust-red hair. Round
//   burning eyes under a heavy brow, a wide mouth, two tusks curving up from the lower jaw; her face painted as the
//   demoness of Kathakali is, red about the eyes with white dots along the brow. What is left of a yakshini's gold: great
//   discs in her stretched ears, a collar, arm bands, bangles, anklets with bells. A band of dark cloth about her breast,
//   a ragged blood-red skirt, a garland of skulls. In her right fist, a limb torn from a tree.
// (Everything is made in her own small measure, about two units tall, and the whole of her is then scaled up.)
const TATAKA = (() => {
  const S = 2.9,
    Q = () => new THREE.Quaternion(),
    cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
    ss = (a, b, v) => {
      const t = cl((v - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    mixN = (a, b, t) => a + (b - a) * t;

  // ---------- skeleton (rest pose: arms out and down at 45 degrees, as the others' are) ----------
  const REST = {
    hips: [null, 0, 0.98, 0],
    spine: ['hips', 0, 1.14, 0.01],
    belly: ['spine', 0, 1.14, 0.15],
    chest: ['spine', 0, 1.36, 0],
    neck: ['chest', 0, 1.63, 0.01],
    head: ['neck', 0, 1.74, 0.04],
    clavL: ['chest', 0.08, 1.58, 0],
    armL: ['clavL', 0.36, 1.57, 0],
    foreL: ['armL', 0.66, 1.27, 0],
    handL: ['foreL', 0.97, 0.96, 0],
    clavR: ['chest', -0.08, 1.58, 0],
    armR: ['clavR', -0.36, 1.57, 0],
    foreR: ['armR', -0.66, 1.27, 0],
    handR: ['foreR', -0.97, 0.96, 0],
    legL: ['hips', 0.17, 0.95, 0],
    shinL: ['legL', 0.2, 0.52, 0],
    footL: ['shinL', 0.21, 0.1, 0],
    legR: ['hips', -0.17, 0.95, 0],
    shinR: ['legR', -0.2, 0.52, 0],
    footR: ['shinR', -0.21, 0.1, 0],
  };
  const BI = {},
    BN = Object.keys(REST);
  BN.forEach((n, i) => (BI[n] = i));
  const R3 = (n) => REST[n].slice(1),
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    addv = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    len = (a) => Math.hypot(a[0], a[1], a[2]);
  function makeRig() {
    const group = new THREE.Group(),
      bone = {},
      bones = [];
    for (const n of BN) {
      const [par, x, y, z] = REST[n],
        b = new THREE.Bone(),
        p = par ? REST[par] : [0, 0, 0, 0];
      b.name = n;
      b.position.set(x - p[1], y - p[2], z - p[3]);
      (par ? bone[par] : group).add(b);
      bone[n] = b;
      bones.push(b);
    }
    group.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(bones);
    return {
      group,
      bone,
      skin: (geo, mat) => {
        const m = new THREE.SkinnedMesh(geo, mat);
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        group.add(m);
        m.bind(skeleton, new THREE.Matrix4());
        return m;
      },
      on: (name, obj, world) => {
        const r = R3(name);
        obj.position.set(world[0] - r[0], world[1] - r[1], world[2] - r[2]);
        bone[name].add(obj);
        return obj;
      },
    };
  }

  // ---------- a distance field that looks only at what is near ----------
  // The same shapes as the engine's field() (tapered capsules and ellipsoids, melted together), but each point asks only
  // the shapes whose reach it is within. Her body is some ninety shapes in a big box, and asking all of them at every
  // point took seconds.
  function fieldH(prims, cs = 0.09) {
    const lo = [9, 9, 9],
      hi = [-9, -9, -9],
      bx = prims.map((p) => {
        let a, b;
        if (p[0] === 'c') {
          const r = Math.max(p[3], p[4]) + p[5] + 0.015;
          a = [0, 1, 2].map((i) => Math.min(p[1][i], p[2][i]) - r);
          b = [0, 1, 2].map((i) => Math.max(p[1][i], p[2][i]) + r);
        } else {
          const r = p[2],
            m = (p[3] * Math.max(...r)) / Math.min(...r) + 0.015;
          a = [0, 1, 2].map((i) => p[1][i] - r[i] - m);
          b = [0, 1, 2].map((i) => p[1][i] + r[i] + m);
        }
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], a[i]);
          hi[i] = Math.max(hi[i], b[i]);
        }
        return [a, b];
      }),
      n = [0, 1, 2].map((i) => Math.max(1, Math.ceil((hi[i] - lo[i]) / cs))),
      cells = new Array(n[0] * n[1] * n[2]);
    prims.forEach((p, pi) => {
      const [a, b] = bx[pi],
        i0 = [0, 1, 2].map((i) => Math.max(0, Math.floor((a[i] - lo[i]) / cs))),
        i1 = [0, 1, 2].map((i) => Math.min(n[i] - 1, Math.floor((b[i] - lo[i]) / cs)));
      for (let k = i0[2]; k <= i1[2]; k++)
        for (let j = i0[1]; j <= i1[1]; j++)
          for (let i = i0[0]; i <= i1[0]; i++) {
            const c = i + j * n[0] + k * n[0] * n[1];
            (cells[c] || (cells[c] = [])).push(p);
          }
    });
    return (x, y, z) => {
      const i = Math.floor((x - lo[0]) / cs),
        j = Math.floor((y - lo[1]) / cs),
        k = Math.floor((z - lo[2]) / cs);
      if (i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2]) return 9;
      const list = cells[i + j * n[0] + k * n[0] * n[1]];
      if (!list) return 9;
      let d = 9;
      for (const p of list) {
        let v;
        if (p[0] === 'c') {
          const a = p[1],
            b = p[2],
            ex = b[0] - a[0],
            ey = b[1] - a[1],
            ez = b[2] - a[2],
            px = x - a[0],
            py = y - a[1],
            pz = z - a[2];
          let h = (px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez);
          h = h < 0 ? 0 : h > 1 ? 1 : h;
          const dx = px - ex * h,
            dy = py - ey * h,
            dz = pz - ez * h;
          v = Math.sqrt(dx * dx + dy * dy + dz * dz) - (p[3] + (p[4] - p[3]) * h);
        } else {
          const c = p[1],
            r = p[2],
            qx = (x - c[0]) / r[0],
            qy = (y - c[1]) / r[1],
            qz = (z - c[2]) / r[2];
          v = (Math.sqrt(qx * qx + qy * qy + qz * qz) - 1) * Math.min(r[0], r[1], r[2]);
        }
        d = smin(d, v, p[p.length - 1]);
      }
      return d;
    };
  }
  const smax = (a, b, k) => -smin(-a, -b, k);

  // ---------- skinning: every point follows the bones it lies nearest ----------
  const sh = (s) => [s * 0.36, 1.57, 0],
    el = (s) => [s * 0.66, 1.27, 0],
    wr = (s) => [s * 0.97, 0.96, 0],
    hp = (s) => [s * 0.17, 0.95, 0],
    kn = (s) => [s * 0.2, 0.52, 0],
    an = (s) => [s * 0.21, 0.1, 0],
    adir = (s) => [s * 0.7071, -0.7071, 0];
  const SEG = [
    ['hips', [0, 0.9, 0], [0, 1.03, 0], 0],
    ['hips', [-0.16, 0.96, -0.04], [0.16, 0.96, -0.04], 0],
    ['spine', [0, 1.1, 0], [0, 1.27, 0], 0],
    ['belly', [0, 1.06, 0.2], [0, 1.2, 0.22], 0],
    ['chest', [0, 1.33, 0], [0, 1.52, 0], 0],
    ['chest', [-0.24, 1.5, 0], [0.24, 1.5, 0], 0],
    ['neck', [0, 1.62, 0], [0, 1.72, 0.03], 0],
    ['head', [0, 1.76, 0.04], [0, 1.95, 0.05], 0],
  ];
  for (const s of [1, -1]) {
    const c = s > 0 ? 'L' : 'R',
      w = wr(s),
      a = an(s);
    SEG.push(
      ['arm' + c, sh(s), el(s), s],
      ['fore' + c, el(s), w, s],
      ['hand' + c, w, addv(w, adir(s), 0.26), s],
      ['leg' + c, hp(s), kn(s), s],
      ['shin' + c, kn(s), a, s],
      ['foot' + c, a, [a[0], 0.03, 0.28], s],
    );
  }
  function weigh(geo, fix) {
    const p = geo.attributes.position,
      n = p.count,
      si = new Uint16Array(n * 4),
      sw = new Float32Array(n * 4),
      w = new Float32Array(BN.length);
    for (let i = 0; i < n; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      w.fill(0);
      for (const [name, a, b, side] of SEG) {
        if (side && x * side < -0.02) continue;
        const ex = b[0] - a[0],
          ey = b[1] - a[1],
          ez = b[2] - a[2],
          px = x - a[0],
          py = y - a[1],
          pz = z - a[2];
        let h = (px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez);
        h = h < 0 ? 0 : h > 1 ? 1 : h;
        const d2 = (px - ex * h) ** 2 + (py - ey * h) ** 2 + (pz - ez * h) ** 2;
        let v = 1 / (d2 + 0.0014) ** 2;
        // (an upper arm has no hold on the chest, nor a thigh on the belly)
        if (name.startsWith('arm')) v *= ss(0.24, 0.35, Math.abs(x));
        if (name.startsWith('leg')) v *= 1 - ss(0.93, 1.05, y);
        if (name === 'belly') v *= ss(0.02, 0.14, z) * 0.8;
        if (v > w[BI[name]]) w[BI[name]] = v;
      }
      if (fix) fix(w, x, y, z);
      let tot = 0;
      for (let k = 0; k < 4; k++) {
        let best = 0;
        for (let j = 1; j < w.length; j++) if (w[j] > w[best]) best = j;
        si[i * 4 + k] = best;
        sw[i * 4 + k] = w[best];
        tot += w[best];
        w[best] = 0;
      }
      for (let k = 0; k < 4; k++) sw[i * 4 + k] /= tot || 1;
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    return geo;
  }
  // (what is worn on the trunk follows the trunk alone)
  const noArms = (w) => {
      for (const n of ['armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'clavL', 'clavR']) w[BI[n]] = 0;
    },
    // (a skirt is one cloth: across its middle it follows both legs alike, and near the waist the hips)
    skirtW = (w, x, y) => {
      const t = ss(-0.15, 0.15, x),
        up = ss(0.78, 1.0, y),
        legs = 1 - up;
      w.fill(0);
      w[BI.hips] = up + 0.12;
      w[BI.legL] = legs * t;
      w[BI.legR] = legs * (1 - t);
    };

  // ---------- a tube along a line, as thick at each point as it is told to be ----------
  function tube(pts, rad, rs = 7, n = 0, col = null) {
    const cv = new THREE.CatmullRomCurve3(pts.map((q) => (q.isVector3 ? q : V3(...q)))),
      N = n || pts.length * 5,
      pos = [],
      idx = [],
      cols = [],
      up = V3(0.31, 0.2, 0.93).normalize(),
      T = V3(),
      A = V3(),
      B = V3();
    for (let i = 0; i <= N; i++) {
      const t = i / N,
        P = cv.getPoint(t),
        r = rad(t);
      cv.getTangent(t, T);
      A.crossVectors(T, up).normalize();
      B.crossVectors(T, A).normalize();
      for (let j = 0; j < rs; j++) {
        const a = (j / rs) * 6.2832;
        pos.push(P.x + (A.x * Math.cos(a) + B.x * Math.sin(a)) * r, P.y + (A.y * Math.cos(a) + B.y * Math.sin(a)) * r, P.z + (A.z * Math.cos(a) + B.z * Math.sin(a)) * r);
        if (col) cols.push(...col(t));
        if (i < N) {
          const q = i * rs + j,
            q1 = i * rs + ((j + 1) % rs);
          idx.push(q, q1, q + rs, q1, q1 + rs, q + rs);
        }
      }
    }
    // (closed at both ends)
    for (const [i, t] of [
      [0, 0],
      [N, 1],
    ]) {
      const P = cv.getPoint(t),
        c = pos.length / 3;
      pos.push(P.x, P.y, P.z);
      if (col) cols.push(...col(t));
      for (let j = 0; j < rs; j++) {
        const q = i * rs + j,
          q1 = i * rs + ((j + 1) % rs);
        if (i) idx.push(q, q1, c);
        else idx.push(q1, q, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // several such made one
  function merge(list) {
    const pos = [],
      col = [],
      idx = [];
    for (const g of list) {
      const o = pos.length / 3,
        p = g.attributes.position.array,
        c = g.attributes.color && g.attributes.color.array;
      for (let i = 0; i < p.length; i++) pos.push(p[i]);
      if (c) for (let i = 0; i < c.length; i++) col.push(c[i]);
      for (const i of g.index.array) idx.push(i + o);
      g.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // ---------- her body ----------
  const K = 0.045,
    P = [];
  for (const s of [1, -1]) {
    const S0 = sh(s),
      E = el(s),
      W = wr(s),
      D = adir(s),
      H = hp(s),
      Kn = kn(s),
      A = an(s),
      fm = L3(E, W, 0.35),
      bi = L3(S0, E, 0.45),
      cf = L3(Kn, A, 0.32),
      th = L3(H, Kn, 0.35);
    bi[2] += 0.02;
    cf[2] -= 0.035;
    th[2] += 0.03;
    P.push(
      // shoulder, upper arm, a forearm thicker than the arm above it
      ['e', S0, [0.135, 0.125, 0.125], K],
      ['c', S0, E, 0.105, 0.088, K],
      ['e', bi, [0.108, 0.11, 0.1], 0.03],
      ['e', [E[0], E[1], -0.035], [0.07, 0.07, 0.07], 0.03],
      ['c', E, fm, 0.088, 0.108, K],
      ['c', fm, W, 0.108, 0.07, K],
      ['c', [0, 1.64, -0.03], [s * 0.33, 1.6, -0.01], 0.085, 0.1, 0.06],
      ['c', addv(W, D, 0.04), addv(W, D, 0.13), 0.076, 0.07, 0.03],
      // thigh, knee, calf, and a broad flat foot with four toes
      ['c', H, Kn, 0.155, 0.11, K],
      ['e', th, [0.15, 0.17, 0.15], 0.04],
      ['e', [Kn[0], Kn[1], 0.035], [0.095, 0.09, 0.095], 0.03],
      ['c', Kn, cf, 0.1, 0.114, K],
      ['c', cf, A, 0.114, 0.07, K],
      ['c', [A[0], 0.062, -0.045], [A[0] + s * 0.02, 0.052, 0.2], 0.07, 0.075, 0.03],
      ['e', [A[0] + s * 0.025, 0.045, 0.22], [0.105, 0.045, 0.075], 0.02],
      // buttock, flank, breast
      ['e', [s * 0.15, 0.92, -0.1], [0.17, 0.16, 0.14], K],
      ['e', [s * 0.26, 1.12, -0.02], [0.1, 0.11, 0.12], 0.04],
      ['e', [s * 0.155, 1.408, 0.172], [0.146, 0.136, 0.134], 0.028],
      ['e', [s * 0.162, 1.342, 0.208], [0.128, 0.118, 0.116], 0.022],
    );
    for (let i = 0; i < 4; i++) {
      const o = i - 1.5,
        big = s * o < -1;
      P.push(['e', [A[0] + s * 0.025 + o * 0.047, 0.036, 0.3 - Math.abs(o) * 0.014], [big ? 0.032 : 0.026, big ? 0.032 : 0.027, big ? 0.05 : 0.04], 0.012]);
    }
    if (s > 0) {
      // her left hand, open: four long fingers hooked a little toward the palm, and a thumb
      const N = [-s * 0.7071, -0.7071, 0];
      for (let i = 0; i < 4; i++) {
        const base = addv(addv(W, D, 0.15), [0, 0, 1], (i - 1.5) * 0.04),
          mid = addv(addv(base, D, 0.09 - Math.abs(i - 1.5) * 0.008), N, 0.02),
          tip = addv(addv(mid, D, 0.055), N, 0.05);
        P.push(['c', base, mid, 0.026, 0.021, 0.014], ['c', mid, tip, 0.021, 0.012, 0.01]);
      }
      const tb = addv(addv(W, D, 0.07), [0, 0, 1], 0.07),
        tm = addv(addv(tb, D, 0.05), [0, 0, 1], 0.055);
      P.push(['c', tb, tm, 0.03, 0.024, 0.016], ['c', tm, addv(addv(tm, D, 0.05), N, 0.03), 0.024, 0.013, 0.01]);
    } else {
      // her right, a fist
      P.push(['e', addv(W, D, 0.145), [0.1, 0.1, 0.098], 0.03]);
      for (let i = 0; i < 4; i++) P.push(['e', addv(addv(W, D, 0.2), [0, 0, 1], (i - 1.5) * 0.045), [0.03, 0.03, 0.03], 0.015]);
    }
  }
  P.push(
    ['e', [0, 0.98, 0], [0.3, 0.19, 0.2], K],
    // a great belly, hanging over the hips a little
    ['e', [0, 1.17, 0.07], [0.3, 0.25, 0.25], 0.05],
    ['e', [0, 1.06, 0.14], [0.22, 0.13, 0.15], 0.04],
    ['e', [0, 1.22, -0.05], [0.27, 0.22, 0.17], 0.05],
    ['e', [0, 1.43, 0], [0.34, 0.2, 0.2], 0.05],
    // the hump of her stoop, and a thick neck
    ['e', [0, 1.57, -0.1], [0.3, 0.13, 0.16], 0.05],
    ['c', [0, 1.58, -0.01], [0, 1.76, 0.04], 0.108, 0.092, K],
  );
  const bodyF = fieldH(P),
    lowerF = fieldH([
      ...P.filter((p) => (p[0] === 'c' ? Math.max(p[1][1], p[2][1]) : p[1][1]) < 1.02 && Math.abs(p[0] === 'c' ? p[1][0] : p[1][0]) < 0.45),
      // (what fills the space between her thighs, so the skirt is one cloth and not two legs of it)
      ['e', [0, 0.74, 0.0], [0.2, 0.26, 0.15], 0.08],
    ]),
    // where the front of her is, at a place across and up her
    frontZ = (x, y) => {
      if (bodyF(x, y, 0) > 0) return 0;
      let a = 0,
        b = 0.6;
      for (let i = 0; i < 20; i++) {
        const m = (a + b) / 2;
        if (bodyF(x, y, m) < 0) a = m;
        else b = m;
      }
      return a;
    },
    // a place on her front, lifted off the skin along the skin's own slope
    onFront = (x, y, lift) => {
      const e = 0.006,
        z = frontZ(x, y),
        nx = -(frontZ(x + e, y) - frontZ(x - e, y)) / (2 * e),
        ny = -(frontZ(x, y + e) - frontZ(x, y - e)) / (2 * e),
        l = Math.hypot(nx, ny, 1);
      return [x + (nx / l) * lift, y + (ny / l) * lift, z + lift / l];
    },
    hash = (x, y, z) => {
      const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
      return h - Math.floor(h);
    };
  let GEO = null;
  function build() {
    if (GEO) return GEO;
    const t0 = performance.now();
    GEO = {};
    // skin: ash rubbed over the forearms, shins and shoulders in streaks; hands, feet, knees and elbows darker
    GEO.body = weigh(
      sculpt(bodyF, [-1.24, -0.01, -0.34], [1.24, 1.8, 0.44], 0.0125, (x, y, z) => {
        const ax = Math.abs(x),
          streak = Math.sin(x * 9 + y * 13 + Math.sin(z * 8) * 1.2) * Math.sin(y * 16 - x * 7 + z * 12),
          limb = Math.max(ss(0.62, 0.8, ax) * (1 - ss(0.95, 1.02, ax)), ss(0.5, 0.36, y) * ss(0.14, 0.2, y), ss(1.5, 1.6, y) * ss(0.2, 0.32, ax) * 0.8),
          ash = limb * ss(-0.2, 0.7, streak) * 0.5,
          dark = Math.max(ss(0.98, 1.1, ax) * 0.55, ss(0.13, 0.06, y) * 0.7, 0.5 * ss(0.07, 0.02, Math.hypot(ax - 0.2, y - 0.52, z - 0.06))),
          warm = ss(0.1, 0.3, z) * ss(1.0, 1.2, y) * ss(1.55, 1.35, y) * 0.16;
        return [mixN(1 + warm, 0.55, dark) + ash * 1.5, mixN(1 + warm * 0.4, 0.55, dark) + ash * 1.35, mixN(1, 0.6, dark) + ash * 0.95];
      }),
    );
    // the skirt: grown from her hips and thighs, falling to a torn hem above the knee, with a dark border above the hem
    const hem = (x, z) => {
        const a = Math.atan2(z, x),
          tri = Math.abs(((a * 5.5) / Math.PI) % 1) * 2 - 1;
        return 0.6 + 0.05 * Math.abs(tri) + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 11);
      },
      skirtF = (x, y, z) => {
        const a = Math.atan2(z, x),
          fold = (Math.sin(a * 15 + y * 9) * 0.013 + Math.sin(a * 37 - y * 5) * 0.004) * ss(1.03, 0.82, y);
        return Math.max(lowerF(x, y, z) - 0.036 - fold, y - 1.05, hem(x, z) - y);
      };
    GEO.skirt = weigh(
      sculpt(skirtF, [-0.5, 0.55, -0.36], [0.5, 1.07, 0.4], 0.0125, (x, y, z) => {
        const h = hem(x, z);
        return y < h + 0.035 ? [0.32, 0.3, 0.34] : y < h + 0.05 ? [1.9, 1.5, 0.5] : [1, 1, 1];
      }),
      skirtW,
    );
    // the breast band: a shell of cloth about her chest, edged with gold
    const bandF = (x, y, z) => Math.max(bodyF(x, y, z) - 0.02, Math.abs(bodyF(x, y, z) - 0.008) - 0.014, y - 1.475 - 0.02 * Math.cos(x * 9), 1.285 - y, Math.abs(x) - 0.335);
    GEO.band = weigh(
      sculpt(bandF, [-0.4, 1.24, -0.3], [0.4, 1.52, 0.34], 0.0105, (x, y) => (y > 1.445 - 0.02 * (1 - Math.cos(x * 9)) || y < 1.305 ? [2.6, 1.9, 0.5] : [1, 1, 1])),
      noArms,
    );
    // the collar: a heavy band of tarnished gold lying on her chest, and the cord of the garland of skulls
    const collar = [];
    for (let i = 0; i <= 18; i++) {
      const t = -1.3 + (i / 18) * 2.6;
      collar.push(onFront(Math.sin(t) * 0.2, 1.63 - Math.cos(t) * 0.15, 0.02));
    }
    GEO.collar = weigh(tube(collar, () => 0.019, 8, 60), noArms);
    GEO.mala = [];
    const cord = [];
    for (let i = 0; i <= 24; i++) {
      const t = -1.32 + (i / 24) * 2.64,
        x = Math.sin(t) * 0.275,
        y = 1.52 - Math.cos(t) * 0.4;
      cord.push(onFront(x, y, 0.022));
      if (i % 3 === 0 && i > 0 && i < 24) GEO.mala.push(onFront(x, y, 0.055));
    }
    GEO.cord = weigh(tube(cord, () => 0.008, 5, 72), noArms);
    GEO.head = headGeo();
    GEO.jaw = jawGeo();
    GEO.ms = performance.now() - t0;
    return GEO;
  }

  // ---------- her head ----------
  // (measured from the middle of her skull; the jaw is its own piece and swings on a hinge below her ears)
  const HK = 0.03,
    HP = [
      ['e', [0, 0.03, -0.03], [0.165, 0.16, 0.18], HK],
      ['e', [0, -0.1, -0.08], [0.12, 0.11, 0.11], 0.04],
      // a heavy brow, knotted in the middle
      ['c', [-0.1, 0.04, 0.122], [0.1, 0.04, 0.122], 0.042, 0.042, 0.03],
      ['e', [0, 0.05, 0.15], [0.045, 0.036, 0.03], 0.02],
      // a broad flat nose
      ['c', [0, 0.03, 0.15], [0, -0.045, 0.195], 0.026, 0.038, 0.02],
      ['e', [0, -0.058, 0.2], [0.046, 0.035, 0.04], 0.015],
      // the upper jaw, wide, and a thick upper lip along it
      ['e', [0, -0.098, 0.095], [0.128, 0.058, 0.1], HK],
      ['c', [-0.105, -0.128, 0.09], [-0.055, -0.136, 0.16], 0.02, 0.023, 0.02],
      ['c', [-0.055, -0.136, 0.16], [0.055, -0.136, 0.16], 0.023, 0.023, 0.02],
      ['c', [0.055, -0.136, 0.16], [0.105, -0.128, 0.09], 0.023, 0.02, 0.02],
    ];
  for (const s of [-1, 1])
    HP.push(
      ['e', [s * 0.105, -0.05, 0.085], [0.06, 0.055, 0.06], HK],
      ['e', [s * 0.044, -0.066, 0.172], [0.034, 0.028, 0.036], 0.012],
      // ears: long, pointed at the top, the lobes drawn down by the weight of what hangs in them
      ['e', [s * 0.17, 0.0, -0.02], [0.028, 0.075, 0.05], 0.02],
      ['c', [s * 0.175, 0.04, -0.03], [s * 0.215, 0.13, -0.065], 0.026, 0.008, 0.02],
      ['c', [s * 0.175, -0.05, -0.015], [s * 0.182, -0.145, -0.01], 0.022, 0.028, 0.015],
    );
  const headU = fieldH(HP, 0.06),
    eyeC = (s) => [s * 0.068, 0.0, 0.118],
    ell = (x, y, z, c, r) => (Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]) - 1) * Math.min(r[0], r[1], r[2]),
    headF = (x, y, z) => {
      let d = headU(x, y, z);
      // (the hollows her eyes sit in, and the roof of her mouth)
      d = smax(d, -ell(x, y, z, [x < 0 ? -0.068 : 0.068, 0.0, 0.145], [0.05, 0.036, 0.042]), 0.014);
      d = smax(d, -ell(x, y, z, [0, -0.19, 0.075], [0.098, 0.052, 0.095]), 0.012);
      return d;
    },
    headZ = (x, y) => {
      let a = 0,
        b = 0.3;
      for (let i = 0; i < 20; i++) {
        const m = (a + b) / 2;
        if (headF(x, y, m) < 0) a = m;
        else b = m;
      }
      return a;
    },
    SKIN_C = 0x303752,
    lin = (h) => new THREE.Color(h),
    tint = (h) => {
      const a = lin(h),
        b = lin(SKIN_C);
      return [a.r / b.r, a.g / b.g, a.b / b.b];
    },
    RED = tint(0xc8200f),
    LIP = tint(0x5e1014),
    MOUTH = tint(0x3a0a0e),
    ASH = tint(0x8d8fa0),
    mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function headGeo() {
    return sculpt(headF, [-0.25, -0.26, -0.23], [0.25, 0.22, 0.26], 0.0068, (x, y, z) => {
      let c = [1, 1, 1];
      const ax = Math.abs(x);
      // ash on the brow, down the nose and over the cheekbones: it is what lets her face be read against the dark
      const ash = Math.max(ss(0.105, 0.14, z) * ss(0.015, 0.04, y) * ss(0.115, 0.08, y) * 0.55, ss(0.02, 0.0, ax) * ss(0.15, 0.17, z) * ss(-0.05, -0.02, y) * 0.6, ss(0.05, 0.02, Math.hypot(ax - 0.115, y + 0.04)) * ss(0.06, 0.1, z) * 0.45);
      c = mix3(c, ASH, ash);
      // red about each eye, drawn out to a point toward the temple
      const ex = (ax - 0.082) / (ax > 0.082 ? 0.085 : 0.06),
        ey = (y - 0.002 - Math.max(0, ax - 0.082) * 0.35) / (0.046 * (1 - 0.5 * ss(0.082, 0.17, ax))),
        red = ss(1.08, 0.82, Math.hypot(ex, ey)) * ss(0.04, 0.07, z);
      c = mix3(c, RED, red);
      // lips; and the roof of the mouth dark
      c = mix3(c, LIP, ss(-0.118, -0.128, y) * ss(0.07, 0.1, z) * ss(-0.135, -0.11, -ax));
      if (ell(x, y, z, [0, -0.19, 0.075], [0.098, 0.052, 0.095]) < 0.012) c = MOUTH;
      return c;
    });
  }
  const JAW_AT = [0, -0.06, -0.02],
    JP = [
      ['e', [0, -0.205, 0.105], [0.085, 0.048, 0.07], HK],
      ['e', [0, -0.2, 0.05], [0.095, 0.04, 0.085], HK],
    ];
  for (const s of [-1, 1])
    JP.push(
      ['c', [s * 0.118, -0.085, -0.005], [s * 0.105, -0.175, 0.07], 0.034, 0.038, HK],
      ['c', [s * 0.105, -0.175, 0.07], [s * 0.05, -0.19, 0.15], 0.038, 0.034, HK],
      ['c', [s * 0.05, -0.19, 0.15], [0, -0.192, 0.162], 0.034, 0.034, HK],
      // the lower lip, thrust out
      ['c', [s * 0.095, -0.158, 0.1], [s * 0.05, -0.162, 0.168], 0.018, 0.022, 0.014],
      ['c', [s * 0.05, -0.162, 0.168], [0, -0.163, 0.18], 0.022, 0.023, 0.014],
    );
  const jawU = fieldH(JP, 0.06),
    jawF = (x, y, z) => smax(jawU(x, y, z), -ell(x, y, z, [0, -0.145, 0.07], [0.084, 0.04, 0.09]), 0.012);
  function jawGeo() {
    const g = sculpt(jawF, [-0.17, -0.27, -0.06], [0.17, -0.04, 0.22], 0.0068, (x, y, z) => {
      if (ell(x, y, z, [0, -0.145, 0.07], [0.084, 0.04, 0.09]) < 0.014) return MOUTH;
      return mix3([1, 1, 1], LIP, ss(-0.172, -0.16, y) * ss(0.08, 0.11, z));
    });
    g.translate(-JAW_AT[0], -JAW_AT[1], -JAW_AT[2]);
    return g;
  }

  // ---------- a skull, for the garland and for her hair ----------
  function skull(parent, bone, dark, at, k = 1) {
    const q = new THREE.Group();
    q.position.set(...at);
    q.scale.setScalar(k);
    parent.add(q);
    sph(q, 0.034, bone, [0, 0.004, 0], [1, 1.05, 1]);
    sph(q, 0.022, bone, [0, -0.028, 0.008], [1.05, 0.85, 0.95]);
    for (const e of [-1, 1]) sph(q, 0.0105, dark, [e * 0.014, 0.002, 0.027], [1, 1.15, 0.6]);
    sph(q, 0.005, dark, [0, -0.013, 0.031], [0.8, 1.2, 0.6]);
    add(q, new THREE.BoxGeometry(0.026, 0.005, 0.007), dark, [0, -0.034, 0.024]);
    return q;
  }

  // ---------- the branch: a limb torn from a tree, as long as she is tall to the shoulder ----------
  function makeBranch(mats) {
    const g = new THREE.Group(),
      wood = mats.wood,
      limb = (pts, r0, r1, rs = 7) =>
        add(
          g,
          tube(pts, (t) => (r0 + (r1 - r0) * t) * (1 + 0.1 * Math.sin(t * 23) * (1 - t)), rs),
          wood,
        ),
      leaf = (at, r, i) => {
        const m = add(g, new THREE.IcosahedronGeometry(r, 1), i % 2 ? mats.leaf : mats.leaf2, at, [i * 1.3, i * 2.1, 0], [1, 0.7, 1.15]);
        m.userData.leaf = true;
        return m;
      };
    // the limb itself: thick where she grips it, crooked, thinning to its end; the torn butt splays below her fist
    limb(
      [
        [0.0, -0.22, 0.0],
        [0.0, 0.0, 0.0],
        [0.03, 0.3, 0.02],
        [0.08, 0.6, 0.0],
        [0.02, 0.9, -0.04],
        [-0.04, 1.2, -0.02],
        [0.0, 1.48, 0.03],
      ],
      0.07,
      0.024,
      8,
    );
        for (let i = 0; i < 6; i++) add(g, new THREE.ConeGeometry(0.02, 0.11, 4), i % 2 ? mats.torn : wood, [Math.cos(i * 1.05) * 0.04, -0.26, Math.sin(i * 1.05) * 0.04], [Math.PI + Math.sin(i * 1.05) * 0.45, 0, -Math.cos(i * 1.05) * 0.45]);
    // forks, each ending in leaves; and one snapped short
    const forks = [
      [
        [0.08, 0.6, 0.0],
        [0.24, 0.78, 0.06],
        [0.34, 1.02, 0.1],
        [0.4, 1.2, 0.06],
      ],
      [
        [0.02, 0.9, -0.04],
        [-0.14, 1.04, -0.14],
        [-0.26, 1.24, -0.2],
        [-0.3, 1.4, -0.16],
      ],
      [
        [-0.04, 1.2, -0.02],
        [0.06, 1.34, 0.12],
        [0.1, 1.52, 0.2],
      ],
      [
        [0.24, 0.78, 0.06],
        [0.36, 0.84, -0.06],
        [0.46, 0.96, -0.12],
      ],
    ];
    forks.forEach((f, i) => {
      limb(f, i < 2 ? 0.036 : 0.024, 0.01, 6);
      const e = f[f.length - 1];
      leaf(e, 0.15 - i * 0.012, i);
      leaf([e[0] + 0.07, e[1] - 0.09, e[2] + 0.06], 0.1, i + 1);
    });
    limb(
      [
        [0.03, 0.3, 0.02],
        [-0.08, 0.4, 0.07],
        [-0.13, 0.46, 0.1],
      ],
      0.03,
      0.022,
      6,
    );
    add(g, new THREE.ConeGeometry(0.024, 0.05, 5), mats.torn, [-0.14, 0.475, 0.107], [0.5, 0, 1.0]);
    leaf([0.0, 1.5, 0.03], 0.17, 0);
    leaf([-0.1, 1.38, 0.1], 0.11, 3);
    leaf([0.12, 1.3, -0.08], 0.1, 2);
    return g;
  }

  // ---------- her hair: locks that hang from her head by their own weight ----------
  const LID = 0.02,
    LOCK_N = 6,
    LOCK_SUB = 3,
    LOCK_RS = 6,
    LOCKS = [];
  {
    const lock = (ang, y, rad, ln, r0, out) => {
      const a = (ang * Math.PI) / 180;
      LOCKS.push({ at: [Math.sin(a) * rad, y, Math.cos(a) * rad - 0.03], dir: V3(Math.sin(a) * out, 0.1 - (1 - out) * 0.9, Math.min(-0.15, Math.cos(a) * out)).normalize(), ln, r0 });
    };
    // long ones from low round the back of her head, down to her waist, and a shorter row above them. None before her
    // ears: stooped as she is they hung in front of her face, and from the side there was no face to see
    for (let i = 0; i < 15; i++) lock(112 + i * 9.7, -0.07 + ((i * 7) % 3) * 0.022, 0.158, 0.135 + ((i * 5) % 4) * 0.012, 0.03, 0.55);
    for (let i = 0; i < 11; i++) lock(108 + i * 14.4, 0.03 + ((i * 3) % 2) * 0.03, 0.17, 0.105 + ((i * 3) % 3) * 0.014, 0.028, 0.8);
  }
  const RINGS = (LOCK_N - 1) * LOCK_SUB + 1;
  function makeHair(mat) {
    const nl = LOCKS.length,
      nv = nl * (RINGS * LOCK_RS + 1),
      geo = new THREE.BufferGeometry(),
      col = new Float32Array(nv * 3),
      idx = [];
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    for (let l = 0; l < nl; l++) {
      const o = l * (RINGS * LOCK_RS + 1);
      for (let i = 0; i < RINGS; i++) {
        const t = i / (RINGS - 1),
          c = 0.5 + 0.9 * t + 0.25 * hash(l, i, 0);
        for (let j = 0; j < LOCK_RS; j++) {
          const q = o + i * LOCK_RS + j;
          col.set([c, c * (0.85 + 0.25 * t), c * 0.8], q * 3);
          if (i < RINGS - 1) {
            const q1 = o + i * LOCK_RS + ((j + 1) % LOCK_RS);
            idx.push(q, q1, q + LOCK_RS, q1, q1 + LOCK_RS, q + LOCK_RS);
          } else idx.push(q, o + i * LOCK_RS + ((j + 1) % LOCK_RS), o + RINGS * LOCK_RS);
        }
      }
      col.set([1.6, 1.5, 1.1], (o + RINGS * LOCK_RS) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.castShadow = true;
    return m;
  }
  const hA = V3(),
    hB = V3(),
    hC = V3(),
    hT = V3(),
    hU = V3(),
    hV = V3(),
    hP = V3(),
    BALLS = [
      // (what her hair may not pass through: her head, her neck and shoulders, her back; each a ball on a bone)
      ['head', [0, 1.885, 0.065], 0.2],
      ['head', [0, 1.8, 0.1], 0.15],
      ['chest', [0, 1.6, -0.05], 0.3],
      ['chest', [0.3, 1.6, 0], 0.17],
      ['chest', [-0.3, 1.6, 0], 0.17],
      ['chest', [0, 1.4, -0.02], 0.34],
      ['spine', [0, 1.18, 0.02], 0.34],
    ];
  function hairUpdate(tk, dt) {
    const H = tk.hair,
      pts = H.pts,
      head = tk.headG,
      k = tk.g.scale.x * S,
      first = !H.live;
    H.live = true;
    dt = Math.min(dt, 0.033);
    // where the balls are now
    for (let b = 0; b < BALLS.length; b++) {
      const [bn, at, r] = BALLS[b],
        rr = R3(bn);
      H.ball[b].set(at[0] - rr[0], at[1] - rr[1], at[2] - rr[2]);
      tk.rig.bone[bn].localToWorld(H.ball[b]);
      H.ballR[b] = r * k;
    }
    for (let l = 0; l < LOCKS.length; l++) {
      const L = LOCKS[l],
        o = l * LOCK_N,
        seg = L.ln * k;
      head.localToWorld(hA.set(...L.at));
      // (the way the lock springs from her head: outward, turning with it)
      hB.copy(L.dir).transformDirection(head.matrixWorld);
      if (first)
        for (let i = 0; i < LOCK_N; i++) {
          pts[o + i].copy(hA).addScaledVector(hB, seg * i * 0.5);
          pts[o + i].y -= seg * i * 0.8;
          H.old[o + i].copy(pts[o + i]);
        }
      pts[o].copy(hA);
      for (let i = 1; i < LOCK_N; i++) {
        const p = pts[o + i],
          q = H.old[o + i];
        hC.copy(p);
        p.x += (p.x - q.x) * 0.965;
        p.y += (p.y - q.y) * 0.965 - 26 * dt * dt * (k / S);
        p.z += (p.z - q.z) * 0.965;
        // (wind of her own making: a little restlessness, so it is never quite still)
        p.x += Math.sin(tk.t * 1.7 + l * 1.3 + i) * 0.0009 * k;
        p.z += Math.cos(tk.t * 1.3 + l * 2.1 + i) * 0.0009 * k;
        q.copy(hC);
      }
      // the root of each lock stands out from her head before it falls: that is what makes a mane of it
      hC.copy(hA).addScaledVector(hB, seg);
      pts[o + 1].lerp(hC, 0.35);
      hC.copy(hA).addScaledVector(hB, seg * 1.7);
      hC.y -= seg * 0.5;
      pts[o + 2].lerp(hC, 0.06);
      for (let it = 0; it < 3; it++) {
        for (let i = 1; i < LOCK_N; i++) {
          const a = pts[o + i - 1],
            p = pts[o + i];
          hC.subVectors(p, a);
          const d = hC.length() || 1e-6;
          if (i === 1) p.copy(a).addScaledVector(hC, seg / d);
          else {
            const e = ((d - seg) / d) * 0.5;
            a.addScaledVector(hC, e);
            p.addScaledVector(hC, -e);
          }
        }
        for (let i = 1; i < LOCK_N; i++) {
          const p = pts[o + i];
          for (let b = 0; b < BALLS.length; b++) {
            hC.subVectors(p, H.ball[b]);
            const d = hC.length(),
              r = H.ballR[b] + L.r0 * k * 0.6;
            if (d < r) p.addScaledVector(hC, (r - d) / (d || 1e-6));
          }
          const gy = tk.g.position.y + 0.03 * k;
          if (p.y < gy) p.y = gy;
        }
      }
    }
    // the locks drawn: a tapering tube through each one's points
    const pos = H.mesh.geometry.attributes.position,
      nor = H.mesh.geometry.attributes.normal,
      per = RINGS * LOCK_RS + 1;
    for (let l = 0; l < LOCKS.length; l++) {
      const L = LOCKS[l],
        o = l * LOCK_N,
        vo = l * per;
      for (let i = 0; i < RINGS; i++) {
        const f = i / LOCK_SUB,
          i1 = Math.min(LOCK_N - 2, Math.floor(f)),
          u = f - i1,
          p0 = pts[o + Math.max(0, i1 - 1)],
          p1 = pts[o + i1],
          p2 = pts[o + i1 + 1],
          p3 = pts[o + Math.min(LOCK_N - 1, i1 + 2)],
          u2 = u * u,
          u3 = u2 * u,
          c0 = -0.5 * u3 + u2 - 0.5 * u,
          c1 = 1.5 * u3 - 2.5 * u2 + 1,
          c2 = -1.5 * u3 + 2 * u2 + 0.5 * u,
          c3 = 0.5 * u3 - 0.5 * u2;
        hP.set(p0.x * c0 + p1.x * c1 + p2.x * c2 + p3.x * c3, p0.y * c0 + p1.y * c1 + p2.y * c2 + p3.y * c3, p0.z * c0 + p1.z * c1 + p2.z * c2 + p3.z * c3);
        hT.subVectors(p2, p1).normalize();
        hU.set(0.37, 0.12, 0.92).cross(hT).normalize();
        hV.crossVectors(hT, hU);
        const t = i / (RINGS - 1),
          r = L.r0 * k * (0.7 + 0.5 * Math.sin(Math.min(1, t * 3) * 1.5708)) * (1 - 0.85 * t * t) * (1 + 0.12 * Math.sin(t * 19 + l));
        for (let j = 0; j < LOCK_RS; j++) {
          const a = (j / LOCK_RS) * 6.2832,
            ca = Math.cos(a),
            sa = Math.sin(a),
            nx = hU.x * ca + hV.x * sa,
            ny = hU.y * ca + hV.y * sa,
            nz = hU.z * ca + hV.z * sa,
            q = vo + i * LOCK_RS + j;
          pos.setXYZ(q, hP.x + nx * r, hP.y + ny * r, hP.z + nz * r);
          nor.setXYZ(q, nx, ny, nz);
        }
        if (i === RINGS - 1) {
          pos.setXYZ(vo + per - 1, hP.x + hT.x * r * 2, hP.y + hT.y * r * 2, hP.z + hT.z * r * 2);
          nor.setXYZ(vo + per - 1, hT.x, hT.y, hT.z);
        }
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }

  // ---------- making her ----------
  const ALL = [];
  function make(x, z, face = 0, into = null) {
    const G = build(),
      g = into || new THREE.Group(),
      R = makeRig(),
      skin = toon(SKIN_C, { vertexColors: true, rim: 0.7, emissive: 0x090c18 }),
      sk = toon(SKIN_C, { rim: 0.7, emissive: 0x090c18 }),
      cloth = toon(0x7a1512, { vertexColors: true, rim: 0.25 }),
      band = toon(0x4a0e16, { vertexColors: true, rim: 0.25 }),
      gold = toon(0xb98a2c, { emissive: 0x2a1800, rim: 0.55 }),
      brass = toon(0x8f6a26, { emissive: 0x1a1000, rim: 0.5 }),
      bone = toon(0xd8cdb0, { rim: 0.4 }),
      ivory = toon(0xe9e0c4, { rim: 0.45 }),
      dark = toon(0x120c12, { rim: 0.1 }),
      hairM = toon(0x7a2410, { vertexColors: true, rim: 0.4, emissive: 0x2a0b04 }),
      hairP = toon(0x6a1f0e, { rim: 0.35, emissive: 0x1e0803 }),
      nail = toon(0x1c1820, { rim: 0.3 }),
      tongue = toon(0x9a2a2a, { rim: 0.2 }),
      white = toon(0xf2ece0, { rim: 0.2, emissive: 0x3a3830 }),
      eyeW = toon(0xe6d7a0, { emissive: 0x6a5a20, rim: 0.2 }),
      ember = new THREE.MeshBasicMaterial({ color: 0xff5a14 }),
      mark = new THREE.MeshBasicMaterial({ color: 0xff3418 }),
      gemR = new THREE.MeshBasicMaterial({ color: 0xc81e28 }),
      bmats = {
        wood: toon(0x4a3222, { rim: 0.15 }),
        torn: toon(0x9c7a50, { rim: 0.2 }),
        leaf: toon(0x35582c, { rim: 0.3 }),
        leaf2: toon(0x47702f, { rim: 0.3 }),
      };
    if (!into) {
      g.position.set(x, groundY(x, z), z);
      g.rotation.y = face;
      scene.add(g);
    }
    R.group.scale.setScalar(S);
    g.add(R.group);
    R.skin(G.body, skin);
    R.skin(G.skirt, cloth);
    R.skin(G.band, band);
    R.skin(G.collar, gold);
    R.skin(G.cord, dark);
    // ----- the garland of skulls, each hung where the cord passes
    G.mala.forEach((q, i) => {
      const mid = Math.abs(i - (G.mala.length - 1) / 2),
        sk0 = skull(new THREE.Group(), bone, dark, [0, 0, 0], 1.25 - mid * 0.08);
      sk0.rotation.set(0.25, (i - (G.mala.length - 1) / 2) * 0.22, 0);
      R.on(q[1] > 1.32 ? 'chest' : q[2] > 0.2 ? 'belly' : 'spine', sk0, q);
    });
    // ----- the collar's pendant, and a girdle of gold with bells
    {
      const c = onFront(0, 1.475, 0.03),
        pg = R.on('chest', new THREE.Group(), c);
      pg.rotation.x = -0.25;
      sph(pg, 0.05, gold, [0, -0.02, 0], [1, 1.25, 0.35]);
      sph(pg, 0.02, gemR, [0, -0.02, 0.014], [1, 1.25, 0.6]);
      const gd = R.on('hips', new THREE.Group(), [0, 1.03, 0.005]);
      tor(gd, 0.31, 0.022, gold, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 0.76, 1]);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.2832,
          bx = Math.sin(a) * 0.315,
          bz = Math.cos(a) * 0.24;
        cyl(gd, 0.004, 0.004, 0.05, dark, [bx, -0.04, bz]);
        sph(gd, 0.022, brass, [bx, -0.075, bz], [1, 1.15, 1]);
      }
      // (a tongue of ochre cloth from the girdle, in front, with a gold end)
      const tg = R.on('hips', new THREE.Group(), [0, 0.84, 0.27]);
      add(tg, new THREE.BoxGeometry(0.15, 0.36, 0.014), toon(0xb8741e, { rim: 0.2 }), [0, 0, 0], [0.1, 0, 0]);
      add(tg, new THREE.BoxGeometry(0.156, 0.04, 0.017), gold, [0, -0.165, 0.016], [0.1, 0, 0]);
      for (let i = 0; i < 3; i++) add(tg, new THREE.ConeGeometry(0.022, 0.07, 4), toon(0xb8741e, { rim: 0.2 }), [(i - 1) * 0.05, -0.22, 0.02], [Math.PI + 0.1, 0, 0]);
    }
    // ----- rings: a band on each upper arm, bangles at the wrists, anklets with bells
    const ringOn = (bn, a, b, t, rad, tube0, mat) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(rad, tube0, 8, 28), mat);
      m.castShadow = true;
      m.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(...sub(b, a)).normalize());
      return R.on(bn, m, L3(a, b, t));
    };
    for (const s of [1, -1]) {
      const c = s > 0 ? 'L' : 'R';
      ringOn('arm' + c, sh(s), el(s), 0.52, 0.108, 0.02, gold);
      ringOn('arm' + c, sh(s), el(s), 0.6, 0.104, 0.008, brass);
      {
        // (the arm band's boss: a serpent's hood, outward)
        const a = L3(sh(s), el(s), 0.52),
          q = R.on('arm' + c, new THREE.Group(), [a[0] + s * 0.085, a[1] + 0.085, 0]);
        q.rotation.z = s * -0.785;
        sph(q, 0.045, gold, [0, 0.03, 0], [1, 1.5, 0.5]);
        sph(q, 0.014, gemR, [0, 0.04, 0.02]);
      }
      for (let i = 0; i < 4; i++) ringOn('fore' + c, el(s), wr(s), 0.74 + i * 0.065, 0.097 - i * 0.008, 0.011, i % 2 ? brass : gold);
      for (let i = 0; i < 2; i++) ringOn('shin' + c, kn(s), an(s), 0.8 + i * 0.09, 0.094 - i * 0.012, 0.014, gold);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.2832,
          A = an(s);
        sph(R.on('shin' + c, new THREE.Group(), [A[0] + Math.cos(a) * 0.092, 0.135, Math.sin(a) * 0.092]), 0.02, brass, [0, 0, 0], [1, 1.15, 1]);
      }
      // nails on her toes, and claws on her open hand
      for (let i = 0; i < 4; i++) {
        const o = i - 1.5,
          A = an(s);
        sph(R.on('foot' + c, new THREE.Group(), [A[0] + s * 0.025 + o * 0.047, 0.05, 0.33 - Math.abs(o) * 0.014]), 0.02, nail, [0, 0, 0], [1, 0.6, 1.3]);
      }
      if (s > 0) {
        const W = wr(s),
          D = adir(s),
          N = [-s * 0.7071, -0.7071, 0];
        for (let i = 0; i < 4; i++) {
          const base = addv(addv(W, D, 0.15), [0, 0, 1], (i - 1.5) * 0.04),
            mid = addv(addv(base, D, 0.09 - Math.abs(i - 1.5) * 0.008), N, 0.02),
            tip = addv(addv(mid, D, 0.055), N, 0.05),
            c0 = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.07, 6), nail);
          c0.castShadow = true;
          c0.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(...sub(tip, mid)).normalize());
          R.on('hand' + c, c0, addv(tip, sub(tip, mid), 0.25));
        }
      }
    }
    // ----- her head
    const head = R.on('head', new THREE.Group(), [0, 1.885, 0.065]);
    add(head, G.head, skin);
    const jaw = new THREE.Group();
    jaw.position.set(...JAW_AT);
    head.add(jaw);
    add(jaw, G.jaw, skin);
    const J = (p) => sub(p, JAW_AT);
    // (the dark of her mouth, and her tongue)
    sph(head, 0.08, dark, [0, -0.12, 0.03], [1.15, 0.6, 1]);
    sph(jaw, 0.05, tongue, J([0, -0.168, 0.085]), [1.2, 0.32, 1.5]);
    // teeth: a row above and a row below, a fang at each corner above, and from the lower jaw two tusks that curve up
    // and out past her lip
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) / 4,
        x = Math.sin(a * 1.15) * 0.088,
        z = 0.062 + Math.cos(a * 1.15) * 0.088,
        fang = Math.abs(i - 4) === 3;
      add(head, new THREE.ConeGeometry(fang ? 0.013 : 0.0095, fang ? 0.06 : 0.026, 6), ivory, [x, -0.152 - (fang ? 0.016 : 0), z], [Math.PI, 0, 0]);
      if (Math.abs(i - 4) < 3) add(jaw, new THREE.ConeGeometry(0.009, 0.024, 6), ivory, J([x * 0.92, -0.152, z * 0.95 + 0.004]));
    }
    for (const s of [-1, 1])
      add(
        jaw,
        tube(
          [
            [s * 0.074, -0.185, 0.112],
            [s * 0.098, -0.15, 0.15],
            [s * 0.128, -0.1, 0.172],
            [s * 0.15, -0.045, 0.172],
            [s * 0.158, 0.0, 0.158],
          ].map(J),
          (t) => 0.027 * (1 - t * 0.9) * (0.75 + 0.25 * Math.min(1, t * 6)),
          8,
          16,
        ),
        ivory,
      );
    // eyes: round and staring, a burning ring for the iris; a heavy lid over each, that can close
    const lids = [];
    for (const s of [-1, 1]) {
      const c = eyeC(s);
      sph(head, 0.041, eyeW, c, [1, 1, 0.92]);
      sph(head, 0.023, ember, [c[0] * 0.97, c[1] - 0.003, c[2] + 0.027], [1, 1, 0.45]);
      sph(head, 0.0105, dark, [c[0] * 0.97, c[1] - 0.003, c[2] + 0.036], [1, 1, 0.4]);
      // (and a small glow before it, so that in the dark her eyes are seen from far off)
      const gl = glow(0xff6a20, 0.16);
      gl.position.set(c[0] * 0.97, c[1] - 0.003, c[2] + 0.05);
      gl.material.opacity = 0.55;
      head.add(gl);
      const lid = add(head, new THREE.SphereGeometry(0.0435, 20, 10, 0, 6.2832, 0, 1.32), sk, c);
      lid.rotation.set(LID, 0, s * 0.42);
      lids.push(lid);
      // (the white dots of her face paint: an arc over each brow, a line down each cheek)
      for (let i = 0; i < 6; i++) {
        const dx = s * (0.03 + i * 0.022),
          dy = 0.088 + Math.sin((i / 5) * Math.PI) * 0.02 - i * 0.004;
        sph(head, 0.0075, white, [dx, dy, headZ(dx, dy) + 0.002], [1, 1, 0.45]);
      }
      for (let i = 0; i < 4; i++) {
        const dx = s * (0.142 - i * 0.012),
          dy = -0.03 - i * 0.026;
        sph(head, 0.007, white, [dx, dy, headZ(dx, dy) + 0.002], [1, 1, 0.45]);
      }
      // the discs in her ears, gold with a red heart, and a bell under each
      const dg = new THREE.Group();
      dg.position.set(s * 0.186, -0.15, -0.01);
      head.add(dg);
      cyl(dg, 0.066, 0.066, 0.02, gold, [0, 0, 0], [0, 0, Math.PI / 2]);
      tor(dg, 0.066, 0.011, brass, [0, 0, 0], [0, Math.PI / 2, 0]);
      sph(dg, 0.026, gemR, [s * 0.008, 0, 0], [0.5, 1, 1]);
      sph(dg, 0.02, brass, [0, -0.095, 0], [1, 1.2, 1]);
    }
    // (the mark on her brow, and a ring through her nose)
    sph(head, 0.014, mark, [0, 0.098, headZ(0, 0.098) + 0.002], [0.55, 1.7, 0.4]);
    tor(head, 0.022, 0.0055, gold, [0.045, -0.088, 0.186], [0.2, 0.9, 0]);
    // hair: a cap of it on her skull, and standing out of that a mane of stiff matted tufts, each springing up and back
    // and drooping at its end (the long locks that hang below are made apart, and move)
    sph(head, 0.172, hairP, [0, 0.07, -0.062], [1.08, 1.0, 1.08]);
    {
      const parts = [];
      for (let i = 0; i < 96; i++) {
        const h1 = hash(i, 1, 0),
          h2 = hash(i, 2, 0),
          h3 = hash(i, 3, 0),
          az = ((58 + ((i * 244.9) % 244)) * Math.PI) / 180,
          elv = -0.25 + (((i * 0.618) % 1) ** 0.8) * 1.75,
          d = V3(Math.sin(az) * Math.cos(elv), Math.sin(elv), Math.cos(az) * Math.cos(elv)),
          root = [d.x * 0.17, 0.07 + d.y * 0.155, -0.062 + d.z * 0.172],
          ln = 0.2 + h1 * 0.2,
          // (they lean back, and the higher ones stand more upright)
          o = V3(d.x * 1.0, d.y * 0.8 + 0.25, d.z * 0.8 - 0.35).normalize(),
          p1 = addv(root, [o.x, o.y, o.z], ln * 0.5),
          p2 = addv(p1, [o.x * 0.8 + (h2 - 0.5) * 0.5, o.y * 0.5 - 0.35, o.z * 0.9 - 0.2], ln * 0.4),
          p3 = addv(p2, [o.x * 0.4 + (h3 - 0.5) * 0.5, -0.9, o.z * 0.5 - 0.1], ln * 0.34);
        if (d.z > 0.12 && d.y < 0.6) continue;
        parts.push(
          tube(
            [root, p1, p2, p3],
            (t) => (0.034 + h1 * 0.012) * (0.55 + 0.6 * Math.sin(Math.min(1, t * 2.4) * 1.5708)) * (1 - t * t * 0.97),
            5,
            9,
            (t) => {
              const c = 0.55 + 1.0 * t + h2 * 0.25;
              return [c, c * (0.85 + 0.25 * t), c * 0.8];
            },
          ),
        );
      }
      add(head, merge(parts), hairM);
    }
    // (bound in it above her brow: a skull)
    skull(head, bone, dark, [0, 0.205, 0.105], 1.15).rotation.x = -0.35;
    // ----- the branch, in her right fist
    const branch = makeBranch(bmats),
      fist = addv(wr(-1), adir(-1), 0.14);
    R.on('handR', branch, fist);
    // (a dull red glow about her, low: against dark ground at night it is what shows where she is)
    const aura = glow(0xff3a18, 3.6);
    aura.material.opacity = 0.22;
    R.on('spine', aura, [0, 1.25, -0.1]);
    // ----- hair
    const hairMesh = makeHair(hairM);
    scene.add(hairMesh);
    const tk = {
      g,
      rig: R,
      headG: head,
      jaw,
      lids,
      branch,
      t: Math.random() * 9,
      ph: 0,
      wW: 0,
      mode: 'idle',
      act: null,
      speed: 1.7,
      turn: 0,
      belly: 0,
      bellyV: 0,
      blink: 2,
      look: 0,
      hair: {
        mesh: hairMesh,
        pts: Array.from({ length: LOCKS.length * LOCK_N }, () => V3()),
        old: Array.from({ length: LOCKS.length * LOCK_N }, () => V3()),
        ball: BALLS.map(() => V3()),
        ballR: [],
      },
      mats: new Set([hairM]),
      skin,
      sk,
      overW: 0,
      fw: 0,
    };
    g.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        tk.mats.add(o.material);
      }
    });
    ALL.push(tk);
    pose(tk, 0);
    return tk;
  }
  function remove(tk) {
    scene.remove(tk.g, tk.hair.mesh);
    tk.hair.mesh.geometry.dispose();
    tk.mats.forEach((m) => m.dispose());
    ALL.splice(ALL.indexOf(tk), 1);
  }

  // ---------- how she moves ----------
  // A pose is given as plainly as it can be: where her hips are and how each part of her trunk is turned; for each arm,
  // which way the upper arm points and which way the forearm, as she herself would say it (x to her left, y up, z before
  // her); which way the branch points; how far her jaw hangs. Her legs are not posed at all: each foot is given a place
  // on the ground and the leg is bent to reach it.
  const STAND = {
      hip: [0, -0.085, 0],
      hipR: [0.06, 0, 0],
      spine: [0.24, 0, 0],
      chest: [0.2, 0, 0],
      neck: [-0.12, 0, 0],
      head: [-0.3, 0, 0],
      clavL: 0,
      clavR: 0,
      aL: [0.3, -0.93, 0.12],
      fL: [0.12, -0.86, 0.5],
      aR: [-0.34, -0.92, 0.1],
      fR: [-0.2, -0.82, 0.52],
      br: [-0.3, -0.3, -0.9],
      jaw: 0.3,
      tw: 0,
    },
    ARMS = ['aL', 'fL', 'aR', 'fR', 'br'],
    TRUNK = ['hip', 'hipR', 'spine', 'chest', 'neck', 'head'],
    blend = (a, b, t) => {
      const o = {};
      for (const k in a) {
        const x = a[k],
          y = b[k] === undefined ? x : b[k];
        o[k] = typeof x === 'number' ? x + (y - x) * t : [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
      }
      return o;
    },
    // a run of poses, each at its moment; between two of them she eases from one to the other
    seq = (u, keys) => {
      for (let i = 0; i < keys.length - 1; i++)
        if (u <= keys[i + 1][0]) {
          const e = keys[i + 1][2] || 1;
          let t = cl((u - keys[i][0]) / (keys[i + 1][0] - keys[i][0]));
          // (e > 1: she holds back and then comes through fast, as a blow does)
          t = e > 1 ? Math.pow(t, e) : t * t * (3 - 2 * t);
          return blend(keys[i][1], keys[i + 1][1], t);
        }
      return keys[keys.length - 1][1];
    },
    with_ = (o) => Object.assign({}, STAND, o);
  // The sweep: she turns away to her right and draws the branch back behind her, low; then her whole trunk comes round
  // and the branch with it, flat across everything in front of her, and on past to her left; and she hauls it back.
  const SWEEP_BACK = with_({
      hip: [-0.07, -0.13, -0.03],
      hipR: [0.05, -0.3, 0],
      spine: [0.2, -0.3, 0],
      chest: [0.14, -0.35, -0.06],
      head: [-0.25, 0.6, 0],
      aL: [0.45, -0.6, 0.66],
      fL: [0.2, -0.3, 0.93],
      aR: [-0.86, -0.3, -0.42],
      fR: [-0.75, 0.05, -0.66],
      br: [-0.72, 0.25, -0.65],
      jaw: 0.3,
      clavR: 0.25,
    }),
    SWEEP_MID = with_({
      hip: [0.02, -0.17, 0.06],
      hipR: [0.14, 0.1, 0],
      spine: [0.34, 0.15, 0],
      chest: [0.24, 0.2, 0],
      head: [-0.36, -0.2, 0],
      aL: [0.7, -0.6, -0.4],
      fL: [0.6, -0.7, 0.4],
      aR: [-0.5, -0.38, 0.78],
      fR: [-0.2, -0.3, 0.93],
      br: [-0.1, -0.03, 0.98],
      jaw: 0.6,
    }),
    SWEEP_END = with_({
      hip: [0.08, -0.15, 0.05],
      hipR: [0.12, 0.34, 0],
      spine: [0.3, 0.34, 0],
      chest: [0.2, 0.4, 0.06],
      head: [-0.32, -0.55, 0],
      aL: [0.75, -0.5, -0.45],
      fL: [0.7, -0.7, 0.15],
      aR: [0.2, -0.45, 0.87],
      fR: [0.6, -0.35, 0.72],
      br: [0.82, -0.02, 0.55],
      jaw: 0.5,
    }),
    SWEEP = (u) =>
      seq(u, [
        [0, STAND],
        [0.36, SWEEP_BACK],
        [0.43, SWEEP_BACK],
        [0.52, SWEEP_MID, 1.6],
        [0.6, SWEEP_END],
        [0.74, SWEEP_END],
        [1, STAND],
      ]),
    // The slam: she rears up and back with the branch high over her head, her free hand flung up beside it; then all of
    // her comes down with it and the branch strikes the ground before her; she stays bent over it a moment.
    SLAM_UP = with_({
      hip: [0, -0.03, -0.06],
      hipR: [-0.14, 0, 0],
      spine: [-0.16, 0, 0],
      chest: [-0.2, 0, 0],
      neck: [0.05, 0, 0],
      head: [-0.3, 0, 0],
      aL: [0.5, 0.62, 0.3],
      fL: [0.3, 0.9, 0.1],
      aR: [-0.38, 0.86, -0.2],
      fR: [-0.12, 0.9, -0.42],
      br: [0.02, 0.8, -0.6],
      jaw: 0.75,
      clavL: 0.3,
      clavR: 0.35,
    }),
    SLAM_DOWN = with_({
      hip: [0, -0.24, 0.1],
      hipR: [0.34, 0, 0],
      spine: [0.5, 0, 0],
      chest: [0.36, 0, 0],
      neck: [-0.2, 0, 0],
      head: [-0.5, 0, 0],
      aL: [0.55, -0.6, 0.58],
      fL: [0.3, -0.85, 0.42],
      aR: [-0.2, -0.5, 0.84],
      fR: [-0.06, -0.52, 0.85],
      br: [0.04, -0.38, 0.92],
      jaw: 0.45,
    }),
    SLAM = (u) =>
      seq(u, [
        [0, STAND],
        [0.34, SLAM_UP],
        [0.44, SLAM_UP],
        [0.53, SLAM_DOWN, 2.2],
        [0.72, SLAM_DOWN],
        [1, STAND],
      ]),
    // The roar: she gathers herself, then throws her head back and her arms wide and lets it out, shaking with it.
    ROAR_IN = with_({
      hip: [0, -0.16, 0],
      spine: [0.36, 0, 0],
      chest: [0.26, 0, 0],
      head: [-0.1, 0, 0],
      aL: [0.3, -0.8, 0.5],
      fL: [-0.2, -0.5, 0.85],
      aR: [-0.3, -0.8, 0.5],
      fR: [0.1, -0.55, 0.83],
      br: [-0.25, 0.1, 0.96],
      jaw: 0.05,
    }),
    ROAR_OUT = with_({
      hip: [0, -0.06, -0.03],
      hipR: [-0.08, 0, 0],
      spine: [-0.06, 0, 0],
      chest: [-0.2, 0, 0],
      neck: [-0.25, 0, 0],
      head: [-0.5, 0, 0],
      aL: [0.82, -0.5, 0.2],
      fL: [0.9, -0.3, 0.3],
      aR: [-0.82, -0.5, 0.15],
      fR: [-0.9, -0.2, 0.35],
      br: [-0.85, 0.5, 0.1],
      jaw: 1,
      clavL: -0.15,
      clavR: -0.15,
    }),
    ROAR = (u) =>
      seq(u, [
        [0, STAND],
        [0.22, ROAR_IN],
        [0.34, ROAR_OUT, 1.5],
        [0.8, ROAR_OUT],
        [1, STAND],
      ]),
    // The boulder: she stoops and gets both hands under it; she straightens, and it comes up out of the earth and over
    // her head, her arms shaking; she holds it there; and then her whole trunk whips forward and it is gone.
    ROCK_STOOP = with_({
      hip: [0, -0.3, 0.1],
      hipR: [0.5, 0, 0],
      spine: [0.62, 0, 0],
      chest: [0.42, 0, 0],
      head: [-0.75, 0, 0],
      aL: [0.2, -0.72, 0.66],
      fL: [-0.05, -0.8, 0.6],
      aR: [-0.2, -0.72, 0.66],
      fR: [0.05, -0.8, 0.6],
      br: [-0.9, 0.1, -0.4],
      jaw: 0.5,
    }),
    ROCK_UP = with_({
      hip: [0, -0.05, -0.05],
      hipR: [-0.12, 0, 0],
      spine: [-0.14, 0, 0],
      chest: [-0.18, 0, 0],
      neck: [0.05, 0, 0],
      head: [-0.25, 0, 0],
      aL: [0.5, 0.86, -0.05],
      fL: [-0.5, 0.86, 0.05],
      aR: [-0.5, 0.86, -0.05],
      fR: [0.5, 0.86, 0.05],
      br: [-0.75, 0.6, -0.3],
      jaw: 0.85,
      clavL: 0.35,
      clavR: 0.35,
    }),
    ROCK_GO = with_({
      hip: [0, -0.16, 0.1],
      hipR: [0.3, 0, 0],
      spine: [0.46, 0, 0],
      chest: [0.3, 0, 0],
      head: [-0.45, 0, 0],
      aL: [0.3, 0.2, 0.93],
      fL: [0.1, 0.0, 1],
      aR: [-0.3, 0.2, 0.93],
      fR: [-0.1, 0.0, 1],
      br: [-0.5, -0.1, 0.86],
      jaw: 1,
    }),
    BOULDER = (u) =>
      seq(u, [
        [0, STAND],
        [0.15, ROCK_STOOP],
        [0.26, ROCK_STOOP],
        [0.48, ROCK_UP],
        [0.8, ROCK_UP],
        [0.9, ROCK_GO, 1.8],
        [0.95, ROCK_GO],
        [1, STAND],
      ]),
    // Pawing: low, one hand on the ground, her head down and her eyes up along the line she has chosen.
    PAW = with_({
      hip: [0, -0.3, 0.06],
      hipR: [0.42, 0, 0],
      spine: [0.5, 0, 0],
      chest: [0.3, 0, 0],
      neck: [-0.15, 0, 0],
      head: [-0.8, 0, 0],
      aL: [0.3, -0.8, 0.5],
      fL: [0.1, -0.92, 0.38],
      aR: [-0.6, -0.5, -0.6],
      fR: [-0.5, -0.3, -0.8],
      br: [-0.4, 0.22, -0.9],
      jaw: 0.6,
    }),
    // Stunned: on her haunches, slumped, her arms hanging to the ground.
    STUN = with_({
      hip: [0, -0.42, 0.04],
      hipR: [0.3, 0, 0.05],
      spine: [0.55, 0, 0.08],
      chest: [0.36, 0, 0.06],
      neck: [0.3, 0, 0],
      head: [0.3, 0, 0],
      aL: [0.3, -0.92, 0.25],
      fL: [0.15, -0.95, 0.25],
      aR: [-0.3, -0.92, 0.25],
      fR: [-0.2, -0.92, 0.3],
      br: [-0.6, -0.22, 0.75],
      jaw: 0.55,
    }),
    // Dying: her knees have gone, her head is back, her arms are loose.
    DEAD = with_({
      hip: [0, -0.5, 0.0],
      hipR: [0.1, 0, 0],
      spine: [0.12, 0, 0.06],
      chest: [0.05, 0, 0],
      neck: [-0.2, 0, 0],
      head: [-0.35, 0.3, 0.2],
      aL: [0.4, -0.9, 0.15],
      fL: [0.35, -0.93, 0.1],
      aR: [-0.4, -0.9, 0.15],
      fR: [-0.35, -0.93, 0.1],
      br: [-0.7, -0.3, 0.6],
      jaw: 1,
    }),
    ACTS = { sweep: [SWEEP, 2.5, 0.52], slam: [SLAM, 2.7, 0.53], roar: [ROAR, 3.0, 0.34], boulder: [BOULDER, 4.0, 0.86] };
  const STRIDE = 0.56,
    BETA = 0.64,
    L1 = len(sub(kn(1), hp(1))),
    L2 = len(sub(an(1), kn(1))),
    qH = Q(),
    qS = Q(),
    qC = Q(),
    qCl = Q(),
    qA = Q(),
    qF = Q(),
    qT = Q(),
    qI = Q(),
    qTw = Q(),
    EU = new THREE.Euler(),
    vA = V3(),
    vB = V3(),
    vC = V3(),
    vD = V3(),
    vH = V3(),
    vK = V3(),
    vN = V3(),
    UPY = V3(0, 1, 0),
    restA = { L: V3(...adir(1)), R: V3(...adir(-1)) },
    restLeg = { L: V3(...sub(kn(1), hp(1))).normalize(), R: V3(...sub(kn(-1), hp(-1))).normalize() },
    restShin = { L: V3(...sub(an(1), kn(1))).normalize(), R: V3(...sub(an(-1), kn(-1))).normalize() },
    eu = (q, a) => q.setFromEuler(EU.set(a[0], a[1], a[2]));
  function pose(tk, dt) {
    const B = tk.rig.bone,
      W = tk.wW,
      ph = tk.ph,
      c1 = Math.cos(6.2832 * (ph - BETA / 2)),
      s1 = Math.sin(6.2832 * ph),
      co1 = Math.cos(6.2832 * ph),
      bob = Math.cos(12.5664 * (ph - BETA / 2)),
      t = tk.t,
      br = Math.sin(t * 1.5),
      idle = 1 - W,
      ST = tk.stride || STRIDE,
      run = tk.run || 0;
    // ----- standing and walking, as one pose
    let p = blend(STAND, STAND, 0);
    // (breathing: slow and deep; and her weight shifting from foot to foot as she stands)
    p.chest[0] -= br * 0.03;
    p.spine[0] += br * 0.012;
    p.clavL = p.clavR = br * 0.06;
    p.hip[0] += Math.sin(t * 0.43) * 0.035 * idle;
    p.hipR[2] += Math.sin(t * 0.43) * 0.03 * idle;
    p.spine[2] -= Math.sin(t * 0.43) * 0.03 * idle;
    p.head[1] += (Math.sin(t * 0.31) * 0.3 + Math.sin(t * 0.83 + 1) * 0.12) * idle;
    p.head[0] += Math.sin(t * 0.57 + 2) * 0.06 * idle;
    p.jaw += 0.05 * Math.sin(t * 1.5 + 0.6) + 0.04;
    // (walking: her hips swing out over whichever foot bears her, dip between steps and turn with the leading leg; her
    // trunk leans into it and rolls the other way; her arms swing against her legs, the right one little, for the branch
    // drags behind it)
    p.hip[0] += 0.085 * c1 * W;
    p.hip[1] += (-0.03 + 0.032 * bob) * W;
    p.hipR[2] += -0.075 * c1 * W;
    p.hipR[1] += -0.13 * co1 * W;
    p.spine[0] += 0.07 * W;
    p.spine[2] += 0.11 * c1 * W;
    p.spine[1] += 0.1 * co1 * W;
    p.chest[1] += 0.14 * co1 * W;
    p.chest[2] += 0.04 * c1 * W;
    p.head[1] -= 0.1 * co1 * W;
    p.head[2] -= 0.07 * c1 * W;
    p.head[0] += 0.03 * bob * W;
    p.aL[2] += -0.34 * co1 * W;
    p.fL[2] += (-0.3 * co1 + 0.1) * W;
    p.aL[0] += 0.08 * W;
    p.aR[2] += (0.1 * co1 - 0.12) * W;
    p.fR[2] += (0.08 * co1 - 0.3) * W;
    p.fR[0] += -0.1 * W;
    p.br[1] += 0.03 * bob * W;
    p.br[0] += 0.05 * s1 * W;
    // ----- whatever she is doing over that
    // (running: she is thrown forward into it, her free arm reaching, the branch streaming behind)
    p.spine[0] += 0.3 * run;
    p.chest[0] += 0.12 * run;
    p.head[0] -= 0.36 * run;
    p.jaw += 0.5 * run;
    p.fL[2] += 0.3 * run;
    p.br[1] += 0.25 * run;
    // (struck: she is checked by it for a moment)
    p.spine[0] -= 0.1 * (tk.fw || 0);
    p.head[0] -= 0.16 * (tk.fw || 0);
    p.chest[1] += 0.06 * (tk.fw || 0);
    // ----- whatever she is doing over that
    let hit = false,
      began = null;
    // (a pose laid over the one she has: her trunk moved by as much as it differs from standing, her arms taken to it)
    const lay = (a, w, wt) => {
      for (const k of TRUNK) for (let i = 0; i < 3; i++) p[k][i] += (a[k][i] - STAND[k][i]) * wt;
      for (const k of ARMS) for (let i = 0; i < 3; i++) p[k][i] = p[k][i] + (a[k][i] - p[k][i]) * w;
      p.jaw = Math.max(p.jaw, a.jaw * wt);
      p.clavL += a.clavL * wt;
      p.clavR += a.clavR * wt;
    };
    if (tk.act) {
      const A = ACTS[tk.act.k],
        u0 = tk.act.u;
      if (tk.act.fresh) {
        tk.act.fresh = false;
        began = tk.act.k;
      }
      tk.act.u += (dt / A[1]) * (tk.act.rate || 1);
      const u = Math.min(1, tk.act.u),
        a = A[0](u);
      // (she comes out of her walk into it, and back)
      lay(a, ss(0, 0.12, u) * ss(1, 0.86, u), 1);
      if ((tk.act.k === 'roar' && u > 0.34 && u < 0.8) || (tk.act.k === 'boulder' && u > 0.5 && u < 0.8)) {
        // (she shakes with it)
        const q = Math.sin(t * 47) * (tk.act.k === 'roar' ? 0.012 : 0.006);
        p.head[2] += q * 1.6;
        p.chest[2] += q;
        p.jaw += Math.sin(t * 31) * 0.05;
      }
      hit = u0 < A[2] && u >= A[2];
      if (tk.act.u >= 1) tk.act = null;
    }
    if (tk.over && tk.overW > 0.002) {
      lay(tk.over, tk.overW, tk.overW);
      if (tk.over === STUN) {
        // (she sways where she kneels, her head rolling)
        p.hip[0] += Math.sin(t * 2.1) * 0.04 * tk.overW;
        p.head[2] += Math.sin(t * 2.6) * 0.3 * tk.overW;
        p.head[1] += Math.cos(t * 1.9) * 0.2 * tk.overW;
        p.spine[2] += Math.sin(t * 2.1 + 1) * 0.06 * tk.overW;
      }
    }
    // ----- her trunk
    B.hips.position.set(p.hip[0], R3('hips')[1] + p.hip[1], p.hip[2]);
    eu(B.hips.quaternion, p.hipR);
    eu(B.spine.quaternion, p.spine);
    eu(B.chest.quaternion, p.chest);
    eu(B.neck.quaternion, p.neck);
    eu(B.head.quaternion, p.head);
    eu(B.clavL.quaternion, [0, 0, p.clavL]);
    eu(B.clavR.quaternion, [0, 0, -p.clavR]);
    tk.jaw.rotation.x = p.jaw * 0.62;
    // (her belly lags behind her and catches up: see the footfalls, below)
    tk.bellyV += (-tk.belly * 90 - tk.bellyV * 9) * dt;
    tk.belly += tk.bellyV * dt;
    B.belly.position.y = R3('belly')[1] - R3('spine')[1] + cl(tk.belly, -0.05, 0.05);
    B.belly.scale.set(1 - tk.belly * 1.5, 1, 1 - tk.belly * 1.5);
    qH.copy(B.hips.quaternion);
    qS.copy(qH).multiply(B.spine.quaternion);
    qC.copy(qS).multiply(B.chest.quaternion);
    // ----- her arms: each bone turned to point where the pose says, as her chest is turned
    for (const c of ['L', 'R']) {
      qCl.copy(qC).multiply(B['clav' + c].quaternion);
      vA.set(...p['a' + c])
        .normalize()
        .applyQuaternion(qC);
      vB.set(...p['f' + c])
        .normalize()
        .applyQuaternion(qC);
      qA.setFromUnitVectors(restA[c], vA);
      qF.setFromUnitVectors(restA[c], vB);
      B['arm' + c].quaternion.copy(qI.copy(qCl).invert()).multiply(qA);
      B['fore' + c].quaternion.copy(qI.copy(qA).invert()).multiply(qF);
      B['hand' + c].quaternion.identity();
      if (c === 'R') {
        // (the branch: its own way, whatever her hand is doing. It is told where to point as she stands, not as her
        // chest leans, except that it turns with her when she turns)
        EU.setFromQuaternion(qC, 'YXZ');
        qTw.setFromAxisAngle(UPY, EU.y);
        vC.set(...p.br)
          .normalize()
          .applyQuaternion(qTw);
        qT.setFromUnitVectors(UPY, vC);
        tk.branch.quaternion.copy(qI.copy(qF).invert()).multiply(qT);
      } else B.handL.quaternion.setFromEuler(EU.set(0, 0, 0.25 + 0.1 * br));
    }
    // ----- her legs: each foot has its place, and the leg bends to it
    let fell = 0;
    for (const c of ['L', 'R']) {
      const sg = c === 'L' ? 1 : -1,
        u = (((ph + (c === 'L' ? 0 : 0.5)) % 1) + 1) % 1;
      let fz, fy, pitch;
      if (u < BETA) {
        const q = u / BETA;
        fz = ST * (0.5 - q);
        fy = 0;
        // (heel first; flat; then the heel lifts as she goes over it)
        pitch = -0.3 * ss(0.14, 0, q) + 0.55 * ss(0.72, 1, q);
      } else {
        const q = (u - BETA) / (1 - BETA),
          e = q * q * (3 - 2 * q);
        fz = ST * (-0.5 + e);
        fy = 0.17 * Math.sin(Math.PI * Math.pow(q, 0.8));
        pitch = 0.55 * (1 - ss(0, 0.5, q)) - 0.3 * ss(0.55, 1, q);
      }
      // (a footfall: the ground takes it, and so does her belly)
      if (W > 0.3 && tk['u' + c] > 0.5 && u < 0.5) fell = sg;
      tk['u' + c] = u;
      vH.set(sg * 0.17, -0.03, 0)
        .applyQuaternion(qH)
        .add(B.hips.position);
      vD.set(sg * (0.25 + 0.02 * W), 0.1 + fy * W, 0.02 + fz * W);
      if (tk.foot) vD.x += tk.foot[c][0], (vD.y += tk.foot[c][1]), (vD.z += tk.foot[c][2]);
      vN.subVectors(vD, vH);
      let d = vN.length();
      const mx = L1 + L2 - 0.004;
      if (d > mx) {
        vD.copy(vH).addScaledVector(vN, mx / d);
        d = mx;
      }
      vN.normalize();
      const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d),
        h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      // (her knees go forward and a little out)
      vC.set(sg * 0.42, 0, 1).applyQuaternion(qTw.setFromAxisAngle(UPY, p.hipR[1] * 0.5));
      vC.addScaledVector(vN, -vC.dot(vN)).normalize();
      vK.copy(vH).addScaledVector(vN, a).addScaledVector(vC, h);
      qA.setFromUnitVectors(restLeg[c], vA.subVectors(vK, vH).normalize());
      qF.setFromUnitVectors(restShin[c], vB.subVectors(vD, vK).normalize());
      B['leg' + c].quaternion.copy(qI.copy(qH).invert()).multiply(qA);
      B['shin' + c].quaternion.copy(qI.copy(qA).invert()).multiply(qF);
      // (her feet turn out)
      qT.setFromEuler(EU.set(pitch * W, sg * 0.3, 0, 'YXZ'));
      B['foot' + c].quaternion.copy(qI.copy(qF).invert()).multiply(qT);
    }
    return { fell, hit, began };
  }

  // one frame of her: she walks if she is walking, takes her pose, and what follows from it (dust, hair) is seen to
  function step(tk, dt) {
    const g = tk.g;
    tk.t += dt;
    // (she walks where she is headed, at the pace her stride sets; an act roots her to the spot)
    const walking = tk.mode === 'walk' && !tk.act;
    tk.wW += ((walking ? 1 : 0) - tk.wW) * Math.min(1, dt * (tk.wRate || 2.2));
    if (tk.wW < 0.002) tk.wW = 0;
    if (tk.to) {
      const dx = tk.to.x - g.position.x,
        dz = tk.to.z - g.position.z,
        want = Math.atan2(dx, dz),
        da = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)),
        tr = dt * (tk.turnRate || 0.9);
      if (!tk.act || tk.turnInAct) g.rotation.y += cl(da, -tr, tr);
      if (Math.hypot(dx, dz) < 1.2 && tk.onArrive) tk.onArrive(tk);
    }
    const k = g.scale.x * S,
      v = tk.wW * tk.speed;
    tk.ph += (dt * v * BETA) / ((tk.stride || STRIDE) * k);
    g.position.x += Math.sin(g.rotation.y) * v * dt;
    g.position.z += Math.cos(g.rotation.y) * v * dt;
    g.position.y = groundY(g.position.x, g.position.z);
    tk.overW += ((tk.over && tk.overOn ? 1 : 0) - tk.overW) * Math.min(1, dt * (tk.overRate || 5));
    tk.fw = Math.max(0, (tk.fw || 0) - dt * 3.5);
    // (she blinks, slowly)
    tk.blink -= dt;
    if (tk.blink < 0) tk.blink = 2.5 + Math.random() * 4;
    for (const l of tk.lids) l.rotation.x = LID + (tk.blink < 0.16 || tk.shut ? 1.3 : 0);
    if (tk.pin) tk.act = { k: tk.pin.k, u: tk.pin.u };
    const ev = pose(tk, dt);
    // (fallen: the whole of her goes over onto her face)
    tk.rig.group.rotation.x = (tk.fall || 0) * 1.5;
    tk.rig.group.position.set(0, (tk.fall || 0) * 0.16 * S, 0);
    // (wasting away, or sunk into her own dust)
    if (tk.dis !== tk.disWas) {
      tk.disWas = tk.dis;
      tk.mats.forEach((m) => m.userData.dis && (m.userData.dis.value = tk.dis || 0));
      g.visible = tk.hair.mesh.visible = (tk.dis || 0) < 0.97;
    }
    g.updateMatrixWorld(true);
    const near = typeof tgt !== 'undefined' ? cl(1.25 - Math.hypot(g.position.x - tgt.x, g.position.z - tgt.z) / 48, 0.15, 1) : 1,
      quake = (n) => typeof shake !== 'undefined' && (shake = Math.max(shake, n * near));
    if (ev.fell && g.visible) {
      const f = tk.rig.bone[ev.fell > 0 ? 'footL' : 'footR'].getWorldPosition(vA);
      f.y = g.position.y + 0.1;
      puff(f, 0xcbb48a, 26, 2.6, 0.8, 2, 0.5 * k * 0.3);
      quake(tk.run ? 0.2 : 0.1);
      tk.bellyV -= 0.5;
      SFX.step(near);
      if (tk.onStep) tk.onStep(tk, f);
    }
    if (ev.hit && tk.act) {
      const kind = tk.act.k;
      if (kind === 'roar') {
        tk.bellyV += 0.3;
        quake(0.12);
      } else if (kind === 'sweep' || kind === 'slam') {
        // (where the far end of the branch is at that moment)
        tk.branch.localToWorld(vA.set(0, 1.35, 0));
        if (kind === 'slam') {
          vA.y = g.position.y + 0.1;
          puff(vA, 0xd9c49a, 70, 6, 0.9, 3, 0.8);
          puff(vA, 0x47702f, 16, 5, 1.2, 6, 0.5);
          ring(vA, 3.2, 0xffd9a0, 0.6);
          quake(0.4);
          tk.bellyV -= 0.9;
          SFX.impact(near);
        } else {
          puff(vA, 0x47702f, 20, 5, 1.0, 5, 0.6);
          puff(vA, 0xd9c49a, 20, 3, 0.6, 2, 0.6);
          quake(0.16);
          SFX.whoosh(near);
        }
      }
      if (tk.onHit) tk.onHit(tk, kind, vA);
    }
    if (ev.began) {
      if (ev.began === 'roar') (tk.howl ? SFX.howl : SFX.roar)(near);
      else if (ev.began === 'sweep' || ev.began === 'slam') SFX.grunt(near);
    }
    if (g.visible) hairUpdate(tk, dt);
  }
  function update(dt) {
    for (const tk of ALL) if (!tk.d) step(tk, dt);
  }
  const act = (tk, k, rate = 1) => {
    if (!tk.act && ACTS[k]) tk.act = { k, u: 0, rate, fresh: true };
  };

  // ---------- her voice, and the sound of her ----------
  // There are no recordings: every sound is made on the spot from tones and hiss. Each is given how near she is (0 to 1),
  // and is that much louder. (Nothing sounds until the player has touched a key or the mouse: a browser allows none before.)
  const SFX = (() => {
    let ac = null,
      nz = null,
      out = null;
    const wake = () => {
        if (!ac) {
          try {
            ac = new (window.AudioContext || window.webkitAudioContext)();
            out = ac.createGain();
            out.gain.value = 0.55;
            out.connect(ac.destination);
            nz = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
            const c = nz.getChannelData(0);
            for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1;
          } catch (e) {
            ac = null;
          }
        }
        if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      },
      ok = () => ac && ac.state === 'running' && !window.MUTE,
      // an envelope: up to `v` in `a` seconds, then away to nothing by `d`
      env = (v, a, d, t0 = 0) => {
        const g = ac.createGain(),
          t = ac.currentTime + t0;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        g.connect(out);
        return g;
      },
      tone = (type, f0, f1, v, a, d, t0 = 0, into = null) => {
        const o = ac.createOscillator(),
          t = ac.currentTime + t0;
        o.type = type;
        o.frequency.setValueAtTime(f0, t);
        o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + d);
        o.connect(into || env(v, a, d, t0));
        o.start(t);
        o.stop(t + d + 0.05);
        return o;
      },
      hiss = (kind, f0, f1, q, v, a, d, t0 = 0) => {
        const s = ac.createBufferSource(),
          f = ac.createBiquadFilter(),
          t = ac.currentTime + t0;
        s.buffer = nz;
        s.loop = true;
        f.type = kind;
        f.Q.value = q;
        f.frequency.setValueAtTime(f0, t);
        f.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + d);
        s.connect(f);
        f.connect(env(v, a, d, t0));
        s.start(t, Math.random());
        s.stop(t + d + 0.05);
      },
      // her throat: two rough tones a little apart, trembling, through a mouth that opens and closes
      throat = (f0, f1, f2, v, dur, trem) => {
        const t = ac.currentTime,
          g = env(v, 0.12, dur),
          f = ac.createBiquadFilter(),
          lfo = ac.createOscillator(),
          lg = ac.createGain(),
          tg = ac.createGain();
        f.type = 'bandpass';
        f.Q.value = 1.4;
        f.frequency.setValueAtTime(420, t);
        f.frequency.exponentialRampToValueAtTime(1150, t + dur * 0.3);
        f.frequency.exponentialRampToValueAtTime(380, t + dur);
        lfo.frequency.value = trem;
        lg.gain.value = 0.45;
        tg.gain.value = 0.75;
        lfo.connect(lg);
        lg.connect(tg.gain);
        f.connect(tg);
        tg.connect(g);
        for (const det of [1, 1.013, 0.502]) {
          const o = ac.createOscillator();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(f0 * det, t);
          o.frequency.exponentialRampToValueAtTime(f1 * det, t + dur * 0.3);
          o.frequency.exponentialRampToValueAtTime(f2 * det, t + dur);
          o.connect(f);
          o.start(t);
          o.stop(t + dur + 0.05);
        }
        lfo.start(t);
        lfo.stop(t + dur + 0.05);
      };
    addEventListener('pointerdown', wake);
    addEventListener('keydown', wake);
    const mk =
      (fn) =>
      (near = 1) => {
        if (ok()) fn(near);
      };
    return {
      kit: { ok, tone, hiss, throat },
      // a footfall: the ground, and then the bells at her ankle
      step: mk((n) => {
        tone('sine', 78, 30, 0.9 * n, 0.01, 0.34);
        hiss('lowpass', 420, 90, 0.7, 0.5 * n, 0.01, 0.3);
        for (let i = 0; i < 3; i++) for (const f of [2140, 3190, 4370]) tone('sine', f * (1 + (Math.random() - 0.5) * 0.02), f * 0.995, 0.028 * n, 0.004, 0.22, 0.06 + i * 0.07 + Math.random() * 0.02);
      }),
      roar: mk((n) => {
        throat(88, 132, 70, 0.75 * n, 2.3, 27);
        hiss('bandpass', 700, 1500, 0.8, 0.22 * n, 0.3, 2.2, 0.5);
      }),
      // the call to her pack: higher, drawn out, rising and falling
      howl: mk((n) => {
        throat(150, 330, 170, 0.6 * n, 2.4, 9);
      }),
      grunt: mk((n) => {
        throat(96, 120, 64, 0.4 * n, 0.7, 30);
      }),
      // the cry as she falls
      cry: mk((n) => {
        throat(190, 150, 52, 0.7 * n, 2.6, 13);
      }),
      // a boulder torn out of the earth
      tear: mk((n) => {
        hiss('lowpass', 140, 520, 0.9, 0.6 * n, 0.5, 1.1);
        tone('sine', 44, 60, 0.5 * n, 0.4, 1.0);
      }),
      // stone on stone, or on the ground
      impact: mk((n) => {
        tone('sine', 62, 24, 1.0 * n, 0.005, 0.7);
        hiss('lowpass', 1400, 120, 0.6, 0.9 * n, 0.005, 0.8);
        hiss('bandpass', 2600, 900, 2, 0.25 * n, 0.005, 0.25);
      }),
      whoosh: mk((n) => {
        hiss('bandpass', 300, 1100, 1.2, 0.4 * n, 0.12, 0.5);
      }),
      // a portal tearing open: a rising whine over a low hum
      portal: mk((n) => {
        tone('sawtooth', 70, 210, 0.22 * n, 0.3, 1.6);
        tone('sine', 300, 1200, 0.16 * n, 0.5, 1.4);
        hiss('bandpass', 500, 3200, 3, 0.3 * n, 0.4, 1.5);
      }),
      // one stepping out of it
      pop: mk((n) => {
        tone('sine', 520, 120, 0.3 * n, 0.01, 0.28);
        hiss('bandpass', 1800, 500, 1.5, 0.25 * n, 0.01, 0.25);
      }),
      // going under, and the earth moving over her as she travels
      rumble: mk((n) => {
        hiss('lowpass', 160, 90, 0.8, 0.55 * n, 0.4, 2.8);
        tone('sine', 40, 34, 0.4 * n, 0.5, 2.6);
      }),
    };
  })();

  // ---------- her fight ----------
  // She fights in rounds, and each round is a move declared and a chance to answer it. She sinks into her own dust and
  // goes under the earth to another side of the fort (the dust runs along the ground to where she will come up); she
  // rises, and declares one of three things, each plain to see and to hear; a few seconds later it lands.
  //   the boulder   she tears one from the earth and lifts it over her head; its shadow lies on the wall or the pair of
  //                 guardians it is for. Burn her while it is up (or hurt her enough) and she drops it on her own head.
  //   the pack      she howls at a gate, and a pack of rakshasas comes for it at a run.
  //   the charge    she drops low and paws the ground, a line of dust running out from her at whichever brother she has
  //                 chosen; then she comes down it. Walls in her way go down. A mace-bearer in her way stops her dead.
  // A move answered leaves her stunned, and while she is stunned everything hurts her double. Above three fifths of her
  // health she makes one move a round; below that, the pack and another together; below three tenths, all three, faster.
  // Between moves she stands in the open, and sweeps her branch at anyone who has come within its reach.
  FOES.tataka = { hp: 6500, dmg: [130, 160], speed: 1.7, reach: 7.5, swing: 2.5, radius: 1.5, mass: 60, aimY: 3.4, barY: 6.6, hitR: 1.4, hitH: 5.6 };
  const TKF = { lift: 4.0, breakAt: 550, stun: 4.2, pack: [5, 6, 7], runV: 13, rockHero: 90, sweepStone: 600 },
    rad = (a) => (a * Math.PI) / 180,
    P2 = (a, r) => [Math.sin(rad(a)) * r, Math.cos(rad(a)) * r],
    angOf = (x, z) => ((Math.atan2(x, z) * 180) / Math.PI + 360) % 360,
    angD = (a, b) => Math.abs(((a - b + 540) % 360) - 180),
    WORDS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'],
    // (a gate that lies between two of the eight is named by the quarter it is in: the Star's four are such)
    word = (a) => {
      const b = ((a % 360) + 360) % 360;
      return b % 45 > 1 && b % 45 < 44 ? ['south-east', 'north-east', 'north-west', 'south-west'][Math.floor(b / 90)] : WORDS[Math.round(b / 45) % 8];
    },
    said = {},
    say = (k, t, secs = 7) => {
      if (typeof bossSay !== 'function' || (said[k] = (said[k] || 0) + 1) > 2) return;
      bossSay(t, secs);
    },
    ROCK_G = (() => {
      const g0 = new THREE.DodecahedronGeometry(1.45, 1),
        p = g0.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          k0 = 0.8 + 0.4 * hash(Math.round(x * 9), Math.round(y * 9), Math.round(z * 9));
        p.setXYZ(i, x * k0 * 1.1, y * k0 * 0.85, z * k0);
      }
      g0.computeVertexNormals();
      return g0;
    })(),
    fV = V3(),
    fW = V3(),
    heroes = () => (typeof HEROES === 'undefined' ? [] : HEROES.filter((h) => (h.hp === undefined || h.hp > 0) && h.group.visible)),
    hurtHero = (h, n, fx, fz) => {
      if (h.hp !== undefined) h.hp = Math.max(0, h.hp - Math.round(n));
      if (typeof heroHit === 'function') heroHit(h, fx, fz);
      puff(fV.set(h.group.position.x, h.group.position.y + 1.2, h.group.position.z), 0xff6a50, 14, 3, 0.35, 2);
    },
    fort = () => (typeof FORT !== 'undefined' && FORT.plan >= 0 ? FORT : null),
    // how far out she stands: beyond the furthest wall
    standR = () => {
      const f = fort();
      let r = 16;
      if (f) for (const W of f.walls) r = Math.max(r, Math.hypot(W.seg[0], W.seg[1]), Math.hypot(W.seg[2], W.seg[3]));
      return Math.min(31, r + 3.5);
    },
    gatesOf = () => {
      const f = fort();
      return f && FORT_PLANS[f.plan].gates ? FORT_PLANS[f.plan].gates : [0, 90, 180, 270];
    };
  function boss(d, seed) {
    const tk = make(0, 0, 0, d.g);
    d.tk = tk;
    tk.d = d;
    d.br = true;
    d.boss = 'tataka';
    d.k = d.sz = 1;
    d.def = Object.assign({}, FOES.tataka);
    d.mats = tk.mats;
    d.mat = tk.skin;
    d.mat2 = tk.sk;
    d.base = tk.skin.color.clone();
    d.rig = tk.rig;
    d.seed = seed;
    d.hp0 = d.hp = Math.round(d.def.hp * (d.hpK || 1));
    d.dead = 0;
    d.pw = 0;
    tk.F = { st: 'enter', t: 0, q: [], taken: 0, round: 0, cyc: 0, side: angOf(d.g.position.x, d.g.position.z), R: 0, cd: 0, first: true, in: true };
    d.own = (dt) => {
      fight(tk, dt);
      if (ALL.includes(tk)) step(tk, dt);
    };
    tk.onHit = (t, kind, at) => {
      if (kind !== 'sweep' && kind !== 'slam') return;
      // (her branch: every brother before her and within its reach, and any guardian or wall it meets)
      const P = t.g.position,
        fx = Math.sin(t.g.rotation.y),
        fz = Math.cos(t.g.rotation.y),
        [lo, hi] = d.def.dmg;
      for (const h of heroes()) {
        const dx = h.group.position.x - P.x,
          dz = h.group.position.z - P.z,
          l = Math.hypot(dx, dz);
        if (l < d.def.reach + 0.8 && (dx * fx + dz * fz) / (l || 1) > 0.1) hurtHero(h, (lo + Math.random() * (hi - lo)) * (d.dmgK || 1), P.x, P.z);
      }
      if (typeof STATUES !== 'undefined') for (const S0 of STATUES) if (!S0.dead && !S0.hurt && Math.hypot(S0.x - at.x, S0.z - at.z) < 3.4) statueHurt(S0, TKF.sweepStone);
      if (typeof WALLS !== 'undefined') for (const W of WALLS) if (!W.dead && Math.hypot(W.x - at.x, W.z - at.z) < W.len / 2 + 2) wallHurt(W, 900, at.x, at.z);
    };
    grunts.push(d);
  }
  BOSS_MAKE.tataka = boss;
  const go = (tk, st) => {
      tk.F.st = st;
      tk.F.t = 0;
      tk.F.in = true;
    },
    next = (tk) => go(tk, tk.F.q.shift() || 'rest'),
    mark = (tk, on, x, z, r = 2.8) => {
      const F = tk.F;
      if (!F.disc) {
        F.disc = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x08060a, transparent: true, opacity: 0.42, depthWrite: false }));
        F.disc.rotation.x = -Math.PI / 2;
        F.disc.renderOrder = 3;
        scene.add(F.disc);
      }
      F.disc.visible = on;
      if (on) {
        F.disc.position.set(x, groundY(x, z) + 0.09, z);
        F.disc.scale.setScalar(r);
      }
    },
    streak = (tk, on, len0 = 0) => {
      const F = tk.F;
      if (!F.line) {
        F.line = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: 0xff7a3a, transparent: true, opacity: 0.26, depthWrite: false }));
        F.line.renderOrder = 3;
        scene.add(F.line);
      }
      F.line.visible = on;
      if (on) {
        const P = tk.g.position;
        F.line.position.set(P.x, P.y + 0.1, P.z);
        F.line.rotation.y = F.dir;
        F.line.scale.set(3.0, 1, len0);
      }
    },
    stun = (tk, n = TKF.stun) => {
      const F = tk.F;
      F.q.length = 0;
      tk.act = null;
      tk.mode = 'idle';
      tk.to = null;
      tk.run = 0;
      tk.speed = 1.7;
      tk.stride = 0;
      tk.wRate = 0;
      tk.foot = null;
      mark(tk, false);
      streak(tk, false);
      go(tk, 'stun');
      F.stunT = n;
      if (typeof ring === 'function') ring(fV.set(tk.g.position.x, tk.g.position.y + 0.1, tk.g.position.z), 4, 0xfff0c0, 0.7);
    },
    // which side she comes up on next: not the one she is on, and by choice the one with fewest guardians near it
    pickSide = (tk) => {
      const F = tk.F,
        c = [];
      for (let a = 0; a < 360; a += 45) {
        if (angD(a, F.side) < 60) continue;
        const [x, z] = P2(a, F.R - 6);
        let n = 0;
        if (typeof STATUES !== 'undefined') for (const S0 of STATUES) if (!S0.dead && !S0.hurt && Math.hypot(S0.x - x, S0.z - z) < 13) n++;
        c.push([a, 1 / (1 + n * n) + Math.random() * 0.25]);
      }
      c.sort((p, q) => q[1] - p[1]);
      return c[Math.random() < 0.7 ? 0 : 1][0];
    },
    // what the boulder is for, from where she stands
    pickMark = (tk) => {
      const P = tk.g.position,
        f = fort(),
        c = [];
      if (f) {
        for (const W of f.walls) if (!W.dead) c.push({ k: 'wall', W, x: W.x, z: W.z, r: Math.min(3.4, W.len / 2 + 0.6) });
        const pairs = {};
        for (const q of f.slots) if (q.S && !q.S.dead) (pairs[q.pair] = pairs[q.pair] || []).push(q);
        for (const p in pairs) {
          const a = pairs[p];
          c.push({ k: 'pair', a, x: a.reduce((s, q) => s + q.x, 0) / a.length, z: a.reduce((s, q) => s + q.z, 0) / a.length, r: a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].z - a[1].z) / 2 + 1.6 : 2 });
        }
      } else if (typeof STATUES !== 'undefined') for (const S0 of STATUES) if (!S0.dead && !S0.hurt) c.push({ k: 'pair', a: [{ S: S0 }], x: S0.x, z: S0.z, r: 2 });
      if (!c.length && typeof LAMPS !== 'undefined') for (const l of LAMPS) if (l.lit) c.push({ k: 'lamp', l, x: l.x, z: l.z, r: 2 });
      // (guardians before walls, a little; and the nearest of whichever. With nothing left standing on her side of the
      // fort, it is for the fire itself)
      for (const m of c) m.d = Math.hypot(m.x - P.x, m.z - P.z) * (m.k === 'pair' ? 0.8 : 1) * (0.85 + Math.random() * 0.3);
      c.sort((p, q) => p.d - q.d);
      if (!c.length || (fort() && c[0].d > 19)) return { k: 'fire', x: 0, z: 0, r: 2.4 };
      return c[0];
    },
    rockLands = (tk, R0) => {
      const m = R0.mk,
        at = R0.to,
        near = typeof tgt !== 'undefined' ? cl(1.25 - Math.hypot(at.x - tgt.x, at.z - tgt.z) / 48, 0.15, 1) : 1;
      puff(fV.set(at.x, at.y + 0.4, at.z), 0xcfc4a8, 90, 7, 1.0, 5, 1.2);
      puff(fV, 0x8f887a, 40, 9, 0.6, 12, 0.8);
      ring(fV.setY(at.y + 0.1), m.r + 1.5, 0xffd9a0, 0.7);
      if (typeof shake !== 'undefined') shake = Math.max(shake, 0.55 * near);
      SFX.impact(near);
      if (m.k === 'wall') wallHurt(m.W, 1e6, at.x, at.z);
      else if (m.k === 'pair') for (const q of m.a) if (q.S && !q.S.dead) statueHurt(q.S, 1e6);
      if (m.k === 'lamp' && typeof lampOut === 'function' && m.l.lit) lampOut(m.l);
      if (m.k === 'fire' && typeof fireHurt === 'function') fireHurt(12);
      for (const h of heroes()) if (Math.hypot(h.group.position.x - at.x, h.group.position.z - at.z) < m.r + 1) hurtHero(h, TKF.rockHero, at.x, at.z);
    },
    // The pack does not walk in from the trees: she opens a way for it. A portal stands up out of the ground just outside
    // the gate she has howled at, facing the fort: a tall oval ring of red fire about a dark mouth in which violet light
    // turns and turns, with a glow behind it that is seen from anywhere and sparks drawn into it from all round. A moment
    // after it is open the pack begins to step out of it, one after another, each arriving as every summoned demon does
    // (a burst, a ring on the ground, a flash); when the last is out, it closes.
    SWIRL = () =>
      SWIRL.t ||
      (SWIRL.t = canvasTex(256, (g, S0) => {
        g.translate(S0 / 2, S0 / 2);
        for (let arm = 0; arm < 5; arm++) {
          g.rotate((Math.PI * 2) / 5);
          for (let i = 0; i < 90; i++) {
            const t = i / 90,
              r = t * S0 * 0.48,
              a = t * 5.2;
            g.fillStyle = `rgba(255,255,255,${0.5 * (1 - t) + 0.08})`;
            g.beginPath();
            g.arc(Math.cos(a) * r, Math.sin(a) * r, 2 + 9 * (1 - t) * (1 - t) + 3 * t, 0, 6.3);
            g.fill();
          }
        }
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, S0 * 0.2);
        gr.addColorStop(0, 'rgba(255,255,255,1)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.fillRect(-S0 / 2, -S0 / 2, S0, S0);
      })),
    gateMark = (tk, a) => {
      const [x, z] = P2(a, 22.5),
        y = groundY(x, z),
        G = new THREE.Group(),
        O = new THREE.Group(),
        add0 = (geo, o) => {
          const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }, o)));
          O.add(m);
          return m;
        },
        hole = add0(new THREE.CircleGeometry(2.45, 48), { color: 0x0a0210, opacity: 0.88 }),
        sw1 = add0(new THREE.CircleGeometry(2.45, 48), { color: 0xb45cff, map: SWIRL(), blending: THREE.AdditiveBlending, opacity: 0.95 }),
        sw2 = add0(new THREE.CircleGeometry(2.1, 48), { color: 0xff4a6a, map: SWIRL(), blending: THREE.AdditiveBlending, opacity: 0.6 }),
        rim = add0(new THREE.TorusGeometry(2.55, 0.2, 12, 56), { color: 0xff5a2a, blending: THREE.AdditiveBlending, opacity: 0.95 }),
        rim2 = add0(new THREE.TorusGeometry(2.85, 0.07, 8, 56), { color: 0xffb060, blending: THREE.AdditiveBlending, opacity: 0.7 }),
        band = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.3, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3a20, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })),
        gl = glow(0xd040ff, 13),
        gl2 = glow(0xff4020, 7);
      sw1.position.z = 0.03;
      sw2.position.z = 0.06;
      // (an oval, taller than it is wide, its foot just clear of the ground; it faces the fire)
      O.scale.set(1, 1.3, 1);
      O.position.y = 3.6;
      band.position.y = 0.12;
      gl.position.y = gl2.position.y = 3.6;
      G.add(O, band, gl, gl2);
      G.position.set(x, y, z);
      G.rotation.y = Math.atan2(-x, -z);
      scene.add(G);
      if (tk.F.gateMark) scene.remove(tk.F.gateMark.G);
      tk.F.gateMark = { G, O, sw1, sw2, rim, rim2, hole, band, gl, gl2, t: 0, kids: [], left: 0, next: 0, k: 0, x, y, z };
      flash(fV.set(x, y + 3.6, z), 0xd040ff, 16);
      puff(fV, 0xd040ff, 50, 6, 0.8, 0, 1);
      if (typeof ring === 'function') ring(fV.set(x, y + 0.1, z), 4, 0xd040ff, 0.7);
      SFX.portal(1);
    },
    // (the pack: so many, to come out of the portal)
    pack = (tk, a, n) => {
      if (!tk.F.gateMark) gateMark(tk, a);
      tk.F.gateMark.left = n;
      tk.F.gateMark.next = 0.25;
    },
    // one of the pack steps out
    packOut = (tk, M) => {
      const jx = (Math.random() - 0.5) * 2.2,
        // (a little way before the portal's face, toward the fire)
        l = Math.hypot(M.x, M.z) || 1,
        px = M.x - (M.x / l) * 1.6 - (M.z / l) * jx,
        pz = M.z - (M.z / l) * 1.6 + (M.x / l) * jx;
      let k = null;
      if (typeof waveDemon === 'function' && typeof WAVE !== 'undefined') {
        const n0 = WAVE.live.length;
        waveDemon('grunt', Math.atan2(M.z, M.x));
        k = WAVE.live[n0];
      } else k = spawn(0, 'grunt', V3(px, 0, pz));
      if (!k) return;
      k.g.position.set(px, groundY(px, pz), pz);
      k.home.copy(k.g.position);
      k.g.rotation.y = Math.atan2(-px, -pz);
      // (they come at a run)
      k.def = Object.assign({}, k.def, { speed: k.def.speed * 1.4 });
      M.kids.push(k);
      // (arriving as the summoned do)
      fV.set(px, k.g.position.y + 1, pz);
      puff(fV, 0x9a5ad0, 30, 3, 0.7, -1);
      flash(fV, 0x9a5ad0, 14);
      ring(fV.setY(k.g.position.y + 0.06), 1.3, 0x9a5ad0, 0.6);
      SFX.pop(1);
    };
  function die(tk) {
    const F = tk.F,
      d = tk.d;
    stun(tk, 0);
    go(tk, 'dying');
    d.dead = 0.0001;
    d.hp = 0;
    if (F.rock) scene.remove(F.rock.m);
    F.rock = null;
    if (tk.rockM) tk.rockM.visible = false;
    SFX.cry(1);
  }
  function gone(tk) {
    const F = tk.F,
      d = tk.d;
    for (const o of [F.disc, F.line, tk.rockM, d.bar && d.bar.g]) if (o) scene.remove(o);
    if (F.gateMark) scene.remove(F.gateMark.G);
    remove(tk);
    if (grunts.includes(d)) grunts.splice(grunts.indexOf(d), 1);
    if (dummies.includes(d)) dummies.splice(dummies.indexOf(d), 1);
  }
  function fight(tk, dt) {
    const d = tk.d,
      F = tk.F,
      g = tk.g,
      P = g.position,
      B = tk.rig.bone,
      frac = d.hp / d.hp0,
      phase = frac > 0.6 ? 1 : frac > 0.3 ? 2 : 3,
      rate = phase === 3 ? 1.25 : 1,
      near = typeof tgt !== 'undefined' ? cl(1.25 - Math.hypot(P.x - tgt.x, P.z - tgt.z) / 48, 0.15, 1) : 1,
      enter = F.in;
    F.in = false;
    F.t += dt;
    if (!F.R) F.R = standR();
    // ----- what she takes: a blow, or the fire she is standing in. Stunned, double
    let got = 0,
      blow = false;
    if (d.wob > d.pw + 0.25) {
      got = d.dmg != null ? d.dmg : 50;
      d.dmg = null;
      blow = true;
    }
    d.pw = d.wob;
    d.rest = 0;
    d.vel.set(0, 0, 0);
    d.home.copy(P);
    const burning = !F.hid && typeof zones !== 'undefined' && zones.some((z) => Math.hypot(P.x - z.x, P.z - z.z) < z.r + 1.6);
    if (burning) got += 260 * dt;
    if (F.hid || F.st === 'dying' || F.st === 'sink' || F.st === 'rise') got = 0;
    if (got > 0) {
      const n = got * (F.st === 'stun' ? 2 : 1);
      d.hp -= n;
      F.taken += n;
      if (blow) tk.fw = Math.max(tk.fw || 0, 0.6);
    }
    d.hid = !!F.hid;
    // (where a shot at her is aimed: her chest, wherever that now is)
    d.def.aimY = Math.max(1.2, B.chest.getWorldPosition(fV).y - P.y);
    // ----- her health, over her head, once she has been hurt
    if (d.hp < d.hp0 && F.st !== 'dying' && !F.hid) {
      if (!d.bar) {
        const bg = new THREE.Sprite(HPBG),
          fg = new THREE.Sprite(HPFG),
          b2 = new THREE.Group();
        bg.scale.set(3.3, 0.24, 1);
        fg.center.set(0, 0.5);
        fg.renderOrder = 11;
        bg.renderOrder = 10;
        b2.add(bg, fg);
        scene.add(b2);
        d.bar = { g: b2, fg };
        F.barV = 1;
      }
      d.bar.g.visible = true;
      tk.headG.getWorldPosition(fV);
      d.bar.g.position.set(fV.x, fV.y + 1.5, fV.z);
      d.bar.fg.position.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(-1.6);
      F.barV += (Math.max(0, d.hp) / d.hp0 - F.barV) * Math.min(1, dt * 7);
      d.bar.fg.scale.set(3.2 * F.barV, 0.17, 1);
    } else if (d.bar) d.bar.g.visible = false;
    // (while she lives her brood keeps coming out of the trees, a few at a time and from any side: it is they who go
    // through whatever she has broken open)
    if (!F.manual && F.st !== 'enter' && F.st !== 'dying' && typeof waveDemon === 'function') {
      F.brood = (F.brood === undefined ? 6 : F.brood) - dt;
      if (F.brood <= 0) {
        F.brood = [11, 9, 7][phase - 1];
        const a = Math.random() * 6.283;
        for (let i = 0; i < 1 + phase; i++) waveDemon(i % 2 ? 'pish' : 'grunt', a);
      }
    }
    // (the portal a pack was called through: it opens, turns, lets them out one by one, and closes behind the last)
    if (F.gateMark) {
      const M = F.gateMark;
      M.t += dt;
      if (M.left > 0 && F.st !== 'dying' && (M.next -= dt) <= 0) {
        M.next = 0.42;
        M.left--;
        packOut(tk, M);
        if (!M.left) M.shut = M.t + 0.9;
      }
      const closing = (M.shut && M.t > M.shut) || M.t > 14 || F.st === 'dying';
      M.k = cl(M.k + (closing ? -dt * 2.2 : dt * 2.4));
      const e = M.k * M.k * (3 - 2 * M.k),
        beat = 0.5 + 0.5 * Math.sin(M.t * 8);
      M.O.scale.set(e * (1 + 0.03 * beat), 1.3 * e * (1 + 0.03 * beat), 1);
      M.sw1.rotation.z -= dt * 2.6;
      M.sw2.rotation.z += dt * 4.1;
      M.rim.material.opacity = 0.7 + 0.25 * beat;
      M.rim2.rotation.z += dt * 0.8;
      M.band.material.opacity = e * (0.35 + 0.35 * beat);
      M.band.scale.setScalar(0.4 + 0.6 * e);
      M.gl.material.opacity = e * (0.55 + 0.2 * beat);
      M.gl2.material.opacity = e * 0.5;
      // (sparks, drawn in toward its middle)
      if (e > 0.5 && Math.random() < dt * 40) {
        const a0 = Math.random() * 6.283,
          r0 = 2.6 + Math.random() * 1.6,
          rx = Math.cos(M.G.rotation.y),
          rz = -Math.sin(M.G.rotation.y);
        puff(fV.set(M.x + rx * Math.cos(a0) * r0, M.y + 3.6 + Math.sin(a0) * r0 * 1.3, M.z + rz * Math.cos(a0) * r0), Math.random() < 0.5 ? 0xd060ff : 0xff6a30, 1, 0.3, 0.5, 0, 0.1);
      }
      if (closing && M.k <= 0) {
        puff(fV.set(M.x, M.y + 3.6, M.z), 0xd040ff, 30, 5, 0.6, 0, 0.5);
        scene.remove(M.G);
        F.gateMark = null;
      }
    }
    // ----- a boulder in the air
    if (F.rock) {
      const R0 = F.rock;
      R0.t += dt / R0.T;
      const u = Math.min(1, R0.t);
      R0.m.position.lerpVectors(R0.from, R0.to, u);
      R0.m.position.y += R0.h * 4 * u * (1 - u);
      R0.m.rotation.x += dt * 2.2;
      R0.m.rotation.z += dt * 1.3;
      if (u >= 1) {
        scene.remove(R0.m);
        F.rock = null;
        mark(tk, false);
        if (R0.self) {
          // (on her own head)
          puff(R0.to, 0xcfc4a8, 80, 8, 0.9, 8, 1);
          puff(R0.to, 0x77726c, 40, 10, 0.5, 14, 0.6);
          if (typeof shake !== 'undefined') shake = Math.max(shake, 0.5 * near);
          SFX.impact(near);
          d.hp -= 350;
          tk.fw = 1;
        } else rockLands(tk, R0);
      }
    }
    if (d.hp <= 0 && F.st !== 'dying') return die(tk);
    const face = (x, z, r0) => {
      const want = Math.atan2(x - P.x, z - P.z);
      g.rotation.y += cl(Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)), -dt * r0, dt * r0);
    };
    switch (F.st) {
      case 'enter': {
        // she walks in out of the trees to where she will stand, and makes herself known
        if (enter) {
          tk.mode = 'walk';
          tk.to = { x: 0, z: 0 };
        }
        if (F.manual || Math.hypot(P.x, P.z) <= F.R + 0.5) {
          tk.mode = 'idle';
          tk.to = null;
          F.side = angOf(P.x, P.z);
          if (!F.manual) {
            say('come', 'Tataka has come. The ground shakes under her.', 6);
            F.q = ['roar'];
          }
          go(tk, 'rest');
          F.restT = 0.6;
        }
        break;
      }
      case 'roar': {
        if (enter) {
          tk.howl = false;
          act(tk, 'roar');
        } else if (!tk.act) {
          F.restT = 1.6;
          go(tk, 'rest');
        }
        break;
      }
      case 'rest': {
        // in the open between moves: she turns to whoever is nearest, and sweeps at him if he is within her reach
        if (enter && F.restT === undefined) F.restT = 2.8 / rate;
        let best = null,
          bd = 1e9;
        for (const h of heroes()) {
          const l = Math.hypot(h.group.position.x - P.x, h.group.position.z - P.z);
          if (l < bd) {
            bd = l;
            best = h;
          }
        }
        if (!tk.act && !(F.manual && tk.mode === 'walk')) {
          if (best && bd < 22) face(best.group.position.x, best.group.position.z, 1.2);
          else face(0, 0, 1.0);
        }
        F.cd -= dt;
        if (best && bd < d.def.reach && !tk.act && F.cd <= 0) {
          act(tk, Math.random() < 0.65 ? 'sweep' : 'slam', rate);
          F.cd = 3.2;
        }
        if (F.t >= F.restT && !tk.act) {
          F.restT = undefined;
          if (F.q.length) next(tk);
          else if (!F.manual) {
            // the next round
            F.round++;
            const main = ['boulder', 'pack', 'charge'],
              two = ['boulder', 'charge'],
              q = F.first ? [] : ['sink', 'under', 'rise'];
            F.first = false;
            if (phase === 1) q.push(main[F.cyc++ % 3]);
            else if (phase === 2) q.push('pack', two[F.cyc++ % 2]);
            else q.push('pack', 'boulder', 'charge');
            F.q = q;
            next(tk);
          }
        }
        break;
      }
      case 'sink': {
        if (enter) {
          SFX.rumble(near);
          F.next = pickSide(tk);
        }
        tk.dis = ss(0.1, 1.0, F.t);
        for (let i = 0; i < 4; i++) puff(fV.set(P.x + (Math.random() - 0.5) * 4, P.y + Math.random() * 4.5 * (1 - tk.dis * 0.6), P.z + (Math.random() - 0.5) * 4), 0xcbb48a, 3, 1.6, 1.1, -0.6, 0.6);
        if (F.t >= 1.05) {
          F.hid = true;
          F.from = F.side;
          next(tk);
        }
        break;
      }
      case 'under': {
        // unseen, she goes round under the earth; over her the ground breaks and smokes, and that is seen
        const T0 = 2.3 / rate,
          u = Math.min(1, F.t / T0),
          da = ((F.next - F.from + 540) % 360) - 180,
          a = F.from + da * (u * u * (3 - 2 * u)),
          [x, z] = P2(a, F.R);
        for (let i = 0; i < 3; i++) puff(fV.set(x + (Math.random() - 0.5) * 2.4, groundY(x, z) + 0.2, z + (Math.random() - 0.5) * 2.4), i ? 0xcbb48a : 0x8f7a5a, 4, 2.2, 1.0, 1.5, 0.5);
        if (Math.random() < dt * 5) ring(fV.set(x, groundY(x, z) + 0.08, z), 1.8, 0xd9c49a, 0.5);
        if (typeof shake !== 'undefined') shake = Math.max(shake, 0.05 * near);
        if (u >= 1) {
          P.set(x, groundY(x, z), z);
          g.rotation.y = Math.atan2(-x, -z);
          F.side = (F.next + 360) % 360;
          tk.hair.live = false;
          next(tk);
        }
        break;
      }
      case 'rise': {
        if (enter) {
          F.hid = false;
          SFX.impact(near);
          puff(fV.set(P.x, P.y + 1, P.z), 0xcbb48a, 110, 8, 1.3, 2, 2);
          ring(fV.setY(P.y + 0.1), 5, 0xd9c49a, 0.8);
          if (typeof shake !== 'undefined') shake = Math.max(shake, 0.35 * near);
        }
        tk.dis = 1 - ss(0, 0.9, F.t);
        if (F.t >= 0.95) {
          tk.dis = 0;
          next(tk);
        }
        break;
      }
      case 'boulder': {
        if (enter) {
          F.mk = pickMark(tk);
          F.taken = 0;
          F.thrown = false;
          tk.act = null;
          act(tk, 'boulder', rate);
          tk.turnInAct = false;
          mark(tk, true, F.mk.x, F.mk.z, F.mk.r);
          say('rock', 'Tataka lifts a boulder: see where its shadow lies. Burn her before she throws it.', 7);
          if (!tk.rockM) {
            tk.rockM = new THREE.Mesh(ROCK_G, toon(0x77726c, { rim: 0.3 }));
            tk.rockM.castShadow = true;
            scene.add(tk.rockM);
          }
          F.tore = false;
        }
        const u = tk.act && tk.act.k === 'boulder' ? tk.act.u : 1;
        if (u < 0.5) face(F.mk.x, F.mk.z, 1.4);
        if (!F.tore && u > 0.15) {
          F.tore = true;
          SFX.tear(near);
          fV.set(P.x + Math.sin(g.rotation.y) * 3, P.y + 0.3, P.z + Math.cos(g.rotation.y) * 3);
          puff(fV, 0x8f7a5a, 60, 5, 0.9, 6, 1);
        }
        if (!F.thrown) {
          // the boulder: out of the ground before her, then between her hands and a little beyond them
          const M = tk.rockM,
            k0 = ss(0.15, 0.3, u);
          B.handL.getWorldPosition(fV);
          B.handR.getWorldPosition(fW);
          fV.add(fW).multiplyScalar(0.5);
          B.foreL.getWorldPosition(fW);
          fW.add(B.foreR.getWorldPosition(vA)).multiplyScalar(0.5);
          fW.subVectors(fV, fW).normalize();
          fV.addScaledVector(fW, 1.5 * k0);
          M.visible = u > 0.15;
          M.position.copy(fV);
          M.scale.setScalar(0.25 + 0.75 * k0);
          M.rotation.set(tk.t * 0.2, 0.6, 0.3);
          if (Math.random() < dt * 18 && u < 0.8) puff(fV, 0x8f7a5a, 2, 1.2, 0.6, 8, 1);
          if (Math.random() < dt * 1.7) ring(fW.set(F.mk.x, groundY(F.mk.x, F.mk.z) + 0.1, F.mk.z), F.mk.r, 0xff5a30, 0.55);
          // answered: fire under her, or hurt enough, while it is up
          if (u > 0.16 && u < 0.84 && (burning || F.taken >= TKF.breakAt)) {
            F.thrown = true;
            M.visible = false;
            const m = new THREE.Mesh(ROCK_G, M.material);
            m.position.copy(M.position);
            scene.add(m);
            tk.headG.getWorldPosition(fW);
            F.rock = { m, from: M.position.clone(), to: fW.clone(), t: 0, T: 0.3, h: 0, self: true };
            say('rockdone', 'She has dropped it on her own head. Strike now: stunned, she is hurt double.', 6);
            stun(tk);
            break;
          }
          if (u >= 0.86) {
            F.thrown = true;
            M.visible = false;
            const m = new THREE.Mesh(ROCK_G, M.material);
            m.castShadow = true;
            m.position.copy(M.position);
            scene.add(m);
            F.rock = { m, from: M.position.clone(), to: V3(F.mk.x, groundY(F.mk.x, F.mk.z) + 0.6, F.mk.z), t: 0, T: 0.95, h: 3.5, mk: F.mk };
            SFX.whoosh(near);
          }
        }
        if (!tk.act && F.st === 'boulder') {
          F.restT = 1.4 / rate;
          go(tk, 'rest');
        }
        break;
      }
      case 'pack': {
        if (enter) {
          // (alone, at the gate nearest her; with another move in the same round, at the one furthest from her)
          const gs = gatesOf().slice().sort((p, q) => angD(p, F.side) - angD(q, F.side));
          F.gate = phase === 1 ? gs[0] : gs[gs.length - 1];
          F.called = false;
          tk.howl = true;
          tk.act = null;
          act(tk, 'roar', phase === 1 ? 1 : 1.5);
          gateMark(tk, F.gate);
          // (which gate is said every time, not only the first)
          if (typeof bossSay === 'function') bossSay('Tataka calls her pack to the ' + word(F.gate) + ' gate: a portal is opening there. Hold that gate.', 6);
        }
        if (!tk.act || tk.act.u < 0.3) {
          const [x, z] = P2(F.gate, 19);
          face(x, z, 1.5);
        }
        if (!F.called && tk.act && tk.act.u >= 0.36) {
          F.called = true;
          pack(tk, F.gate, TKF.pack[phase - 1]);
        }
        if (!tk.act) {
          F.restT = 0.8 / rate;
          go(tk, 'rest');
        }
        break;
      }
      case 'charge': {
        // she paws the ground, and the line of her charge lies on it; for most of that she is still choosing it
        const T0 = 2.3 / rate;
        if (enter) {
          const hs = heroes();
          F.foe = hs.find((h) => typeof RAMA !== 'undefined' && h === RAMA) || hs[0] || null;
          tk.over = PAW;
          tk.overOn = true;
          tk.overRate = 4;
          F.hitH = new Set();
          SFX.grunt(near);
          say('charge', 'Tataka is going to charge. Step out of her line, or stand where she must run onto your mace-bearers.', 8);
        }
        const fx = F.foe ? F.foe.group.position.x : 0,
          fz = F.foe ? F.foe.group.position.z : 0;
        if (F.t < T0 * 0.7) face(fx, fz, 2.2);
        F.dir = g.rotation.y;
        F.len = cl(Math.hypot(fx - P.x, fz - P.z) + 7, 14, 46);
        streak(tk, true, F.len * ss(0, T0 * 0.5, F.t));
        // (her right foot rakes the ground back)
        const s = Math.sin(F.t * 7);
        tk.foot = { R: [0, Math.max(0, s) * 0.07, -0.16 * Math.cos(F.t * 7)], L: [0, 0, 0] };
        if (s > 0.9 && Math.random() < dt * 30) puff(B.footR.getWorldPosition(fV), 0xcbb48a, 10, 3, 0.7, 3, 0.4);
        for (let i = 0; i < 2; i++) {
          const q = Math.random() * F.len * ss(0, T0 * 0.5, F.t);
          puff(fV.set(P.x + Math.sin(F.dir) * q, P.y + 0.15, P.z + Math.cos(F.dir) * q), 0xff9a5a, 1, 0.5, 0.5, -1, 1.2);
        }
        if (F.t >= T0) {
          tk.overOn = false;
          tk.foot = null;
          streak(tk, false);
          tk.mode = 'walk';
          tk.to = null;
          tk.speed = TKF.runV * rate;
          tk.stride = 0.9;
          tk.wRate = 14;
          tk.run = 1;
          F.left = F.len;
          SFX.roar(near);
          go(tk, 'run');
        }
        break;
      }
      case 'run': {
        g.rotation.y = F.dir;
        F.left -= tk.wW * tk.speed * dt;
        let stop = F.left <= 0;
        // (she does not run into the fire itself)
        if (Math.hypot(P.x + Math.sin(F.dir) * 3.5, P.z + Math.cos(F.dir) * 3.5) < 3.2) stop = true;
        if (Math.random() < dt * 40) puff(fV.set(P.x, P.y + 0.3, P.z), 0xcbb48a, 6, 3, 0.8, 2, 1.2);
        for (const h of heroes())
          if (!F.hitH.has(h) && Math.hypot(h.group.position.x - P.x, h.group.position.z - P.z) < 2.4) {
            F.hitH.add(h);
            hurtHero(h, (140 + Math.random() * 40) * (d.dmgK || 1), P.x, P.z);
          }
        if (typeof WALLS !== 'undefined')
          for (const W of WALLS) {
            if (W.dead) continue;
            const t0 = cl((P.x - W.x) * W.ux + (P.z - W.z) * W.uz, -W.len / 2, W.len / 2);
            if (Math.hypot(P.x - W.x - W.ux * t0, P.z - W.z - W.uz * t0) < 2.1) {
              wallHurt(W, 1e6, P.x, P.z);
              SFX.impact(near);
              if (typeof shake !== 'undefined') shake = Math.max(shake, 0.4 * near);
            }
          }
        if (typeof STATUES !== 'undefined')
          for (const S0 of STATUES) {
            if (S0.dead || S0.hurt || Math.hypot(S0.x - P.x, S0.z - P.z) > (S0.r || 0.8) + 2.2) continue;
            if (S0.kind === 'tower') statueHurt(S0, 1e6);
            else {
              // a mace-bearer: she has run onto him, and he does not give
              puff(fV.set(S0.x, S0.y + 2, S0.z), 0xfff0c8, 60, 7, 0.6, 4, 0.8);
              SFX.impact(near);
              if (typeof shake !== 'undefined') shake = Math.max(shake, 0.5 * near);
              d.hp -= 450;
              tk.fw = 1;
              say('maced', 'She has run onto your mace-bearer. Strike now: stunned, she is hurt double.', 6);
              stun(tk);
              return;
            }
          }
        if (stop) {
          tk.mode = 'idle';
          tk.speed = 1.7;
          tk.stride = 0;
          tk.wRate = 0;
          tk.run = 0;
          F.restT = 1.8 / rate;
          go(tk, 'rest');
        }
        break;
      }
      case 'stun': {
        if (enter) {
          tk.over = STUN;
          tk.overOn = true;
          tk.overRate = 7;
          tk.shut = true;
        }
        if (Math.random() < dt * 6) puff(tk.headG.getWorldPosition(fV).setY(fV.y + 1), 0xfff0a0, 1, 1.2, 0.6, -1, 0.8);
        if (F.t >= F.stunT) {
          tk.overOn = false;
          tk.shut = false;
          F.restT = 1.0;
          go(tk, 'rest');
        }
        break;
      }
      case 'dying': {
        // her knees go; she sways; she comes down on her face, and the ground jumps. She lies. Flowers fall on the
        // place from the sky; and she wastes away
        if (enter) {
          tk.over = DEAD;
          tk.overOn = true;
          tk.overRate = 3;
          tk.shut = true;
          F.fell = false;
        }
        const k0 = ss(1.1, 1.9, F.t);
        tk.fall = k0 * k0;
        tk.foot = { L: [0, -0.4 * tk.fall, -0.1 * tk.fall], R: [0, -0.4 * tk.fall, -0.1 * tk.fall] };
        if (!F.fell && F.t >= 1.9) {
          F.fell = true;
          const fx = P.x + Math.sin(g.rotation.y) * 3,
            fz = P.z + Math.cos(g.rotation.y) * 3;
          puff(fV.set(fx, P.y + 0.4, fz), 0xcbb48a, 140, 9, 1.4, 3, 2.5);
          ring(fV.setY(P.y + 0.1), 7, 0xd9c49a, 0.9);
          if (typeof shake !== 'undefined') shake = Math.max(shake, 0.8 * near);
          SFX.impact(near);
          say('dead', 'Tataka is fallen.', 6);
        }
        if (F.t > 2.4 && F.t < 6)
          for (let i = 0; i < 2; i++) puff(fV.set(P.x + (Math.random() - 0.5) * 9, P.y + 8 + Math.random() * 3, P.z + (Math.random() - 0.5) * 9), [0xffd24a, 0xff8ab0, 0xfff2c0, 0xffa040][(Math.random() * 4) | 0], 1, 0.4, 2.6, 2.4, 0.3);
        tk.dis = ss(4.4, 6.0, F.t);
        if (F.t >= 6.1) gone(tk);
        break;
      }
    }
  }
  // (a move called for by hand, in the workshop)
  const order = (tk, k) => {
    if (!tk.F || tk.F.st === 'dying' || tk.F.st === 'stun') return;
    if (k === 'fight') {
      tk.F.manual = !tk.F.manual;
      tk.F.first = true;
      return;
    }
    if (k === 'kill') return void (tk.d.hp = 0);
    if (k === 'stun') return stun(tk);
    if (tk.F.st !== 'rest' || tk.act) return;
    tk.F.q = k === 'move' ? ['sink', 'under', 'rise'] : [k];
    tk.F.restT = 0;
  };
  // (her body is sculpted a few seconds after the page has loaded, while nothing else is happening, so that the night she
  // comes does not stop for it)
  setTimeout(build, 4000);
  // (kit: the tools she is made with, for her sons, who are made the same way: see brothers.js)
  return { make, remove, gone, update, act, order, build, ALL, S, SFX, kit: { fieldH, smax, tube, merge, ss, cl, hash, ell, skull } };
})();
