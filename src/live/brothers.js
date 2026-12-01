'use strict';
// Subahu and Maricha, the sons of Tataka. They come together and they are a pair in everything: made the same way as
// their mother (each his own skeleton and his own sculpted body, feet planted where they fall), and as unlike each
// other as two brothers can be.
//   Subahu    the elder and the heavier: four and a half metres of him, blood-red, a great drum of a belly, a bull's
//             neck, a round head with a low gold crown, a black moustache curled up at the ends and a ruff of red
//             beard. He stamps when he dances, and beats time on his own belly.
//   Maricha   lean and long in the limb, the gold-brown of a deer's flank, a fawn's dappled hide over one shoulder,
//             long ears, a narrow sly face with a tuft of beard, and on his head a stag's antlers. He leaps when he
//             dances, and spins.
// They have two tempers. Jolly, they sing and dance round each other to a drum that is nowhere, tossing a boulder
// from one to the other and on at whatever takes their fancy. Angry, their faces darken, their brows come down, and
// they have no thought but to run at someone. And when they have the leisure they foul the fire: Subahu makes water
// on it, and Maricha flings bones and blood. When one of them is gone the other cries out over him, and is angry ever after.
// (This file has the two of them, their motions and their song. Their fight is another matter.)
const BROS = (() => {
  const { fieldH, smax, tube, merge, ss, cl, hash, ell, skull } = TATAKA.kit,
    AU = TATAKA.SFX.kit,
    Q = () => new THREE.Quaternion(),
    D7 = 0.7071,
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    addv = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    len = (a) => Math.hypot(a[0], a[1], a[2]),
    bell = (x, w) => {
      const t = cl(1 - Math.abs(x) / w);
      return t * t * (3 - 2 * t);
    };

  // ---------- a skeleton from its measures ----------
  // m: heights of hips, spine, chest, neck and head; the shoulder's height and half-width; the lengths of upper arm
  // and forearm; the hip's half-width, the knee's height, the ankle's; and how far forward the belly's bone sits
  function frame(m) {
    const REST = {
      hips: [null, 0, m.hip, 0],
      spine: ['hips', 0, m.spine, 0.01],
      belly: ['spine', 0, m.spine, m.bz],
      chest: ['spine', 0, m.chest, 0],
      neck: ['chest', 0, m.neck, 0.01],
      head: ['neck', 0, m.head, 0.03],
    };
    for (const [c, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      REST['clav' + c] = ['chest', s * 0.08, m.shY + 0.01, 0];
      REST['arm' + c] = ['clav' + c, s * m.shW, m.shY, 0];
      REST['fore' + c] = ['arm' + c, s * (m.shW + m.up * D7), m.shY - m.up * D7, 0];
      REST['hand' + c] = ['fore' + c, s * (m.shW + (m.up + m.fo) * D7), m.shY - (m.up + m.fo) * D7, 0];
      REST['leg' + c] = ['hips', s * m.hipW, m.hip - 0.03, 0];
      REST['shin' + c] = ['leg' + c, s * (m.hipW + 0.02), m.knee, 0];
      REST['foot' + c] = ['shin' + c, s * (m.hipW + 0.03), m.ankle, 0];
    }
    const BN = Object.keys(REST),
      BI = {};
    BN.forEach((n, i) => (BI[n] = i));
    const R3 = (n) => REST[n].slice(1),
      j = (n) => (s) => R3(n + (s > 0 ? 'L' : 'R')),
      K = { m, REST, BN, BI, R3, sh: j('arm'), el: j('fore'), wr: j('hand'), hp: j('leg'), kn: j('shin'), an: j('foot'), adir: (s) => [s * D7, -D7, 0] };
    K.SEG = [
      ['hips', [0, m.hip - 0.08, 0], [0, m.hip + 0.05, 0], 0],
      ['hips', [-m.hipW, m.hip - 0.02, -0.04], [m.hipW, m.hip - 0.02, -0.04], 0],
      ['spine', [0, m.spine - 0.04, 0], [0, m.spine + 0.13, 0], 0],
      ['belly', [0, m.spine - 0.08, m.bz + 0.05], [0, m.spine + 0.07, m.bz + 0.07], 0],
      ['chest', [0, m.chest - 0.03, 0], [0, m.chest + 0.16, 0], 0],
      ['chest', [-m.shW * 0.66, m.shY - 0.07, 0], [m.shW * 0.66, m.shY - 0.07, 0], 0],
      ['neck', [0, m.neck - 0.01, 0], [0, m.neck + 0.09, 0.03], 0],
      ['head', [0, m.head + 0.02, 0.04], [0, m.head + 0.2, 0.05], 0],
    ];
    for (const s of [1, -1]) {
      const c = s > 0 ? 'L' : 'R',
        w = K.wr(s),
        a = K.an(s);
      K.SEG.push(
        ['arm' + c, K.sh(s), K.el(s), s],
        ['fore' + c, K.el(s), w, s],
        ['hand' + c, w, addv(w, K.adir(s), 0.26), s],
        ['leg' + c, K.hp(s), K.kn(s), s],
        ['shin' + c, K.kn(s), a, s],
        ['foot' + c, a, [a[0], 0.03, 0.28], s],
      );
    }
    K.L1 = len(sub(K.kn(1), K.hp(1)));
    K.L2 = len(sub(K.an(1), K.kn(1)));
    K.restA = { L: V3(...K.adir(1)), R: V3(...K.adir(-1)) };
    K.restLeg = { L: V3(...sub(K.kn(1), K.hp(1))).normalize(), R: V3(...sub(K.kn(-1), K.hp(-1))).normalize() };
    K.restShin = { L: V3(...sub(K.an(1), K.kn(1))).normalize(), R: V3(...sub(K.an(-1), K.kn(-1))).normalize() };
    return K;
  }
  function makeRig(K) {
    const group = new THREE.Group(),
      bone = {},
      bones = [];
    for (const n of K.BN) {
      const [par, x, y, z] = K.REST[n],
        b = new THREE.Bone(),
        p = par ? K.REST[par] : [0, 0, 0, 0];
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
        const mesh = new THREE.SkinnedMesh(geo, mat);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        group.add(mesh);
        mesh.bind(skeleton, new THREE.Matrix4());
        return mesh;
      },
      on: (name, obj, world) => {
        const r = K.R3(name);
        obj.position.set(world[0] - r[0], world[1] - r[1], world[2] - r[2]);
        bone[name].add(obj);
        return obj;
      },
    };
  }
  // every point of a skin follows the bones it lies nearest
  function weigh(K, geo, fix) {
    const p = geo.attributes.position,
      n = p.count,
      si = new Uint16Array(n * 4),
      sw = new Float32Array(n * 4),
      w = new Float32Array(K.BN.length),
      m = K.m;
    for (let i = 0; i < n; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      w.fill(0);
      for (const [name, a, b, side] of K.SEG) {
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
        if (name.startsWith('arm')) {
          v *= ss(m.shW - 0.12, m.shW - 0.01, Math.abs(x));
          // (nor on his side below the armpit: his flank and the edge of his belly lie as near the upper arm as they do his
          // spine, and went out with it when it was raised)
          if (Math.abs(x) < m.shW + 0.07) v *= ss(m.shY - 0.3, m.shY - 0.14, y);
        }
        // (a forearm or a hand has no hold on anything nearer his middle than the shoulder is: without this a wide
        // belly, lying as near the forearm as the spine, went out sideways whenever an arm was raised)
        if (name.startsWith('fore')) v *= ss(m.shW + 0.02, m.shW + 0.16, Math.abs(x));
        if (name.startsWith('hand')) v *= ss(m.shW + 0.2, m.shW + 0.34, Math.abs(x));
        if (name.startsWith('leg')) v *= 1 - ss(m.hip - 0.03, m.hip + 0.09, y);
        if (name === 'belly') v *= ss(0.02, 0.14, z) * 0.8;
        if (v > w[K.BI[name]]) w[K.BI[name]] = v;
      }
      if (fix) fix(w, x, y, z);
      let tot = 0;
      for (let k = 0; k < 4; k++) {
        let best = 0;
        for (let q = 1; q < w.length; q++) if (w[q] > w[best]) best = q;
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
  const noArms = (K) => (w) => {
      for (const n of ['armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'clavL', 'clavR']) w[K.BI[n]] = 0;
    },
    clothW = (K) => (w, x, y) => {
      const t = ss(-K.m.hipW * 0.9, K.m.hipW * 0.9, x),
        up = ss(K.m.hip - 0.2, K.m.hip + 0.02, y);
      w.fill(0);
      w[K.BI.hips] = up + 0.12;
      w[K.BI.legL] = (1 - up) * t;
      w[K.BI.legR] = (1 - up) * (1 - t);
    };

  // ---------- flesh on it ----------
  // f: how thick each part is. Arms, legs, hands and feet are made the same way for both; the trunk is given outright
  function flesh(K, f) {
    const P = [],
      k0 = 0.045,
      m = K.m;
    for (const s of [1, -1]) {
      const S0 = K.sh(s),
        E = K.el(s),
        W = K.wr(s),
        D = K.adir(s),
        H = K.hp(s),
        Kn = K.kn(s),
        A = K.an(s),
        N = [-s * D7, -D7, 0],
        fm = L3(E, W, 0.35),
        bi = L3(S0, E, 0.45),
        cf = L3(Kn, A, 0.32),
        th = L3(H, Kn, 0.35),
        fs = f.fs;
      bi[2] += 0.02;
      cf[2] -= 0.03 * f.calf[1] * 9;
      th[2] += 0.03;
      P.push(
        ['e', S0, [f.delt, f.delt * 0.93, f.delt * 0.93], k0],
        ['c', S0, E, f.arm[0], f.arm[1], k0],
        ['e', bi, [f.arm[0] * 1.03, f.arm[0] * 1.05, f.arm[0] * 0.95], 0.03],
        ['e', [E[0], E[1], -0.03], [f.arm[1] * 0.8, f.arm[1] * 0.8, f.arm[1] * 0.8], 0.03],
        ['c', E, fm, f.fore[0], f.fore[1], k0],
        ['c', fm, W, f.fore[1], f.fore[2], k0],
        ['c', [0, m.neck + 0.01, -0.03], [s * (m.shW - 0.03), m.shY + 0.03, -0.01], f.trap, f.trap * 1.15, 0.06],
        ['c', addv(W, D, 0.04 * fs), addv(W, D, 0.13 * fs), 0.076 * fs, 0.07 * fs, 0.03],
        ['c', H, Kn, f.thigh[0], f.thigh[1], k0],
        ['e', th, [f.thigh[0] * 0.97, f.thigh[0] * 1.1, f.thigh[0] * 0.97], 0.04],
        ['e', [Kn[0], Kn[1], 0.03], [f.thigh[1] * 0.86, f.thigh[1] * 0.82, f.thigh[1] * 0.86], 0.03],
        ['c', Kn, cf, f.calf[0], f.calf[1], k0],
        ['c', cf, A, f.calf[1], f.calf[2], k0],
        ['c', [A[0], 0.062, -0.045], [A[0] + s * 0.02, 0.052, 0.2 * f.foot], 0.07 * f.foot, 0.075 * f.foot, 0.03],
        ['e', [A[0] + s * 0.025, 0.045, 0.22 * f.foot], [0.105 * f.foot, 0.045, 0.075 * f.foot], 0.02],
        ['e', [s * m.hipW * 0.9, m.hip - 0.05, -0.1 * f.seat], [0.17 * f.seat, 0.16 * f.seat, 0.14 * f.seat], k0],
      );
      for (let i = 0; i < 4; i++) {
        const o = i - 1.5,
          big = s * o < -1;
        P.push(['e', [A[0] + s * 0.025 + o * 0.047 * f.foot, 0.036, (0.3 - Math.abs(o) * 0.014) * f.foot], [(big ? 0.032 : 0.026) * f.foot, big ? 0.032 : 0.027, (big ? 0.05 : 0.04) * f.foot], 0.012]);
        // a hand: four fingers hooked a little toward the palm
        const base = addv(addv(W, D, 0.15 * fs), [0, 0, 1], o * 0.04 * fs),
          mid = addv(addv(base, D, (0.09 - Math.abs(o) * 0.008) * fs * (f.fl || 1)), N, 0.02 * fs),
          tip = addv(addv(mid, D, 0.055 * fs * (f.fl || 1)), N, 0.05 * fs);
        P.push(['c', base, mid, 0.026 * fs, 0.021 * fs, 0.014], ['c', mid, tip, 0.021 * fs, 0.013 * fs, 0.01]);
      }
      // (and a thumb)
      const tb = addv(addv(W, D, 0.07 * fs), [0, 0, 1], 0.07 * fs),
        tm = addv(addv(tb, D, 0.05 * fs), [0, 0, 1], 0.055 * fs);
      P.push(['c', tb, tm, 0.03 * fs, 0.024 * fs, 0.016], ['c', tm, addv(addv(tm, D, 0.05 * fs), N, 0.03 * fs), 0.024 * fs, 0.014 * fs, 0.01]);
    }
    P.push(...f.torso);
    return P;
  }
  const front = (F) => {
      const z0 = (x, y) => {
          if (F(x, y, 0) > 0) return 0;
          let a = 0,
            b = 0.7;
          for (let i = 0; i < 20; i++) {
            const md = (a + b) / 2;
            if (F(x, y, md) < 0) a = md;
            else b = md;
          }
          return a;
        },
        on = (x, y, lift) => {
          const e = 0.006,
            z = z0(x, y),
            nx = -(z0(x + e, y) - z0(x - e, y)) / (2 * e),
            ny = -(z0(x, y + e) - z0(x, y - e)) / (2 * e),
            l = Math.hypot(nx, ny, 1);
          return [x + (nx / l) * lift, y + (ny / l) * lift, z + lift / l];
        };
      return { z0, on };
    },
    tintOf = (skin) => (h) => {
      const a = new THREE.Color(h),
        b = new THREE.Color(skin);
      return [a.r / b.r, a.g / b.g, a.b / b.b];
    },
    mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
    headZ = (F, x, y, far = 0.34) => {
      let a = 0,
        b = far;
      for (let i = 0; i < 20; i++) {
        const md = (a + b) / 2;
        if (F(x, y, md) < 0) a = md;
        else b = md;
      }
      return a;
    };

  // ---------- Subahu ----------
  // (Both are their mother's sons and are made as she is: heavy, stooped, long in the arm, with her brow, her eyes and
  // her tusks. What differs between them is their build, the line of the jaw, and what grows on their heads.)
  // Subahu is the bigger: a wall of chest and shoulder over a hard gut, a neck as thick as his head, a square jaw
  // with a short black beard on it, and a bull's horns. Dark blood-red, mottled darker.
  const SU = { S: 2.45, skin: 0x7c241c, hot: 0x8c1008, mot: [0.74, 0.7, 0.74], cloth: 0x1c2850, wx: 1.12, nw: 1.15, br: 0.046, cw: 1.25, cd: 0.012, cell: 0.0128 };
  SU.K = frame({ hip: 0.98, spine: 1.14, chest: 1.36, neck: 1.63, head: 1.74, shY: 1.57, shW: 0.4, up: 0.42, fo: 0.43, hipW: 0.18, knee: 0.52, ankle: 0.1, bz: 0.2 });
  SU.f = {
    delt: 0.15,
    arm: [0.125, 0.1],
    fore: [0.1, 0.115, 0.078],
    trap: 0.1,
    fs: 1.12,
    fl: 1.1,
    thigh: [0.172, 0.12],
    calf: [0.11, 0.122, 0.075],
    foot: 1.1,
    seat: 1.08,
    torso: [
      ['e', [0, 0.98, 0], [0.31, 0.19, 0.21], 0.045],
      // a hard gut, and the slab of his back
      ['e', [0, 1.17, 0.08], [0.32, 0.24, 0.26], 0.05],
      ['e', [0, 1.22, -0.05], [0.3, 0.23, 0.19], 0.05],
      ['e', [0.28, 1.13, -0.01], [0.1, 0.12, 0.13], 0.04],
      ['e', [-0.28, 1.13, -0.01], [0.1, 0.12, 0.13], 0.04],
      // a chest like a wall, each breast a plate of muscle
      ['e', [0, 1.43, 0.01], [0.39, 0.215, 0.225], 0.05],
      ['e', [0.17, 1.42, 0.15], [0.155, 0.11, 0.09], 0.03],
      ['e', [-0.17, 1.42, 0.15], [0.155, 0.11, 0.09], 0.03],
      ['e', [0, 1.57, -0.1], [0.34, 0.14, 0.17], 0.05],
      ['c', [0, 1.58, -0.01], [0, 1.77, 0.04], 0.14, 0.12, 0.045],
    ],
  };
  SU.P = flesh(SU.K, SU.f);
  // ---------- Maricha ----------
  // Maricha is the leaner and the quicker: long in the limb, deep in the chest and narrow in the waist, all sinew. A
  // long face with a pointed chin and a tuft of beard on it, and on his head a stag's antlers. A dusky green.
  const MA = { S: 2.3, skin: 0x4e6848, hot: 0x4a4a26, mot: [0.76, 0.78, 0.74], cloth: 0x1f3a2c, wx: 0.9, nw: 0.88, br: 0.037, cw: 0.62, cd: 0.034, cell: 0.0112 };
  MA.K = frame({ hip: 1.04, spine: 1.19, chest: 1.4, neck: 1.64, head: 1.74, shY: 1.6, shW: 0.31, up: 0.43, fo: 0.45, hipW: 0.13, knee: 0.56, ankle: 0.1, bz: 0.12 });
  MA.f = {
    delt: 0.105,
    arm: [0.082, 0.066],
    fore: [0.066, 0.074, 0.05],
    trap: 0.07,
    fs: 1.0,
    fl: 1.2,
    thigh: [0.125, 0.086],
    calf: [0.078, 0.088, 0.053],
    foot: 0.98,
    seat: 0.78,
    torso: [
      ['e', [0, 1.04, 0], [0.205, 0.15, 0.145], 0.04],
      ['e', [0, 1.21, 0.02], [0.185, 0.19, 0.14], 0.04],
      // a deep cage of ribs over a narrow waist
      ['e', [0, 1.44, 0.0], [0.275, 0.2, 0.165], 0.045],
      ['e', [0.12, 1.47, 0.11], [0.115, 0.085, 0.06], 0.03],
      ['e', [-0.12, 1.47, 0.11], [0.115, 0.085, 0.06], 0.03],
      ['e', [0, 1.58, -0.07], [0.25, 0.11, 0.13], 0.045],
      ['c', [0, 1.6, -0.01], [0, 1.78, 0.04], 0.08, 0.07, 0.04],
    ],
  };
  MA.P = flesh(MA.K, MA.f);

  // ---------- their heads ----------
  // Their mother's head, made again to each one's measure: wx how wide it is, nw how broad the nose, br how heavy the
  // brow, cw how broad the chin and cd how far it is drawn down. (Measured from the middle of the skull; the jaw is its
  // own piece and swings on a hinge below the ears.)
  const HEAD_AT = [0, 1.885, 0.065],
    JAW_AT = [0, -0.06, -0.02];
  function headOf(C) {
    const { wx, nw, br, cw, cd } = C,
      HK = 0.03,
      HP = [
        ['e', [0, 0.03, -0.03], [0.165 * wx, 0.16, 0.18], HK],
        ['e', [0, -0.1, -0.08], [0.12 * wx, 0.11, 0.11], 0.04],
        ['c', [-0.1 * wx, 0.04, 0.122], [0.1 * wx, 0.04, 0.122], br, br, 0.03],
        ['e', [0, 0.05, 0.15], [0.045, 0.036, 0.03], 0.02],
        ['c', [0, 0.03, 0.15], [0, -0.045, 0.195], 0.026, 0.038 * nw, 0.02],
        ['e', [0, -0.058, 0.2], [0.046 * nw, 0.035, 0.04], 0.015],
        ['e', [0, -0.098, 0.095], [0.128 * wx, 0.058, 0.1], HK],
        ['c', [-0.105 * wx, -0.128, 0.09], [-0.055 * wx, -0.136, 0.16], 0.02, 0.023, 0.02],
        ['c', [-0.055 * wx, -0.136, 0.16], [0.055 * wx, -0.136, 0.16], 0.023, 0.023, 0.02],
        ['c', [0.055 * wx, -0.136, 0.16], [0.105 * wx, -0.128, 0.09], 0.023, 0.02, 0.02],
      ],
      JP = [
        ['e', [0, -0.205 - cd, 0.105], [0.085 * cw, 0.048, 0.07], HK],
        ['e', [0, -0.2, 0.05], [0.095 * wx, 0.04, 0.085], HK],
      ];
    for (const s of [-1, 1]) {
      HP.push(
        // (Maricha's cheekbones stand high over hollow cheeks; Subahu's cheeks are full)
        ['e', [s * 0.105 * wx, wx < 1 ? -0.035 : -0.05, 0.085], wx < 1 ? [0.05, 0.04, 0.05] : [0.066, 0.06, 0.064], HK],
        ['e', [s * 0.044 * nw, -0.066, 0.172], [0.034 * nw, 0.028, 0.036], 0.012],
        ['e', [s * 0.17 * wx, 0.0, -0.02], [0.028, 0.075, 0.05], 0.02],
        ['c', [s * 0.175 * wx, 0.04, -0.03], [s * (0.175 * wx + 0.04), 0.13, -0.065], 0.026, 0.008, 0.02],
        ['c', [s * 0.175 * wx, -0.05, -0.015], [s * (0.175 * wx + 0.007), -0.145, -0.01], 0.022, 0.028, 0.015],
      );
      JP.push(
        ['c', [s * 0.118 * wx, -0.085, -0.005], [s * 0.105 * wx, -0.175, 0.07], 0.034, 0.038 * (wx > 1 ? 1.2 : 0.9), HK],
        ['c', [s * 0.105 * wx, -0.175, 0.07], [s * 0.05 * cw, -0.19 - cd * 0.6, 0.15], 0.038 * (wx > 1 ? 1.2 : 0.9), 0.034, HK],
        ['c', [s * 0.05 * cw, -0.19 - cd * 0.6, 0.15], [0, -0.192 - cd, 0.162], 0.034, 0.034, HK],
        ['c', [s * 0.095 * wx, -0.158, 0.1], [s * 0.05 * wx, -0.162, 0.168], 0.018, 0.022, 0.014],
        ['c', [s * 0.05 * wx, -0.162, 0.168], [0, -0.163, 0.18], 0.022, 0.023, 0.014],
      );
      // (the corners of Subahu's jaw stand out square)
      if (wx > 1) JP.push(['e', [s * 0.118 * wx, -0.168, 0.03], [0.045, 0.05, 0.05], HK]);
    }
    const HU = fieldH(HP, 0.06),
      JU = fieldH(JP, 0.06),
      eye = (s) => [s * 0.068 * wx, 0.0, 0.118],
      mc = [0, -0.19, 0.075],
      mr = [0.098 * wx, 0.052, 0.095],
      jc = [0, -0.145, 0.07],
      jr = [0.084 * wx, 0.04, 0.09];
    // His face has two tempers, and each is the same face pulled a different way (every point of it moved a little,
    // by where on the face it lies).
    //   glee    the brows go up, their outer ends most; the cheeks bunch up under the eyes; the corners of the mouth
    //           are drawn up and out, above and below, into a grin
    //   rage    the inner ends of the brows are dragged down and together over the nose and the outer ends kick up;
    //           the nostrils lift and flare; the upper lip is hauled up off the fangs at each side, and the corners of
    //           the lower lip are pulled down
    const part = (x, y, z) => {
        const ax = Math.abs(x) / wx,
          brow = ss(-0.005, 0.03, y) * ss(0.15, 0.1, y) * ss(0.06, 0.1, z) * ss(0.17, 0.12, ax);
        return {
          sx: x < 0 ? -1 : 1,
          brow,
          inn: brow * ss(0.1, 0.02, ax),
          out: brow * ss(0.04, 0.12, ax),
          cheek: ss(0.03, 0.07, ax) * ss(0.18, 0.13, ax) * ss(-0.13, -0.085, y) * ss(0.005, -0.03, y) * ss(0.03, 0.08, z),
          corner: ss(0.04, 0.085, ax) * ss(-0.175, -0.145, y) * ss(-0.08, -0.11, y) * ss(0.04, 0.09, z),
          lip: ss(0.07, 0.0, ax) * ss(-0.17, -0.14, y) * ss(-0.1, -0.125, y) * ss(0.12, 0.15, z),
          wing: ss(0.012, 0.035, ax) * ss(0.075, 0.05, ax) * ss(-0.095, -0.07, y) * ss(-0.025, -0.05, y) * ss(0.13, 0.17, z),
          low: ss(0.035, 0.08, ax) * ss(-0.215, -0.175, y) * ss(-0.13, -0.155, y) * ss(0.04, 0.09, z),
        };
      },
      glee = (x, y, z) => {
        const q = part(x, y, z);
        return [q.sx * (q.corner * 0.02 + q.low * 0.02 + q.cheek * 0.008), q.brow * 0.014 + q.out * 0.02 + q.cheek * 0.024 + q.corner * 0.034 + q.low * 0.03 + q.lip * 0.004, q.cheek * 0.012 - q.corner * 0.008];
      },
      rage = (x, y, z) => {
        const q = part(x, y, z);
        return [q.sx * (-q.inn * 0.014 + q.wing * 0.011 - q.low * 0.006), -q.inn * 0.044 + q.out * 0.018 + q.wing * 0.016 + q.corner * 0.02 + q.lip * 0.008 - q.low * 0.022, q.inn * 0.016 + q.wing * 0.006];
      };
    return {
      glee,
      rage,
      eye,
      mc,
      mr,
      jc,
      jr,
      HF: (x, y, z) => {
        let d = HU(x, y, z);
        d = smax(d, -ell(x, y, z, [(x < 0 ? -0.068 : 0.068) * wx, 0.0, 0.145], [0.05, 0.036, 0.042]), 0.014);
        return smax(d, -ell(x, y, z, mc, mr), 0.012);
      },
      JF: (x, y, z) => smax(JU(x, y, z), -ell(x, y, z, jc, jr), 0.012),
    };
  }
  // (his hide is mottled: 1 inside a blotch, 0 outside. One to a cell, each a little off its cell's middle)
  const blotch = (x, y, z, cs, r0, r1) => {
      const gx = Math.round(x / cs),
        gy = Math.round(y / cs),
        gz = Math.round(z / cs),
        h = hash(gx, gy, gz),
        r = r0 + h * (r1 - r0);
      return ss(r, r * 0.45, Math.hypot(x - (gx + (hash(gy, gz, gx) - 0.5) * 0.6) * cs, y - (gy + (hash(gz, gx, gy) - 0.5) * 0.6) * cs, z - (gz + (h - 0.5) * 0.6) * cs));
    },
    mixN0 = (a, b, t) => a + (b - a) * t;

  // ---------- sculpting them (once each, the first time one is wanted) ----------
  function build(C) {
    if (C.G) return C.G;
    const K = C.K,
      m = K.m,
      G = (C.G = {}),
      F = (C.F = fieldH(C.P)),
      lower = fieldH([...C.P.filter((p) => (p[0] === 'c' ? Math.max(p[1][1], p[2][1]) : p[1][1]) < m.hip + 0.07 && Math.abs(p[1][0]) < m.hipW + 0.3), ['e', [0, m.hip - 0.24, 0], [m.hipW * 1.15, 0.27, m.hipW * 0.85 + 0.03], 0.08]]),
      tint = tintOf(C.skin),
      su = C === SU,
      reach = m.shW + (m.up + m.fo) * D7,
      wide = reach + 0.34 + 0.16 * C.f.fs * C.f.fl,
      mo = C.mot,
      fr = (C.fr = front(F));
    // skin: mottled darker all over, a little; darker at the hands and feet; ash rubbed on the shoulders and forearms
    G.body = weigh(
      K,
      sculpt(F, [-wide, -0.01, -0.42], [wide, m.neck + 0.2, 0.55], C.cell, (x, y, z) => {
        const ax = Math.abs(x),
          dark = Math.max(ss(reach + 0.02, reach + 0.16, ax) * 0.5, ss(0.13, 0.06, y) * 0.6),
          streak = Math.sin(x * 9 + y * 13 + Math.sin(z * 8) * 1.2) * Math.sin(y * 16 - x * 7 + z * 12),
          ash = Math.max(ss(m.shW + 0.24, m.shW + 0.4, ax) * (1 - ss(reach - 0.02, reach + 0.05, ax)), ss(m.shY - 0.06, m.shY + 0.04, y) * ss(m.shW * 0.5, m.shW * 0.9, ax) * 0.8) * ss(-0.2, 0.7, streak) * 0.34,
          b0 = blotch(x, y, z, su ? 0.1 : 0.085, 0.02, su ? 0.05 : 0.042) * (1 - dark);
        return [mixN0(mixN0(1, 0.5, dark), mo[0], b0) + ash * 1.3, mixN0(mixN0(1, 0.5, dark), mo[1], b0) + ash * 1.25, mixN0(mixN0(1, 0.55, dark), mo[2], b0) + ash * 1.1];
      }),
    );
    // the cloth about his hips: to a torn hem above the knee, with a dark border over the hem, as his mother's is
    const hem = (x, z) => {
        const a = Math.atan2(z, x),
          tri = Math.abs(((a * 5.5) / Math.PI) % 1) * 2 - 1;
        return m.knee + 0.09 + 0.05 * Math.abs(tri) + 0.035 * Math.sin(a * 3 + (su ? 1 : 2.3)) + 0.02 * Math.sin(a * 11);
      },
      top = m.hip + 0.085,
      clothF = (x, y, z) => {
        const a = Math.atan2(z, x),
          fold = (Math.sin(a * 15 + y * 9) * 0.013 + Math.sin(a * 37 - y * 5) * 0.004) * ss(top - 0.02, top - 0.2, y);
        return Math.max(lower(x, y, z) - 0.034 - fold, y - top, hem(x, z) - y);
      };
    G.cloth = weigh(
      K,
      sculpt(clothF, [-0.56, m.knee + 0.04, -0.42], [0.56, top + 0.03, 0.5], C.cell, (x, y, z) => {
        const h = hem(x, z);
        return y < h + 0.035 ? [0.32, 0.3, 0.34] : y < h + 0.05 ? [2.6, 2.0, 0.6] : [1, 1, 1];
      }),
      clothW(K),
    );
    // a collar of tarnished gold lying on his chest
    const col = [],
      cw0 = m.shW * (su ? 0.56 : 0.6),
      cdp = su ? 0.16 : 0.15;
    for (let i = 0; i <= 18; i++) {
      const t = -1.3 + (i / 18) * 2.6;
      col.push(fr.on(Math.sin(t) * cw0, m.neck - Math.cos(t) * cdp, su ? 0.024 : 0.016));
    }
    G.collar = weigh(
      K,
      tube(col, () => (su ? 0.024 : 0.014), 8, 60),
      noArms(K),
    );
    // (where what hangs from a cord round his neck hangs: Subahu's string of tusks)
    G.hang = [];
    for (let i = 1; i < 10; i++) {
      const t = -1.25 + (i / 10) * 2.5;
      G.hang.push(fr.on(Math.sin(t) * m.shW * 0.7, m.neck - 0.03 - Math.cos(t) * 0.3, 0.03));
    }
    if (!su) {
      // Maricha's fawn skin: a band of dappled hide from his left shoulder down across his chest to his right hip
      const hideF = (x, y, z) => {
        const u = x * 0.74 - (y - (m.chest - 0.07)) * 0.67;
        return Math.max(F(x, y, z) - 0.018, Math.abs(F(x, y, z) - 0.006) - 0.013, Math.abs(u + 0.02) - 0.095, y - (m.shY + 0.05), m.hip + 0.04 - y, Math.abs(x) - (m.shW - 0.03));
      };
      G.hide = weigh(
        K,
        sculpt(hideF, [-0.36, m.hip, -0.24], [0.36, m.shY + 0.08, 0.26], 0.0098, (x, y, z) => {
          const h = hash(Math.round(x * 20), Math.round(y * 20), Math.round(z * 12)),
            cx = (Math.round(x * 20) + 0.2 + h * 0.6) / 20,
            cy = (Math.round(y * 20) + 0.2 + hash(Math.round(y * 20), Math.round(x * 20), 7) * 0.6) / 20;
          return Math.hypot(x - cx, y - cy) < 0.012 + h * 0.008 ? [1.9, 1.8, 1.5] : [1, 1, 1];
        }),
        noArms(K),
      );
    }
    // the head and the jaw: painted as his mother's is, but each his own way. Subahu has a mask of black across his
    // eyes; Maricha a stripe of ochre down from each eye; ash on the brow and the nose of both
    const H = (C.H = headOf(C)),
      wx = C.wx,
      LIP = tint(su ? 0x3a0a0c : 0x24301f),
      MOUTH = tint(0x2c070a),
      ASH = tint(su ? 0xa88a84 : 0x9aa890),
      MASK = tint(su ? 0x140a0c : 0xc8922a);
    G.HF = H.HF;
    G.head = sculpt(H.HF, [-0.27 * wx - 0.03, -0.26, -0.23], [0.27 * wx + 0.03, 0.22, 0.26], 0.0068, (x, y, z) => {
      const ax = Math.abs(x);
      let c = [1, 1, 1];
      const b0 = blotch(x, y, z, 0.075, 0.014, 0.034) * ss(0.1, 0.02, z);
      c = mix3(c, C.mot, b0);
      const ash = Math.max(ss(0.105, 0.14, z) * ss(0.015, 0.04, y) * ss(0.115, 0.08, y) * 0.5, ss(0.02, 0.0, ax) * ss(0.15, 0.17, z) * ss(-0.05, -0.02, y) * 0.55);
      c = mix3(c, ASH, ash);
      if (su) {
        const ex = (ax - 0.08 * wx) / 0.1,
          ey = (y - 0.004) / 0.042;
        c = mix3(c, MASK, ss(1.1, 0.8, Math.hypot(ex, ey)) * ss(0.04, 0.07, z) * 0.9);
      } else c = mix3(c, MASK, ss(0.02, 0.01, Math.abs(ax - 0.068 * wx - (y + 0.03) * -0.25)) * ss(-0.02, -0.04, y) * ss(-0.125, -0.1, y) * ss(0.05, 0.08, z) * 0.85);
      c = mix3(c, LIP, ss(-0.118, -0.128, y) * ss(0.07, 0.1, z) * ss(-0.135 * wx, -0.11 * wx, -ax));
      if (ell(x, y, z, H.mc, H.mr) < 0.012) c = MOUTH;
      return c;
    });
    G.jaw = sculpt(H.JF, [-0.2, -0.3, -0.06], [0.2, -0.04, 0.22], 0.0068, (x, y, z) => {
      if (ell(x, y, z, H.jc, H.jr) < 0.014) return MOUTH;
      return mix3([1, 1, 1], LIP, ss(-0.172, -0.16, y) * ss(0.08, 0.11, z));
    });
    // (the two tempers, as how far each point of head and jaw is moved for each: see headOf)
    for (const geo of [G.head, G.jaw]) {
      const P0 = geo.attributes.position,
        m1 = new Float32Array(P0.count * 3),
        m2 = new Float32Array(P0.count * 3);
      for (let i = 0; i < P0.count; i++) {
        const a = H.glee(P0.getX(i), P0.getY(i), P0.getZ(i)),
          b = H.rage(P0.getX(i), P0.getY(i), P0.getZ(i));
        m1.set(a, i * 3);
        m2.set(b, i * 3);
      }
      geo.morphAttributes.position = [new THREE.BufferAttribute(m1, 3), new THREE.BufferAttribute(m2, 3)];
      geo.morphTargetsRelative = true;
    }
    G.jaw.translate(-JAW_AT[0], -JAW_AT[1], -JAW_AT[2]);
    return G;
  }

  // ---------- making one of them ----------
  const ALL = [];
  function make(C, x, z, face = 0, into = null) {
    const G = build(C),
      K = C.K,
      m = K.m,
      su = C === SU,
      wx = C.wx,
      g = into || new THREE.Group(),
      R = makeRig(K),
      skin = toon(C.skin, { vertexColors: true, rim: 0.6, emissive: su ? 0x0c0302 : 0x040704 }),
      sk = toon(C.skin, { rim: 0.6, emissive: su ? 0x0c0302 : 0x040704 }),
      cloth = toon(C.cloth, { vertexColors: true, rim: 0.25 }),
      gold = toon(0xb98a2c, { emissive: 0x2a1800, rim: 0.55 }),
      brass = toon(0x8f6a26, { emissive: 0x1a1000, rim: 0.5 }),
      ivory = toon(0xe9e0c4, { rim: 0.45 }),
      horn = toon(0xffffff, { vertexColors: true, rim: 0.4 }),
      dark = toon(0x120c12, { rim: 0.1 }),
      hairM = toon(0x1a1216, { vertexColors: true, rim: 0.4, emissive: 0x040304 }),
      hairP = toon(0x161014, { rim: 0.3 }),
      nail = toon(0x1c1820, { rim: 0.3 }),
      tongueM = toon(0x8a2428, { rim: 0.2 }),
      white = toon(0xf2ece0, { rim: 0.2, emissive: 0x3a3830 }),
      eyeW = toon(0xe6d7a0, { emissive: 0x6a5a20, rim: 0.2 }),
      ember = new THREE.MeshBasicMaterial({ color: 0xff5a14 }),
      gemR = new THREE.MeshBasicMaterial({ color: 0xc81e28 }),
      hornCol = (t) => {
        const c = 0.1 + 0.7 * t * t;
        return [0.16 + c * 0.76, 0.13 + c * 0.75, 0.12 + c * 0.66];
      };
    if (!into) {
      g.position.set(x, groundY(x, z), z);
      g.rotation.y = face;
      scene.add(g);
    }
    R.group.scale.setScalar(C.S);
    g.add(R.group);
    R.skin(G.body, skin);
    R.skin(G.cloth, cloth);
    R.skin(G.collar, gold);
    if (G.hide) R.skin(G.hide, toon(0x8a5c30, { vertexColors: true, rim: 0.3 }));
    const ringOn = (bn, a, b, t, rad, tb, mat) => {
        const q = new THREE.Mesh(new THREE.TorusGeometry(rad, tb, 8, 28), mat);
        q.castShadow = true;
        q.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(...sub(b, a)).normalize());
        return R.on(bn, q, L3(a, b, t));
      },
      f = C.f;
    // ----- a girdle of gold with brass bells hanging from it all round
    {
      const rx = (su ? 0.335 : 0.225) + 0.0,
        rz = su ? 0.25 : 0.165,
        gd = R.on('hips', new THREE.Group(), [0, m.hip + 0.055, 0.005]);
      tor(gd, 1, su ? 0.075 : 0.085, gold, [0, 0, 0], [Math.PI / 2, 0, 0], [rx, rz, 0.3]);
      for (let i = 0; i < (su ? 14 : 11); i++) {
        const a = ((i + 0.5) / (su ? 14 : 11)) * 6.2832,
          bx = Math.sin(a) * (rx + 0.01),
          bz = Math.cos(a) * (rz + 0.01);
        cyl(gd, 0.004, 0.004, 0.05, dark, [bx, -0.04, bz]);
        sph(gd, su ? 0.024 : 0.018, brass, [bx, -0.075, bz], [1, 1.15, 1]);
      }
    }
    // ----- round Subahu's neck, a string of tusks; on both, the collar's pendant
    if (su)
      G.hang.forEach((q, i) => {
        const tg = new THREE.Group();
        tg.rotation.set(0.2, 0, (i - 4) * -0.07);
        add(tg, new THREE.ConeGeometry(0.024, 0.13, 6), ivory, [0, -0.06, 0], [Math.PI, 0, 0]);
        sph(tg, 0.022, brass, [0, 0.005, 0]);
        R.on('chest', tg, q);
      });
    {
      const c = C.fr.on(0, m.neck - (su ? 0.16 : 0.15), 0.03),
        pg = R.on('chest', new THREE.Group(), c);
      pg.rotation.x = -0.25;
      sph(pg, su ? 0.05 : 0.036, gold, [0, -0.02, 0], [1, 1.25, 0.35]);
      sph(pg, su ? 0.02 : 0.014, gemR, [0, -0.02, su ? 0.014 : 0.011], [1, 1.25, 0.6]);
    }
    // ----- rings: a band on each upper arm, bangles at the wrists, anklets with bells; and claws
    for (const s of [1, -1]) {
      // (and in each shoulder and each elbow a ball of flesh that rides on the limb: however far the joint is turned,
      // it stays full, where the skin alone was drawn thin across it)
      sph(R.on('arm' + (s > 0 ? 'L' : 'R'), new THREE.Group(), K.sh(s)), f.delt * 0.8, sk, [0, 0, 0], [1, 0.95, 0.95]);
      sph(R.on('fore' + (s > 0 ? 'L' : 'R'), new THREE.Group(), K.el(s)), f.arm[1] * 0.9, sk);
      const c = s > 0 ? 'L' : 'R',
        A = K.an(s),
        W = K.wr(s),
        D = K.adir(s),
        N = [-s * D7, -D7, 0];
      ringOn('arm' + c, K.sh(s), K.el(s), 0.52, f.arm[0] + 0.004, su ? 0.022 : 0.014, gold);
      ringOn('arm' + c, K.sh(s), K.el(s), 0.6, f.arm[0], 0.008, brass);
      for (let i = 0; i < 3; i++) ringOn('fore' + c, K.el(s), W, 0.78 + i * 0.07, f.fore[2] + 0.02 - i * 0.004, su ? 0.013 : 0.009, i % 2 ? brass : gold);
      for (let i = 0; i < 2; i++) ringOn('shin' + c, K.kn(s), A, 0.8 + i * 0.09, f.calf[2] + 0.02 - i * 0.008, su ? 0.015 : 0.011, gold);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.2832,
          rr = f.calf[2] + 0.018;
        sph(R.on('shin' + c, new THREE.Group(), [A[0] + Math.cos(a) * rr, 0.135, Math.sin(a) * rr]), su ? 0.021 : 0.016, brass, [0, 0, 0], [1, 1.15, 1]);
      }
      for (let i = 0; i < 4; i++) {
        const o = i - 1.5,
          fs = f.fs,
          base = addv(addv(W, D, 0.15 * fs), [0, 0, 1], o * 0.04 * fs),
          mid = addv(addv(base, D, (0.09 - Math.abs(o) * 0.008) * fs * f.fl), N, 0.02 * fs),
          tip = addv(addv(mid, D, 0.055 * fs * f.fl), N, 0.05 * fs),
          cw = new THREE.Mesh(new THREE.ConeGeometry(0.013 * fs, 0.075 * fs, 6), nail);
        cw.castShadow = true;
        cw.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(...sub(tip, mid)).normalize());
        R.on('hand' + c, cw, addv(tip, sub(tip, mid), 0.25));
        sph(R.on('foot' + c, new THREE.Group(), [A[0] + s * 0.025 + o * 0.047 * f.foot, 0.05, (0.33 - Math.abs(o) * 0.014) * f.foot]), 0.02 * f.foot, nail, [0, 0, 0], [1, 0.6, 1.3]);
      }
    }
    // ----- the head
    const H = C.H,
      J = (p) => sub(p, JAW_AT),
      head = R.on('head', new THREE.Group(), [0, m.head + 0.145, 0.065]);
    const headM = add(head, G.head, skin);
    const jaw = new THREE.Group();
    jaw.position.set(...JAW_AT);
    head.add(jaw);
    const jawM = add(jaw, G.jaw, skin),
      dots = [];
    const HZ = (x0, y0) => headZ(G.HF, x0, y0),
      lids = [],
      pupils = [],
      glows = [];
    sph(head, 0.08, dark, [0, -0.12, 0.03], [1.15 * wx, 0.6, 1]);
    sph(jaw, 0.05, tongueM, J([0, -0.168, 0.085]), [1.2 * wx, 0.32, 1.5]);
    // teeth: a row above and a row below, a fang at each corner above, and from the lower jaw two tusks that curve up
    // and out past the lip (Subahu's are a bull's weight; Maricha's fangs are the longer, and his tusks slight)
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) / 4,
        tx = Math.sin(a * 1.15) * 0.088 * wx,
        tz = 0.062 + Math.cos(a * 1.15) * 0.088,
        fang = Math.abs(i - 4) === 3,
        fl = su ? 0.045 : 0.058;
      add(head, new THREE.ConeGeometry(fang ? 0.013 : 0.0095, fang ? fl : 0.026, 6), ivory, [tx, -0.152 - (fang ? fl * 0.28 : 0), tz], [Math.PI, 0, 0]);
      if (Math.abs(i - 4) < 3) add(jaw, new THREE.ConeGeometry(0.009, 0.024, 6), ivory, J([tx * 0.92, -0.152, tz * 0.95 + 0.004]));
    }
    for (const s of [-1, 1]) {
      const k0 = su ? 0.82 : 0.55;
      add(
        jaw,
        tube(
          [
            [s * 0.074 * wx, -0.185, 0.112],
            [s * (0.074 * wx + 0.024 * k0), -0.185 + 0.035 * k0, 0.15],
            [s * (0.074 * wx + 0.054 * k0), -0.185 + 0.085 * k0, 0.172],
            [s * (0.074 * wx + 0.076 * k0), -0.185 + 0.14 * k0, 0.172],
            [s * (0.074 * wx + 0.084 * k0), -0.185 + 0.185 * k0, 0.158],
          ].map(J),
          (t) => (su ? 0.023 : 0.016) * (1 - t * 0.9) * (0.75 + 0.25 * Math.min(1, t * 6)),
          8,
          16,
        ),
        ivory,
      );
      // eyes: round and staring, a burning ring for the iris, and a heavy lid slanted down toward the nose
      const c = H.eye(s);
      sph(head, 0.041, eyeW, c, [1, 1, 0.92]);
      sph(head, 0.023, ember, [c[0] * 0.97, c[1] - 0.003, c[2] + 0.027], [1, 1, 0.45]);
      pupils.push(sph(head, 0.0105, dark, [c[0] * 0.97, c[1] - 0.003, c[2] + 0.036], [1, 1, 0.4]));
      const gl = glow(0xff6a20, 0.16);
      gl.position.set(c[0] * 0.97, c[1] - 0.003, c[2] + 0.05);
      gl.material.opacity = 0.4;
      head.add(gl);
      glows.push(gl);
      const lid = add(head, new THREE.SphereGeometry(0.0435, 20, 10, 0, 6.2832, 0, 1.32), sk, c);
      lids.push([lid, s]);
      // (white dots over each brow, and down each cheek)
      {
        // (they ride on the brow, and go up and down and tilt with it)
        const dg = new THREE.Group(),
          pv = [s * 0.085 * wx, 0.095, 0];
        dg.position.set(...pv);
        head.add(dg);
        dots.push([dg, s]);
        for (let i = 0; i < 6; i++) {
          const dx = s * (0.03 + i * 0.022) * wx,
            dy = 0.088 + Math.sin((i / 5) * Math.PI) * 0.02 - i * 0.004;
          sph(dg, 0.0075, white, [dx - pv[0], dy - pv[1], HZ(dx, dy) + 0.002], [1, 1, 0.45]);
        }
      }
      for (let i = 0; i < (su ? 4 : 0); i++) {
        const dx = s * (0.142 - i * 0.012) * wx,
          dy = -0.03 - i * 0.026;
        sph(head, 0.007, white, [dx, dy, HZ(dx, dy) + 0.002], [1, 1, 0.45]);
      }
      // a ring of gold in each drawn-down ear
      tor(head, su ? 0.055 : 0.04, su ? 0.013 : 0.009, gold, [s * (0.182 * wx + 0.004), su ? -0.19 : -0.175, -0.01], [0, Math.PI / 2, 0]);
      if (su) {
        // Subahu's horns: a bull's, short and thick, out from above the temples and curling forward and up
        add(
          head,
          tube(
            [
              [s * 0.125, 0.15, -0.02],
              [s * 0.24, 0.185, 0.0],
              [s * 0.315, 0.275, 0.05],
              [s * 0.31, 0.39, 0.1],
              [s * 0.27, 0.46, 0.13],
            ],
            (t) => 0.06 * (1 - t * 0.93) * (1 + 0.05 * Math.sin(t * 40) * (1 - t)),
            8,
            22,
            hornCol,
          ),
          horn,
        );
        tor(head, 0.062, 0.014, brass, [s * 0.15, 0.158, -0.018], [0, Math.PI / 2, s * 0.3]);
      } else {
        // Maricha's antlers: a beam from each side of his crown rising and leaning out and back, a brow tine low in
        // front and three more above; dark at the root and bone at the points
        const beam = [
            [s * 0.06, 0.13, 0.0],
            [s * 0.1, 0.27, -0.02],
            [s * 0.185, 0.41, -0.07],
            [s * 0.25, 0.57, -0.1],
            [s * 0.235, 0.74, -0.09],
          ],
          parts = [tube(beam, (t) => 0.031 * (1 - t * 0.82), 7, 22, hornCol)];
        for (const tn of [
          [
            [s * 0.078, 0.2, -0.005],
            [s * 0.085, 0.28, 0.1],
            [s * 0.075, 0.37, 0.17],
          ],
          [
            [s * 0.185, 0.41, -0.07],
            [s * 0.285, 0.46, 0.0],
            [s * 0.355, 0.56, 0.035],
          ],
          [
            [s * 0.25, 0.57, -0.1],
            [s * 0.35, 0.64, -0.15],
            [s * 0.41, 0.75, -0.16],
          ],
          [
            [s * 0.24, 0.66, -0.095],
            [s * 0.185, 0.76, -0.03],
            [s * 0.15, 0.86, -0.01],
          ],
        ])
          parts.push(tube(tn, (t) => 0.02 * (1 - t * 0.94), 6, 10, (t) => hornCol(0.4 + t * 0.6)));
        add(head, merge(parts), horn);
        tor(head, 0.035, 0.011, brass, [s * 0.062, 0.14, 0.0], [Math.PI / 2 + 0.1, s * 0.3, 0]);
      }
    }
    // (the mark on his brow, burning)
    sph(head, 0.014, new THREE.MeshBasicMaterial({ color: su ? 0xff3418 : 0xffb020 }), [0, 0.098, HZ(0, 0.098) + 0.002], [0.55, 1.7, 0.4]);
    // hair: a cap of it on his skull and a mane of stiff matted tufts standing out of that, as his mother's does (hers
    // is rust-red; her sons' is black). Subahu's is cropped short; Maricha's falls down his back
    sph(head, 0.172, hairP, [0, 0.07, -0.062], [1.08 * wx, 1.0, 1.08]);
    {
      const parts = [],
        n = su ? 70 : 96;
      for (let i = 0; i < n; i++) {
        const h1 = hash(i, 1, su ? 3 : 5),
          h2 = hash(i, 2, su ? 3 : 5),
          h3 = hash(i, 3, su ? 3 : 5),
          az = ((62 + ((i * 244.9) % 236)) * Math.PI) / 180,
          elv = -0.3 + ((i * 0.618) % 1) ** 0.8 * 1.75,
          d = V3(Math.sin(az) * Math.cos(elv), Math.sin(elv), Math.cos(az) * Math.cos(elv)),
          root = [d.x * 0.17 * wx, 0.07 + d.y * 0.155, -0.062 + d.z * 0.172],
          // (the lower on his head a tuft of Maricha's springs from, the longer it is)
          ln = su ? 0.13 + h1 * 0.1 : 0.13 + h1 * 0.1 + Math.max(0, 0.55 - d.y) * 0.42,
          // (Subahu's stands up off his head; Maricha's lies back and falls, and does not stand out round it)
          o = su ? V3(d.x, d.y * 0.8 + 0.2, d.z * 0.8 - 0.35).normalize() : V3(d.x * 0.55, d.y * 0.45 - 0.2, d.z * 0.7 - 0.6).normalize(),
          p1 = addv(root, [o.x, o.y, o.z], ln * 0.5),
          p2 = addv(p1, [o.x * 0.8 + (h2 - 0.5) * 0.5, o.y * 0.5 - 0.4, o.z * 0.9 - 0.2], ln * 0.4),
          p3 = addv(p2, [o.x * 0.4 + (h3 - 0.5) * 0.5, -0.92, o.z * 0.5 - 0.1], ln * (su ? 0.3 : 0.5));
        if (d.z > 0.12 && d.y < 0.62) continue;
        parts.push(
          tube(
            [root, p1, p2, p3],
            (t) => (0.032 + h1 * 0.012) * (0.55 + 0.6 * Math.sin(Math.min(1, t * 2.4) * 1.5708)) * (1 - t * t * 0.97),
            5,
            9,
            (t) => {
              const c = 0.7 + 1.3 * t + h2 * 0.3;
              return [c, c * 0.95, c];
            },
          ),
        );
      }
      add(head, merge(parts), hairM);
    }
    // beards, on the jaw: Subahu's short and coarse all along it; Maricha's a long tuft from the point of his chin
    {
      const parts = [];
      if (su)
        for (let i = 0; i < 19; i++) {
          const a = ((i - 9) / 9) * 1.7,
            h = hash(i, 4, 1),
            bx = Math.sin(a) * 0.118 * wx,
            bz = 0.035 + Math.cos(a) * 0.125,
            by = -0.215 - Math.cos(a) * 0.022;
          parts.push(
            tube(
              [
                [bx * 0.92, by + 0.02, bz * 0.92],
                [bx * 1.08, by - 0.03, bz * 1.06],
                [bx * 1.12, by - 0.075 - h * 0.035, bz * 1.04],
              ].map(J),
              (t) => (0.03 + h * 0.008) * (0.7 + 0.4 * Math.sin(Math.min(1, t * 2.2) * 1.57)) * (1 - t * t * 0.95),
              5,
              7,
              () => [1, 1, 1],
            ),
          );
        }
      else
        for (let i = 0; i < 3; i++)
          parts.push(
            tube(
              [
                [(i - 1) * 0.012, -0.262, 0.135],
                [(i - 1) * 0.02, -0.33, 0.15],
                [(i - 1) * 0.03, -0.42 - (i === 1 ? 0.05 : 0), 0.13],
              ].map(J),
              (t) => 0.02 * (1 - t * 0.93),
              5,
              9,
              () => [1, 1, 1],
            ),
          );
      add(jaw, merge(parts), hairM);
    }
    const tk = {
      C,
      g,
      rig: R,
      headG: head,
      jaw,
      lids,
      brows: [],
      pupils,
      eyeW,
      eye0: eyeW.color.clone(),
      headM,
      jawM,
      dots,
      gleeW: 0,
      glows,
      ears: [],
      tongue: new THREE.Group(),
      ember,
      skin,
      sk,
      col0: new THREE.Color(C.skin),
      col1: new THREE.Color(C.hot),
      t: Math.random() * 9,
      ph: 0,
      wW: 0,
      mode: 'idle',
      act: null,
      speed: su ? 2.0 : 3.0,
      belly: 0,
      bellyV: 0,
      blink: 2,
      anger: 0,
      angry: false,
      danceW: 0,
      dancing: false,
      beat: 0,
      overW: 0,
      fw: 0,
      earV: 0,
      ear: 0,
      mats: new Set(),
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
    scene.remove(tk.g);
    if (tk.rockM) scene.remove(tk.rockM);
    if (tk.stream) scene.remove(tk.stream);
    tk.mats.forEach((q) => q.dispose());
    ALL.splice(ALL.indexOf(tk), 1);
  }

  // ---------- how they move ----------
  // (As their mother's poses are given: where the hips are and how each part of the trunk is turned; which way each
  // upper arm and forearm points, as he himself would say it; how far the jaw hangs. To that is added what dancing
  // needs: how far the whole of him is turned, how high he is off the ground, and where each foot is moved to.)
  const BASE = { hip: [0, 0, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], clavL: 0, clavR: 0, jaw: 0.1, yaw: 0, hop: 0, ftL: [0, 0, 0], ftR: [0, 0, 0], fpL: 0, fpR: 0 },
    ADD3 = ['hip', 'hipR', 'spine', 'chest', 'neck', 'head', 'ftL', 'ftR'],
    ADD1 = ['clavL', 'clavR', 'yaw', 'hop', 'fpL', 'fpR'],
    ARMS = ['aL', 'fL', 'aR', 'fR'],
    blend = (a, b, t) => {
      const o = {};
      for (const k in a) {
        const x = a[k],
          y = b[k] === undefined ? x : b[k];
        o[k] = typeof x === 'number' ? x + (y - x) * t : [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
      }
      return o;
    },
    seq = (u, keys) => {
      for (let i = 0; i < keys.length - 1; i++)
        if (u <= keys[i + 1][0]) {
          const e = keys[i + 1][2] || 1;
          let t = cl((u - keys[i][0]) / (keys[i + 1][0] - keys[i][0]));
          t = e > 1 ? Math.pow(t, e) : t * t * (3 - 2 * t);
          return blend(keys[i][1], keys[i + 1][1], t);
        }
      // (a copy, always: whoever asked may change what he is given)
      return blend(keys[keys.length - 1][1], keys[keys.length - 1][1], 0);
    };
  // (Both stand as their mother does, stooped and heavy: Subahu the more so, his arms hanging out from his sides for
  // the width of him; Maricha straighter, his head forward)
  SU.STAND = Object.assign({}, BASE, { hip: [0, -0.085, 0], hipR: [0.05, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], neck: [-0.1, 0, 0], head: [-0.26, 0, 0], aL: [0.38, -0.9, 0.12], fL: [0.18, -0.84, 0.5], aR: [-0.38, -0.9, 0.12], fR: [-0.18, -0.84, 0.5], jaw: 0.26 });
  MA.STAND = Object.assign({}, BASE, { hip: [0, -0.07, 0], hipR: [0.05, 0, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], neck: [-0.02, 0, 0], head: [-0.2, 0, 0], aL: [0.28, -0.94, 0.1], fL: [0.14, -0.88, 0.44], aR: [-0.28, -0.94, 0.1], fR: [-0.14, -0.88, 0.44], jaw: 0.22 });
  SU.gait = { stride: 0.56, beta: 0.64, stance: 0.25, kneeOut: 0.42, sway: 0.085, bob: 0.032, roll: 0.075, arm: 0.3, lift: 0.17, toe: 0.3 };
  MA.gait = { stride: 0.62, beta: 0.58, stance: 0.17, kneeOut: 0.3, sway: 0.05, bob: 0.03, roll: 0.05, arm: 0.38, lift: 0.17, toe: 0.22 };
  for (const C of [SU, MA]) {
    const w = (o) => Object.assign({}, C.STAND, o),
      su = C === SU;
    // angry: hunched at whoever it is, arms out from his sides and bent, teeth showing
    C.ANGRY = w({ hip: [0, su ? -0.13 : -0.1, 0.03], hipR: [0.14, 0, 0], spine: [0.26, 0, 0], chest: [0.16, 0, 0], neck: [-0.1, 0, 0], head: [-0.26, 0, 0], aL: [0.78, -0.5, 0.3], fL: [0.3, -0.45, 0.84], aR: [-0.78, -0.5, 0.3], fR: [-0.3, -0.45, 0.84], jaw: 0.3, clavL: 0.2, clavR: 0.2 });
    // the boulder: stooping for it; holding it up over his head; letting it go; catching one; and lobbing one
    // underhand from beside his hip, turning as he does
    C.SCOOP = w({ hip: [0, su ? -0.3 : -0.36, 0.1], hipR: [0.5, 0, 0], spine: [0.6, 0, 0], chest: [0.4, 0, 0], head: [-0.7, 0, 0], aL: [0.2, -0.72, 0.66], fL: [-0.06, -0.8, 0.6], aR: [-0.2, -0.72, 0.66], fR: [0.06, -0.8, 0.6], jaw: 0.3 });
    C.HOLD = w({ hip: [0, -0.05, -0.04], hipR: [-0.1, 0, 0], spine: [-0.12, 0, 0], chest: [-0.14, 0, 0], head: [-0.18, 0, 0], aL: [0.5, 0.86, -0.05], fL: [-0.45, 0.88, 0.05], aR: [-0.5, 0.86, -0.05], fR: [0.45, 0.88, 0.05], jaw: 0.6, clavL: 0.3, clavR: 0.3 });
    C.GO = w({ hip: [0, -0.12, 0.08], hipR: [0.2, 0, 0], spine: [0.3, 0, 0], chest: [0.2, 0, 0], head: [-0.34, 0, 0], aL: [0.3, 0.5, 0.82], fL: [0.12, 0.42, 0.9], aR: [-0.3, 0.5, 0.82], fR: [-0.12, 0.42, 0.9], jaw: 0.8 });
    C.CATCH = w({ hip: [0, -0.12, -0.03], hipR: [-0.05, 0, 0], spine: [0.0, 0, 0], chest: [-0.05, 0, 0], head: [-0.2, 0, 0], aL: [0.4, 0.1, 0.9], fL: [-0.2, 0.55, 0.8], aR: [-0.4, 0.1, 0.9], fR: [0.2, 0.55, 0.8], jaw: 0.5 });
    // fouling the fire
    C.FOUL = su
      ? // (he stands with his feet apart, leaning back, his hips thrust at it and his hands at his cloth, his head back,
        // laughing: it has a long way to go)
        w({ hip: [0, -0.06, 0.08], hipR: [-0.32, 0, 0], spine: [-0.18, 0, 0], chest: [-0.12, 0, 0], neck: [-0.1, 0, 0], head: [-0.3, 0, 0], aL: [0.3, -0.78, 0.55], fL: [-0.5, -0.55, 0.67], aR: [-0.3, -0.78, 0.55], fR: [0.5, -0.55, 0.67], jaw: 0.75, ftL: [0.1, 0, 0], ftR: [-0.1, 0, 0] })
      : // (his throwing arm is back and high behind his head, his other arm out before him for balance, his weight on
        // his back foot)
        w({ hip: [0, -0.1, -0.06], hipR: [-0.1, -0.3, 0], spine: [-0.14, -0.3, 0], chest: [-0.1, -0.3, 0], head: [-0.1, 0.5, 0], aL: [0.5, 0.1, 0.85], fL: [0.3, 0.3, 0.9], aR: [-0.5, 0.55, -0.66], fR: [-0.15, 0.85, -0.5], jaw: 0.5, ftL: [0.02, 0, 0.14], ftR: [-0.02, 0, -0.12], clavR: 0.3 });
    // (and he comes over his front foot and lets go, high, his arm following through across him)
    C.FLING = w({ hip: [0, -0.16, 0.1], hipR: [0.2, 0.25, 0], spine: [0.3, 0.3, 0], chest: [0.2, 0.3, 0], head: [-0.3, -0.4, 0], aL: [0.6, -0.5, -0.2], fL: [0.5, -0.6, 0.4], aR: [-0.2, 0.5, 0.84], fR: [0.05, 0.4, 0.9], jaw: 0.9, ftL: [0.02, 0, 0.14], ftR: [-0.02, 0, -0.12] });
    // grief: on his knees, his arms flung up, his head back, howling; then his fists on the ground
    C.WAIL = w({ hip: [0, su ? -0.45 : -0.52, 0.02], hipR: [-0.2, 0, 0], spine: [-0.22, 0, 0], chest: [-0.24, 0, 0], neck: [-0.25, 0, 0], head: [-0.5, 0, 0], aL: [0.6, 0.75, 0.1], fL: [0.35, 0.92, 0.1], aR: [-0.6, 0.75, 0.1], fR: [-0.35, 0.92, 0.1], jaw: 1, clavL: 0.35, clavR: 0.35 });
    C.POUND = w({ hip: [0, su ? -0.45 : -0.52, 0.08], hipR: [0.45, 0, 0], spine: [0.6, 0, 0], chest: [0.4, 0, 0], head: [0.2, 0, 0], aL: [0.3, -0.75, 0.6], fL: [0.1, -0.85, 0.5], aR: [-0.3, -0.75, 0.6], fR: [-0.1, -0.85, 0.5], jaw: 0.7 });
    C.GRIEF = (u) =>
      seq(u, [
        [0, C.STAND],
        [0.12, C.WAIL, 1.6],
        [0.5, C.WAIL],
        [0.58, C.POUND, 2],
        [0.66, C.WAIL],
        [0.74, C.POUND, 2],
        [0.82, C.POUND],
        [1, C.ANGRY],
      ]);
    // (the catch taken: his arms give under it, down and in to his chest)
    C.TAKE = w({ hip: [0, -0.2, -0.02], hipR: [0.05, 0, 0], spine: [0.12, 0, 0], chest: [0.05, 0, 0], head: [-0.1, 0, 0], aL: [0.35, -0.5, 0.78], fL: [-0.35, 0.25, 0.9], aR: [-0.35, -0.5, 0.78], fR: [0.35, 0.25, 0.9], jaw: 0.7 });
    // The boulder goes round in eight beats, and each brother's part in it is one unbroken run of poses (he is never
    // put from one into another: he passes through everything between). `c` is where in the eight beats it is. Each
    // gives the pose and how much of him it has, which comes on and goes off slowly.
    //   the thrower   0 to 1 he stoops; 1 to 1.6 he has his hands under it; by 2.5 it is over his head; at 3 he
    //                 throws; by 4.2 he is dancing again
    //   the catcher   from 3.4 his arms come up for it; at 4.5 it lands in them and they give; by 5.3 it is over his
    //                 head; at 5.7 he heaves it away; by 6.8 he is dancing again
    // (before he throws he rocks back under it; after, his arms carry on down and his body after them)
    C.WIND = w({ hip: [0, -0.1, -0.08], hipR: [-0.2, 0, 0], spine: [-0.24, 0, 0], chest: [-0.2, 0, 0], head: [-0.1, 0, 0], aL: [0.45, 0.8, -0.38], fL: [-0.4, 0.75, -0.5], aR: [-0.45, 0.8, -0.38], fR: [0.4, 0.75, -0.5], jaw: 0.4, clavL: 0.35, clavR: 0.35, ftL: [0.04, 0, -0.06], ftR: [-0.04, 0, 0.08] });
    C.FOLLOW = w({ hip: [0, -0.22, 0.1], hipR: [0.3, 0, 0], spine: [0.5, 0, 0], chest: [0.3, 0, 0], head: [-0.32, 0, 0], aL: [0.3, -0.5, 0.8], fL: [0.15, -0.75, 0.62], aR: [-0.3, -0.5, 0.8], fR: [-0.15, -0.75, 0.62], jaw: 0.9, ftL: [0.04, 0, -0.06], ftR: [-0.04, 0, 0.1] });
    C.THROWER = (c) => [
      seq(c, [
        [0, C.STAND],
        [1.0, C.SCOOP],
        [1.5, C.SCOOP],
        [2.35, C.HOLD],
        [2.75, C.WIND],
        [3.3, C.GO],
        [3.75, C.FOLLOW],
        [4.6, C.STAND],
      ]),
      ss(0, 0.8, c) * ss(4.6, 3.8, c),
    ];
    C.CATCHER = (c) => [
      seq(c, [
        [3.4, C.STAND],
        [4.3, C.CATCH],
        [4.8, C.TAKE],
        [5.35, C.HOLD],
        [5.7, C.WIND],
        [6.25, C.GO],
        [6.65, C.FOLLOW],
        [7.4, C.STAND],
      ]),
      ss(3.4, 4.1, c) * ss(7.4, 6.7, c),
    ];
    // The slap, at the end of a charge: his open hand goes back behind him as he turns away from it, and comes round
    // and down across whoever is there, his whole body turning into it
    C.SLAP0 = w({ hip: [0, -0.2, -0.02], hipR: [0.1, -0.32, 0], spine: [0.16, -0.36, 0], chest: [0.06, -0.4, 0], head: [-0.3, 0.6, 0], aR: [-0.8, 0.25, -0.52], fR: [-0.6, 0.55, -0.58], aL: [0.5, -0.35, 0.8], fL: [0.2, 0.2, 0.96], jaw: 0.4, clavR: 0.3 });
    C.SLAP1 = w({ hip: [0, -0.3, 0.1], hipR: [0.2, 0.3, 0], spine: [0.36, 0.34, 0], chest: [0.22, 0.42, 0], head: [-0.42, -0.5, 0], aR: [0.32, -0.55, 0.77], fR: [0.72, -0.5, 0.48], aL: [0.7, -0.5, -0.4], fL: [0.6, -0.7, 0.2], jaw: 0.9 });
    C.SLAP = (u) =>
      seq(u, [
        [0, C.ANGRY],
        [0.34, C.SLAP0],
        [0.42, C.SLAP0],
        [0.58, C.SLAP1, 1.5],
        [0.72, C.SLAP1],
        [1, C.ANGRY],
      ]);
    C.TOSS = (u) =>
      seq(u, [
        [0, C.HOLD],
        [0.45, C.HOLD],
        [0.7, C.GO, 1.8],
        [1, C.STAND],
      ]);
  }
  const ACTS = { grief: ['GRIEF', 5.2, 0.58], toss: ['TOSS', 0.8, 0.6], slap: ['SLAP', 1.3, 0.53] };
  // ----- the dance. A dance is poses struck on the beat: each is held for a moment and then he goes quickly to the
  // next, arriving as the drum sounds. (What makes that look like a body and not a machine is done further on: every
  // part of him follows where it is told to be on a spring of its own, his hips first and his hands last, so nothing
  // starts or stops all at once; and a foot that is on the ground stays where it is on the ground.)
  // the same pose the other way round
  const mirror = (a) => {
      const o = {};
      for (const k in a) {
        const v = a[k],
          k2 = k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') && k !== 'hipR' ? k.slice(0, -1) + 'L' : k;
        o[k2] = typeof v === 'number' ? v : k === 'hip' || k[0] === 'a' || k[0] === 'f' ? [-v[0], v[1], v[2]] : [v[0], -v[1], -v[2]];
      }
      return o;
    },
    // a round of the dance: [beat, the pose struck on it, the pose passed through half a beat before it (or none)].
    // Each pose is reached on its beat and held until three tenths of a beat after
    round = (list, n) => {
      const keys = [];
      for (const [bt, P0, pre] of list) {
        if (pre) keys.push([bt - 0.48, pre]);
        keys.push([bt, P0], [bt + 0.3, P0]);
      }
      keys.sort((x, y) => x[0] - y[0]);
      // (it comes round: the round before it and the round after are laid either side of it, so that there is no moment
      // at the seam that belongs to neither. Without them the last half beat of every round was held in one pose, and
      // then jumped)
      const all = [...keys.map((k) => [k[0] - n, k[1]]), ...keys, ...keys.map((k) => [k[0] + n, k[1]])];
      return (b) => seq((((b % n) + n) % n), all);
    },
    near1 = (b, n, at, w) => bell(((((b - at) % n) + n * 1.5) % n) - n / 2, w);
  {
    // Subahu's is a war dance, low and wide. He stamps: the foot comes up with the fist on that side, and both come
    // down together, all his weight after them. Between stamps he straightens and beats his belly with both hands.
    // Twice he stamps right and left one after the other, and then throws his arms and his head up and laughs.
    const w = (o) => Object.assign({}, SU.STAND, o),
      UP = w({ hip: [0.1, -0.13, 0], hipR: [0.02, 0.1, -0.12], spine: [0.08, 0.0, 0.14], chest: [0.02, 0.12, 0.08], head: [-0.22, -0.25, -0.1], ftR: [-0.17, 0.36, 0.08], fpR: 0.35, ftL: [0.1, 0, 0], aR: [-0.7, 0.55, 0.2], fR: [-0.2, 0.95, 0.15], aL: [0.82, -0.48, 0.1], fL: [0.75, -0.2, 0.55], jaw: 0.45, clavR: 0.3 }),
      DN = w({ hip: [-0.07, -0.27, 0.02], hipR: [0.1, -0.08, 0.1], spine: [0.24, 0, -0.12], chest: [0.14, -0.14, -0.06], head: [-0.34, 0.2, 0.08], ftR: [-0.17, 0, 0.05], ftL: [0.1, 0, 0], aR: [-0.62, -0.6, 0.5], fR: [-0.3, -0.55, 0.78], aL: [0.78, 0.3, 0.1], fL: [0.3, 0.9, 0.2], jaw: 0.85, clavL: 0.2 }),
      SLAP = w({ hip: [0, -0.16, 0], hipR: [-0.04, 0, 0], spine: [0.04, 0, 0], chest: [-0.02, 0, 0], head: [-0.12, 0, 0], ftR: [-0.1, 0, 0], ftL: [0.1, 0, 0], aL: [0.46, -0.6, 0.66], fL: [-0.6, -0.25, 0.76], aR: [-0.46, -0.6, 0.66], fR: [0.6, -0.25, 0.76], jaw: 0.55 }),
      OPEN = w({ hip: [0, -0.2, 0], spine: [0.1, 0, 0], chest: [0.04, 0, 0], head: [-0.2, 0, 0], ftR: [-0.1, 0, 0], ftL: [0.1, 0, 0], aL: [0.9, -0.3, 0.25], fL: [0.55, 0.45, 0.7], aR: [-0.9, -0.3, 0.25], fR: [-0.55, 0.45, 0.7], jaw: 0.4 }),
      HIGH = w({ hip: [0, -0.1, -0.02], hipR: [-0.1, 0, 0], spine: [-0.12, 0, 0], chest: [-0.16, 0, 0], neck: [-0.1, 0, 0], head: [-0.36, 0, 0], ftR: [-0.1, 0, 0], ftL: [0.1, 0, 0], aL: [0.62, 0.7, 0.1], fL: [0.25, 0.95, 0.15], aR: [-0.62, 0.7, 0.1], fR: [-0.25, 0.95, 0.15], jaw: 1, clavL: 0.3, clavR: 0.3 }),
      at = round(
        [
          [0, DN, UP],
          [1, SLAP, OPEN],
          [2, mirror(DN), mirror(UP)],
          [3, SLAP, OPEN],
          [4, DN, UP],
          [5, mirror(DN), mirror(UP)],
          [6, HIGH, OPEN],
          [7, SLAP],
        ],
        8,
      );
    SU.dance = (b) => {
      const p = at(b + 0.14);
      // (a bounce in his knees on every beat, under whatever else he is doing)
      p.hip = [p.hip[0], p.hip[1] - 0.03 * (0.5 + 0.5 * Math.cos(6.2832 * b)), p.hip[2]];
      p.slap = Math.max(near1(b, 8, 1, 0.16), near1(b, 8, 3, 0.16), near1(b, 8, 7, 0.16));
      p.stamp = Math.max(near1(b, 8, 0, 0.1), near1(b, 8, 2, 0.1), near1(b, 8, 4, 0.1), near1(b, 8, 5, 0.1));
      return p;
    };
  }
  {
    // Maricha's is all spring. He leaps from one foot to the other, the free knee high and one arm curved over his
    // head; he lands low. Once in the round he coils down into himself and comes up out of it spinning, right round in
    // the air; and once he stands up to his full height, throws his head and his antlers back, and crows.
    const w = (o) => Object.assign({}, MA.STAND, o),
      LEAP = w({ hop: 0.24, hip: [0, 0.03, 0], hipR: [-0.05, 0, 0], spine: [-0.1, 0, 0.1], chest: [-0.16, 0.16, 0.05], head: [0.02, -0.12, 0], ftR: [-0.02, 0.42, 0.22], fpR: 0.7, ftL: [0.02, 0.1, -0.2], fpL: 0.5, aL: [0.6, 0.7, 0.2], fL: [-0.1, 0.95, 0.25], aR: [-0.95, 0.0, 0.1], fR: [-0.8, 0.2, 0.5], jaw: 0.6, clavL: 0.3 }),
      LAND = w({ hip: [0.03, -0.24, 0], hipR: [0.14, 0, 0], spine: [0.26, 0, -0.08], chest: [0.1, -0.1, 0], head: [-0.26, 0, 0], ftR: [-0.07, 0, 0.1], ftL: [0.06, 0, -0.08], aL: [0.8, -0.1, 0.3], fL: [0.45, 0.35, 0.75], aR: [-0.85, -0.35, 0.15], fR: [-0.7, -0.1, 0.6], jaw: 0.3 }),
      COIL = w({ hip: [0, -0.36, 0.02], hipR: [0.2, 0.2, 0], spine: [0.4, 0.2, 0], chest: [0.2, 0.35, 0], head: [-0.4, -0.3, 0], ftR: [-0.06, 0, 0], ftL: [0.06, 0, 0], aL: [0.3, -0.5, 0.8], fL: [-0.7, -0.1, 0.7], aR: [-0.5, -0.6, 0.6], fR: [0.5, -0.3, 0.8], jaw: 0.2 }),
      SPIN = w({ hop: 0.34, hip: [0, 0.04, 0], hipR: [-0.06, 0, 0], spine: [-0.1, 0, 0], chest: [-0.14, 0, 0], head: [0.0, 0, 0], ftR: [-0.03, 0.22, 0.05], fpR: 0.6, ftL: [0.03, 0.3, 0.1], fpL: 0.6, aL: [0.8, 0.3, 0.2], fL: [0.3, 0.85, 0.3], aR: [-0.8, 0.3, 0.2], fR: [-0.3, 0.85, 0.3], jaw: 0.7 }),
      CROW = w({ hip: [0, -0.03, -0.02], hipR: [-0.1, 0, 0], spine: [-0.16, 0, 0], chest: [-0.2, 0, 0], neck: [-0.15, 0, 0], head: [-0.42, 0, 0], ftR: [-0.05, 0, 0], ftL: [0.05, 0, 0], aL: [0.86, -0.42, -0.05], fL: [0.9, -0.15, 0.35], aR: [-0.86, -0.42, -0.05], fR: [-0.9, -0.15, 0.35], jaw: 1 }),
      HOPUP = w({ hop: 0.12, hip: [0, 0, 0], ftR: [-0.04, 0.12, 0.04], ftL: [0.04, 0.12, 0.04], fpR: 0.4, fpL: 0.4, spine: [0.0, 0, 0], aL: [0.7, -0.5, 0.2], fL: [0.6, -0.2, 0.6], aR: [-0.7, -0.5, 0.2], fR: [-0.6, -0.2, 0.6], jaw: 0.5 }),
      at = round(
        [
          [0, LAND, LEAP],
          [1, mirror(LAND), mirror(LEAP)],
          [2, COIL],
          [3, LAND, SPIN],
          [4, mirror(LAND), mirror(LEAP)],
          [5, LAND, LEAP],
          [6, CROW],
          [7, mirror(LAND), HOPUP],
        ],
        8,
      );
    MA.dance = (b) => {
      const p = at(b + 0.14),
        b8 = (((b + 0.14) % 8) + 8) % 8;
      // (the turn in the air, out of the coil)
      // (a turn and a half of a beat over it: quicker, and his arms were a blur)
      p.yaw = 6.2832 * ss(1.75, 3.15, b8);
      p.land = b - Math.floor(b);
      p.slap = 0;
      return p;
    };
  }
  // (how stiff each part's spring is, and how soon it settles: a turn-rate, and a damping where 1 never overshoots)
  // ----- the dance, as it shows in his body. It is made as he goes (see the pair, further on, for what he does next
  // and where it takes him): nothing here is a figure. Under everything he sways, slowly and not quite regularly, as a
  // drunk man does standing still: his hips out to one side and his trunk leaning after them, his head lolling a beat
  // behind, his knees soft and giving on the beat, his arms hanging loose and swinging. On that is laid whatever he
  // is doing: his arms go up, or out; he leans the way he is lurching; a foot comes up to stamp; he tips back on his
  // heels with his arms going round.
  const drunk = (C) => (b, tk) => {
    const su = C === SU,
      p = blend(C.STAND, C.STAND, 0),
      z = tk.dz || { mv: 'sway', t: 0, dur: 1, dir: V3(0, 0, 1), seed: 1, side: 1 },
      t = tk.t,
      sd = z.seed,
      n = (f, ph) => Math.sin(t * f + ph + sd) * 0.6 + Math.sin(t * f * 1.73 + ph * 2.1 + sd * 1.3) * 0.4,
      s = cl(z.t / z.dur),
      env = ss(0, 0.22, s) * ss(1, 0.8, s),
      bob = 0.5 - 0.5 * Math.cos(6.2832 * b),
      sw = n(0.95, 0),
      sw2 = n(0.67, 4),
      // (the way he is going, as he himself would say it)
      cy = Math.cos(tk.g.rotation.y),
      sy = Math.sin(tk.g.rotation.y),
      lx = z.dir.x * cy - z.dir.z * sy,
      lz = z.dir.x * sy + z.dir.z * cy;
    let up = 0.12 + 0.1 * n(0.4, 2),
      out = 0.15,
      leanX = 0,
      leanZ = 0,
      mill = 0,
      drum = 0,
      back = 0,
      liftL = 0,
      liftR = 0;
    if (z.mv === 'sway') {
      up = 0.75 * env + 0.1;
      back = 0.5 * env;
    } else if (z.mv === 'stagger') {
      const k = Math.pow(Math.sin(Math.PI * s), 2);
      leanX = 0.3 * lx * k;
      leanZ = 0.3 * lz * k;
      out = 0.8 * env;
    } else if (z.mv === 'stomp') {
      // (a foot up as the beat comes, and down on it; then the other)
      const q = (z.t / (60 / BPM)) % 2,
        a = bell(q - 0.55, 0.42),
        c = bell(q - 1.55, 0.42);
      liftR = z.side > 0 ? a : c;
      liftL = z.side > 0 ? c : a;
      up = 0.85 * env;
      leanX = 0.12 * (liftL - liftR);
    } else if (z.mv === 'turn') {
      out = 1.0 * env;
      up = 0.25 * env;
      leanX = 0.14 * z.side * env;
    } else if (z.mv === 'reel') {
      // (back on his heels, his arms going round; and then forward to save himself)
      const k = Math.sin(2 * Math.PI * s);
      leanZ = -0.42 * Math.max(0, k) + 0.3 * Math.max(0, -k);
      mill = ss(0.05, 0.25, s) * ss(0.75, 0.5, s);
      out = 0.4;
    } else if (z.mv === 'drum') {
      drum = env;
      back = 0.25 * env;
    } else if (z.mv === 'leap') {
      p.hop = 0.2 * Math.sin(Math.PI * s);
      liftR = z.side > 0 ? Math.sin(Math.PI * s) : 0;
      liftL = z.side > 0 ? 0 : Math.sin(Math.PI * s);
      up = 0.6 * env;
      out = 0.5 * env;
      leanX = 0.15 * lx;
      leanZ = 0.15 * lz;
    }
    // his trunk
    p.hip[0] += 0.07 * sw + 0.5 * leanX * 0.2;
    p.hip[1] += -0.06 - 0.04 * bob - 0.05 * Math.abs(leanZ);
    p.hip[2] += 0.12 * leanZ;
    p.hipR[2] += -0.1 * sw - 0.3 * leanX;
    p.hipR[0] += 0.3 * leanZ - 0.1 * back;
    p.hipR[1] += 0.1 * n(0.5, 6);
    p.spine[2] += 0.18 * sw - 0.5 * leanX;
    p.spine[0] += 0.08 * sw2 + 0.6 * leanZ - 0.16 * back;
    p.spine[1] += 0.12 * n(0.6, 8);
    p.chest[2] += 0.1 * sw - 0.3 * leanX;
    p.chest[0] += 0.4 * leanZ - 0.16 * back;
    p.neck[2] += -0.08 * sw;
    // (his head a beat behind the rest of him, and never quite upright)
    p.head[2] += -0.16 * n(0.95, -0.9) + 0.14 * n(1.4, 3) + 0.2 * leanX;
    p.head[0] += 0.12 * n(1.1, 7) - 0.3 * back - 0.3 * leanZ;
    p.head[1] += 0.28 * n(0.5, 9);
    p.jaw = 0.3 + 0.35 * Math.max(0, n(2.3, 1)) + 0.3 * back;
    // his arms: hanging and swinging; or up; or out; or going round; or at his belly
    const mk = (sg) => {
      const nn = n(0.8, sg * 2.2),
        n2 = n(1.15, sg * 3.4 + 1),
        A = C.STAND[sg > 0 ? 'aL' : 'aR'],
        Fo = C.STAND[sg > 0 ? 'fL' : 'fR'],
        hangA = [A[0] + 0.1 * nn, A[1], A[2] + 0.28 * n2 - 0.2 * leanZ],
        hangF = [Fo[0] + 0.1 * n2, Fo[1], Fo[2] + 0.3 * nn],
        upA = [sg * (0.5 + 0.2 * nn), 0.75, 0.15 + 0.25 * n2],
        upF = [sg * (0.15 + 0.4 * n2), 0.95, 0.2 + 0.3 * nn],
        outA = [sg * 0.95, 0.05 + 0.25 * nn - sg * 0.5 * leanX, 0.1 + 0.2 * n2],
        outF = [sg * 0.85, 0.2 + 0.35 * n2, 0.3 + 0.2 * nn],
        ph = t * 7 + (sg > 0 ? 0 : Math.PI),
        milA = [sg * 0.55, Math.sin(ph) * 0.8, Math.cos(ph) * 0.8],
        milF = [sg * 0.4, Math.sin(ph - 0.5), Math.cos(ph - 0.5)],
        hit = Math.max(0, Math.sin(6.2832 * (b / 1) + (sg > 0 ? 0 : Math.PI))),
        drA = [sg * 0.48, -0.55 + 0.25 * hit, 0.64],
        drF = [-sg * (0.5 + 0.15 * hit), -0.25 + 0.5 * hit, 0.8],
        a = [0, 0, 0],
        f = [0, 0, 0],
        wu = Math.min(1, up),
        wo = Math.min(1, out) * (1 - wu);
      for (let i = 0; i < 3; i++) {
        let av = hangA[i] + (upA[i] - hangA[i]) * wu + (outA[i] - hangA[i]) * wo,
          fv = hangF[i] + (upF[i] - hangF[i]) * wu + (outF[i] - hangF[i]) * wo;
        av += (milA[i] - av) * mill;
        fv += (milF[i] - fv) * mill;
        av += (drA[i] - av) * drum;
        fv += (drF[i] - fv) * drum;
        a[i] = av;
        f[i] = fv;
      }
      return [a, f];
    };
    [p.aL, p.fL] = mk(1);
    [p.aR, p.fR] = mk(-1);
    p.clavL = p.clavR = 0.25 * up;
    // his feet
    p.ftR = [-0.06 - 0.08 * liftR, 0.3 * liftR, 0.08 * liftR];
    p.ftL = [0.06 + 0.08 * liftL, 0.3 * liftL, 0.08 * liftL];
    p.fpR = 0.4 * liftR;
    p.fpL = 0.4 * liftL;
    // (what of it is heard: a foot coming down, a hand on his belly)
    p.stamp = z.mv === 'stomp' || z.mv === 'leap' ? Math.max(liftL, liftR) : 0;
    p.slap = drum > 0.6 ? Math.max(0, 1 - Math.abs(Math.sin(6.2832 * b)) * 3) : 0;
    p.land = z.mv === 'leap' ? s : 0.5;
    return p;
  };
  SU.dance = drunk(SU);
  MA.dance = drunk(MA);
  const SPRING = [
    ['hip', 19, 0.85],
    ['hipR', 17, 0.85],
    ['spine', 15, 0.8],
    ['chest', 14, 0.8],
    ['neck', 13, 0.8],
    ['head', 11, 0.72],
    ['clavL', 14, 0.8],
    ['clavR', 14, 0.8],
    ['aL', 14, 0.74],
    ['aR', 14, 0.74],
    ['fL', 11.5, 0.68],
    ['fR', 11.5, 0.68],
    ['jaw', 22, 0.8],
    ['ftL', 30, 0.95],
    ['ftR', 30, 0.95],
    ['fpL', 26, 0.9],
    ['fpR', 26, 0.9],
  ];
  const EMBER = new THREE.Color(0xff5a14),
    WHITE = new THREE.Color(0xfaf6ee);
  const qH = Q(),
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
    lkW = V3(),
    lkP = V3(),
    eu = (q, a) => q.setFromEuler(EU.set(a[0], a[1], a[2]));
  // How a limb is turned to point a given way. The plain answer (the least turn that takes it from how it lies at rest to
  // that way) has one direction it cannot do: the one exactly opposite its rest. Near that, the least turn may be about
  // any axis at all, and from one frame to the next it chose differently, so the forearm and hand spun through half a
  // turn and back. An arm lies at rest out and down; held up and in over his head, as it is with a boulder, it is at
  // just that direction. So the turn is carried on from the frame before by whatever small turn takes the old way to
  // the new: that has no bad direction. (Left to itself that would slowly wind the limb up, so away from the bad
  // direction it is eased back toward the plain answer, a little each frame.)
  const aqT = Q(),
    aqV = V3(),
    aim = (tk, key, rest, dir, out) => {
      const A = tk.aq || (tk.aq = {});
      let st = A[key];
      if (!st) st = A[key] = { q: Q().setFromUnitVectors(rest, dir), d: dir.clone() };
      else {
        st.q.premultiply(aqT.setFromUnitVectors(st.d, dir));
        st.q.premultiply(aqT.setFromUnitVectors(aqV.copy(rest).applyQuaternion(st.q).normalize(), dir)).normalize();
        st.d.copy(dir);
        if (rest.dot(dir) > -0.45) {
          aqT.setFromUnitVectors(rest, dir);
          if (aqT.dot(st.q) < 0) aqT.set(-aqT.x, -aqT.y, -aqT.z, -aqT.w);
          st.q.slerp(aqT, 0.04);
        }
      }
      return out.copy(st.q);
    };
  function pose(tk, dt) {
    const C = tk.C,
      K = C.K,
      G = C.gait,
      su = C === SU,
      B = tk.rig.bone,
      W = tk.wW,
      ph = tk.ph,
      beta = G.beta,
      ST = tk.stride || G.stride,
      run = tk.run || 0,
      c1 = Math.cos(6.2832 * (ph - beta / 2)),
      co1 = Math.cos(6.2832 * ph),
      bob = Math.cos(12.5664 * (ph - beta / 2)),
      t = tk.t,
      br = Math.sin(t * (su ? 1.4 : 1.9)),
      idle = (1 - W) * (1 - tk.danceW),
      ang = tk.anger;
    let p = blend(C.STAND, C.STAND, 0);
    p.slap = 0;
    // (breathing; his weight shifting; his head turning)
    p.chest[0] -= br * 0.025;
    p.clavL = p.clavR = br * 0.05;
    p.hip[0] += Math.sin(t * 0.5) * 0.03 * idle;
    p.hipR[2] += Math.sin(t * 0.5) * 0.03 * idle;
    p.spine[2] -= Math.sin(t * 0.5) * 0.03 * idle;
    p.head[1] += (Math.sin(t * 0.37) * 0.3 + Math.sin(t * 0.9 + 1) * 0.1) * idle * (1 - ang);
    p.jaw += 0.03 * br + 0.03;
    // (walking)
    p.hip[0] += G.sway * c1 * W;
    p.hip[1] += (-0.025 + G.bob * bob) * W;
    p.hipR[2] += -G.roll * c1 * W;
    p.hipR[1] += -0.12 * co1 * W;
    p.spine[0] += 0.05 * W;
    p.spine[2] += G.roll * 1.3 * c1 * W;
    p.spine[1] += 0.1 * co1 * W;
    p.chest[1] += 0.14 * co1 * W;
    p.head[1] -= 0.1 * co1 * W;
    p.head[2] -= G.roll * 0.7 * c1 * W;
    p.aL[2] += -G.arm * co1 * W;
    p.fL[2] += (-G.arm * co1 + 0.1) * W;
    p.aR[2] += G.arm * co1 * W;
    p.fR[2] += (G.arm * co1 + 0.1) * W;
    // (running at someone: Subahu with his head down like a bull; Maricha in bounds, his antlers lowered before him)
    p.spine[0] += (su ? 0.34 : 0.3) * run;
    p.chest[0] += 0.14 * run;
    p.head[0] += (su ? -0.2 : 0.28) * run;
    p.jaw += 0.4 * run;
    p.hop += (su ? 0 : 0.14) * run * Math.abs(Math.sin(6.2832 * ph));
    if (run > 0.01) for (const k of ARMS) p[k][2] -= (k[0] === 'a' ? 0.5 : 0.75) * run;
    p.spine[0] -= 0.1 * tk.fw;
    p.head[0] -= 0.16 * tk.fw;
    const lay = (a, w, wt) => {
      for (const k of ADD3) for (let i = 0; i < 3; i++) p[k][i] += (a[k][i] - C.STAND[k][i]) * wt;
      for (const k of ADD1) p[k] += (a[k] - C.STAND[k]) * wt;
      for (const k of ARMS) for (let i = 0; i < 3; i++) p[k][i] = p[k][i] + (a[k][i] - p[k][i]) * w;
      p.jaw = Math.max(p.jaw, a.jaw * wt);
    };
    // ----- angry, he stands differently; and he cannot keep still
    if (ang > 0.002 && !tk.dancing) {
      const w = ang * (1 - run) * (1 - W * 0.6);
      lay(C.ANGRY, w, w);
      const q = Math.sin(t * 39) * 0.012 * ang;
      p.head[2] += q * 1.5;
      p.chest[2] += q;
      const st = Math.sin(t * (su ? 5 : 7));
      p.ftR[1] += Math.max(0, st) * 0.08 * w * (1 - W);
      p.ftL[1] += Math.max(0, -st) * 0.08 * w * (1 - W);
    }
    // ----- dancing
    let dn = null;
    if (tk.danceW > 0.002) {
      dn = C.dance(tk.beat, tk);
      // (while he has the boulder to see to, his dancing is mostly in his legs)
      const dw = tk.danceW * (1 - 0.94 * (tk.trackW || 0));
      lay(dn, dw, dw);
      p.slap = (dn.slap || 0) * (dw > 0.6 ? 1 : 0);
    }
    // ----- carrying something (the boulder): his body goes where it has to for his hands to be on it. Low before him,
    // he bends at hip and knee and goes down to it; back over his head, he arches under it; far out in front, he goes
    // forward after it
    tk.trackW = (tk.trackW || 0) + ((tk.carryOn ? tk.carryK : 0) - (tk.trackW || 0)) * Math.min(1, dt * 7);
    if (tk.trackW > 0.002 && tk.carryX) {
      const r = tk.rig.group.worldToLocal(lkW.copy(tk.carryX)),
        sY = K.m.shY,
        low = ss(sY - 0.35, sY - 1.2, r.y),
        back = cl((0.2 - r.z) / 0.5),
        fwd = cl((r.z - 0.72) / 0.45) * (1 - low),
        w = tk.trackW;
      // (after something far out in front he goes forward from the hips and knees, and keeps his head back out of it)
      p.hip[1] += (-0.3 * low - 0.04 * back - 0.16 * fwd) * w;
      p.hip[2] += (0.1 * low - 0.08 * back + 0.14 * fwd) * w;
      p.hipR[0] += (0.42 * low - 0.18 * back + 0.14 * fwd) * w;
      p.spine[0] += (0.48 * low - 0.3 * back + 0.1 * fwd) * w;
      p.chest[0] += (0.3 * low - 0.26 * back + 0.04 * fwd) * w;
      p.neck[0] += -0.14 * fwd * w;
      p.head[0] += (-0.5 * low + 0.16 * back - 0.2 * fwd) * w;
      p.jaw = Math.max(p.jaw, 0.55 * w);
      // (his feet apart and one a little behind the other, to throw from)
      p.ftL[2] -= 0.07 * w;
      p.ftR[2] += 0.09 * w;
      p.ftL[0] += 0.04 * w;
      p.ftR[0] -= 0.04 * w;
    }
    // ----- whatever he is doing over that
    let hit = false,
      began = null;
    if (tk.act) {
      const A = ACTS[tk.act.k],
        u0 = tk.act.u;
      if (tk.act.fresh) {
        tk.act.fresh = false;
        began = tk.act.k;
      }
      tk.act.u += (dt / A[1]) * (tk.act.rate || 1);
      const u = Math.min(1, tk.act.u),
        a = C[A[0]](u),
        w = ss(0, 0.1, u) * (tk.act.k === 'grief' ? 1 : ss(1, 0.88, u));
      lay(a, w, w);
      if (tk.act.k === 'grief' && u > 0.12 && u < 0.5) {
        const q = Math.sin(t * 43) * 0.014;
        p.head[2] += q * 1.5;
        p.chest[2] += q;
        p.jaw += Math.sin(t * 29) * 0.05;
      }
      hit = (u0 < A[2] && u >= A[2]) || (tk.act.k === 'grief' && u0 < 0.74 && u >= 0.74);
      if (tk.act.u >= 1) tk.act = null;
    }
    if (tk.over && tk.overW > 0.002) lay(tk.over, tk.overW, tk.overW);
    if (tk.over2 && tk.over2W > 0.002) lay(tk.over2, tk.over2W, tk.over2W);
    // ----- every part of him follows where it has been told to be on a spring of its own: stiff in the hips, softer
    // up the trunk, softest in the forearms and the head. So his hips go first and his hands arrive last; nothing in
    // him starts or stops at once; and what moves fast goes a little past and comes back.
    if (dt > 0 && !tk.snap) {
      const SM = tk.sm || (tk.sm = {}),
        n = Math.max(1, Math.ceil(dt / 0.012)),
        h = dt / n;
      for (const [k, om, ze] of SPRING) {
        const tg = p[k],
          arr = typeof tg !== 'number',
          st = SM[k] || (SM[k] = arr ? { x: tg.slice(), v: [0, 0, 0] } : { x: [tg], v: [0] }),
          m3 = arr ? 3 : 1;
        for (let i = 0; i < m3; i++) {
          const g0 = arr ? tg[i] : tg;
          let x = st.x[i],
            v = st.v[i];
          for (let q = 0; q < n; q++) {
            v += (om * om * (g0 - x) - 2 * ze * om * v) * h;
            x += v * h;
          }
          st.x[i] = x;
          st.v[i] = v;
        }
        p[k] = arr ? st.x.slice() : st.x[0];
      }
    } else {
      tk.sm = null;
      tk.aq = null;
      tk.snap = false;
    }
    // (an arm that is raised takes the shoulder up with it: the collar bone does part of the turning, so that the upper
    // arm has less of it to do, and the joint is not wrung thin)
    {
      const ik = tk.ikW || 0,
        hi = tk.carryX && ik > 0.01 ? ss(K.m.shY - 0.15, K.m.shY + 0.45, tk.rig.group.worldToLocal(lkW.copy(tk.carryX)).y) * ik : 0;
      for (const c of ['L', 'R']) {
        const a = p['a' + c],
          up = Math.max(0, a[1] / (Math.hypot(a[0], a[1], a[2]) || 1));
        p['clav' + c] += 0.5 * up * (1 - ik) + 0.55 * hi;
      }
    }
    // ----- his trunk
    B.hips.position.set(p.hip[0], K.m.hip + p.hip[1], p.hip[2]);
    eu(B.hips.quaternion, p.hipR);
    eu(B.spine.quaternion, p.spine);
    eu(B.chest.quaternion, p.chest);
    eu(B.neck.quaternion, p.neck);
    eu(B.head.quaternion, p.head);
    eu(B.clavL.quaternion, [0, 0, p.clavL]);
    eu(B.clavR.quaternion, [0, 0, -p.clavR]);
    tk.jaw.rotation.x = p.jaw * 0.6;
    tk.bellyV += (-tk.belly * 90 - tk.bellyV * 8) * dt;
    tk.belly += tk.bellyV * dt;
    B.belly.position.y = cl(tk.belly, -0.06, 0.06);
    B.belly.scale.set(1 - tk.belly * 1.6, 1, 1 - tk.belly * 1.6);
    tk.rig.group.rotation.y = p.yaw;
    tk.rig.group.position.y = p.hop * C.S;
    tk.g.updateMatrixWorld(true);
    qH.copy(B.hips.quaternion);
    qS.copy(qH).multiply(B.spine.quaternion);
    qC.copy(qS).multiply(B.chest.quaternion);
    for (const c of ['L', 'R']) {
      qCl.copy(qC).multiply(B['clav' + c].quaternion);
      vA.set(...p['a' + c])
        .normalize()
        .applyQuaternion(qC);
      vB.set(...p['f' + c])
        .normalize()
        .applyQuaternion(qC);
      aim(tk, 'a' + c, K.restA[c], vA, qA);
      aim(tk, 'f' + c, K.restA[c], vB, qF);
      B['arm' + c].quaternion.copy(qI.copy(qCl).invert()).multiply(qA);
      B['fore' + c].quaternion.copy(qI.copy(qA).invert()).multiply(qF);
      B['hand' + c].quaternion.setFromEuler(EU.set(0, 0, (c === 'L' ? 1 : -1) * (0.2 + 0.5 * ang)));
    }
    // ----- carrying: his hands are put on what he carries, one each side of it, and each arm bent to reach (the elbow
    // out and down). How much of this there is comes and goes quickly, so that his arms go to it and come away from it
    // and are never simply there
    tk.ikW = (tk.ikW || 0) + ((tk.carryOn ? tk.carryK : 0) - (tk.ikW || 0)) * Math.min(1, dt * 11);
    if (tk.ikW <= 0.004 && tk.aq) tk.aq.iaL = tk.aq.iaR = tk.aq.ifL = tk.aq.ifR = null;
    if (tk.ikW > 0.004 && tk.carryX) {
      const grp = tk.rig.group,
        r = grp.worldToLocal(lkW.copy(tk.carryX)),
        l1 = K.m.up,
        l2 = K.m.fo + 0.13,
        hw = 0.33 / (C.S / 2.3);
      for (const c of ['L', 'R']) {
        const sg = c === 'L' ? 1 : -1;
        qCl.copy(qC).multiply(B['clav' + c].quaternion);
        grp.worldToLocal(B['arm' + c].getWorldPosition(vH));
        vD.set(r.x + sg * hw, r.y - 0.06, r.z);
        vN.subVectors(vD, vH);
        let d = vN.length();
        const mx = l1 + l2 - 0.004;
        if (d > mx) d = mx;
        vN.normalize();
        const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
          h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
        vC.set(sg * 0.85, -0.5, -0.3);
        vC.addScaledVector(vN, -vC.dot(vN)).normalize();
        vK.copy(vH).addScaledVector(vN, a).addScaledVector(vC, h);
        aim(tk, 'ia' + c, K.restA[c], vA.subVectors(vK, vH).normalize(), qA);
        aim(tk, 'if' + c, K.restA[c], vB.copy(vH).addScaledVector(vN, d).sub(vK).normalize(), qF);
        B['arm' + c].quaternion.slerp(qT.copy(qI.copy(qCl).invert()).multiply(qA), tk.ikW);
        B['fore' + c].quaternion.slerp(qT.copy(qI.copy(qA).invert()).multiply(qF), tk.ikW);
      }
    }
    // ----- his legs: each foot has its place, and the leg bends to it
    let fell = 0;
    for (const c of ['L', 'R']) {
      const sg = c === 'L' ? 1 : -1,
        u = (((ph + (c === 'L' ? 0 : 0.5)) % 1) + 1) % 1,
        ft = p['ft' + c];
      let fz, fy, pitch;
      if (u < beta) {
        const q = u / beta;
        fz = ST * (0.5 - q);
        fy = 0;
        pitch = -0.3 * ss(0.14, 0, q) + 0.55 * ss(0.72, 1, q);
      } else {
        const q = (u - beta) / (1 - beta),
          e = q * q * (3 - 2 * q);
        fz = ST * (-0.5 + e);
        fy = G.lift * Math.sin(Math.PI * Math.pow(q, 0.8));
        pitch = 0.55 * (1 - ss(0, 0.5, q)) - 0.3 * ss(0.55, 1, q);
      }
      if (W > 0.3 && tk['u' + c] > 0.5 && u < 0.5) fell = sg;
      tk['u' + c] = u;
      vH.set(sg * K.m.hipW, -0.03, 0)
        .applyQuaternion(qH)
        .add(B.hips.position);
      vD.set(sg * G.stance + ft[0], K.m.ankle + fy * W + ft[1], 0.02 + fz * W + ft[2]);
      // A foot that is down is held to the place on the ground where it came down, whatever the body over it does (he
      // is carried round his brother as they dance, and turned, and without this his feet slid). When the body has gone
      // too far from it for the leg, the foot is picked up and set down again where it should now be: a step. (Not
      // while he walks or runs, when his stride already plants his feet.)
      {
        const FK = tk.fk || (tk.fk = { L: {}, R: {} }),
          Fc = FK[c],
          lift = fy * W + ft[1],
          // (a foot counts as up a little later than it counts as down again, so that one hovering at the edge of it
          // is not up and down by turns)
          up = (Fc.up = Fc.up ? lift > 0.018 || p.hop > 0.015 : lift > 0.045 || p.hop > 0.04),
          lw = (1 - W) * (dt > 0 ? 1 : 0),
          grp = tk.rig.group,
          kS = C.S * tk.g.scale.x,
          held = !up && lw >= 0.5;
        // (how much the foot is held to its place: it comes on and goes off over a few frames, never all at once)
        Fc.w = cl((Fc.w || 0) + (held ? 1 : -1) * dt * 11);
        if (!held) Fc.st = 0;
        if (held) {
          grp.localToWorld(lkW.copy(vD));
          if (!Fc.a) Fc.a = lkW.clone();
          if (Fc.st) {
            Fc.t += dt / 0.3;
            const e = cl(Fc.t),
              e2 = e * e * (3 - 2 * e);
            lkP.lerpVectors(Fc.from, lkW, e2);
            lkP.y += 0.11 * kS * Math.sin(Math.PI * e);
            Fc.now = (Fc.now || V3()).copy(lkP);
            if (e >= 1) {
              Fc.st = 0;
              Fc.a.copy(lkW);
              tk.stepped = sg;
            }
          } else {
            Fc.now = (Fc.now || V3()).copy(Fc.a);
            if (Math.hypot(lkW.x - Fc.a.x, lkW.z - Fc.a.z) > 0.24 * kS && !FK[c === 'L' ? 'R' : 'L'].st) {
              Fc.st = 1;
              Fc.t = 0;
              Fc.from = Fc.a.clone();
            }
          }
        }
        if (Fc.w <= 0) Fc.a = null;
        else if (Fc.now) {
          grp.worldToLocal(lkP.copy(Fc.now));
          vD.x += (lkP.x - vD.x) * Fc.w;
          vD.z += (lkP.z - vD.z) * Fc.w;
          if (Fc.st) vD.y += (lkP.y - vD.y) * Fc.w;
        }
      }
      vN.subVectors(vD, vH);
      let d = vN.length();
      const mx = K.L1 + K.L2 - 0.004;
      if (d > mx) {
        vD.copy(vH).addScaledVector(vN, mx / d);
        d = mx;
      }
      vN.normalize();
      const a = (K.L1 * K.L1 - K.L2 * K.L2 + d * d) / (2 * d),
        h = Math.sqrt(Math.max(0, K.L1 * K.L1 - a * a));
      vC.set(sg * G.kneeOut, 0, 1).applyQuaternion(qTw.setFromAxisAngle(UPY, p.hipR[1] * 0.5));
      vC.addScaledVector(vN, -vC.dot(vN)).normalize();
      vK.copy(vH).addScaledVector(vN, a).addScaledVector(vC, h);
      qA.setFromUnitVectors(K.restLeg[c], vA.subVectors(vK, vH).normalize());
      qF.setFromUnitVectors(K.restShin[c], vB.subVectors(vD, vK).normalize());
      B['leg' + c].quaternion.copy(qI.copy(qH).invert()).multiply(qA);
      B['shin' + c].quaternion.copy(qI.copy(qA).invert()).multiply(qF);
      qT.setFromEuler(EU.set(pitch * W + p['fp' + c], sg * G.toe, 0, 'YXZ'));
      B['foot' + c].quaternion.copy(qI.copy(qF).invert()).multiply(qT);
    }
    return { fell, hit, began, dn, slap: p.slap };
  }

  // ---------- one frame of one of them ----------
  const ROCK_G = (() => {
      const g0 = new THREE.DodecahedronGeometry(0.9, 1),
        p = g0.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          k0 = 0.8 + 0.4 * hash(Math.round(x * 9), Math.round(y * 9), Math.round(z * 9));
        p.setXYZ(i, x * k0 * 1.1, y * k0 * 0.86, z * k0);
      }
      g0.computeVertexNormals();
      return g0;
    })(),
    ROCK_M = toon(0x77726c, { rim: 0.3 }),
    fV = V3(),
    fW = V3(),
    near = (P) => (typeof tgt !== 'undefined' ? cl(1.25 - Math.hypot(P.x - tgt.x, P.z - tgt.z) / 48, 0.15, 1) : 1),
    quake = (n, P) => typeof shake !== 'undefined' && (shake = Math.max(shake, n * near(P)));
  // where his two hands are, and a little beyond them along his forearms: where what he holds is
  function hands(tk, out, beyond) {
    const B = tk.rig.bone;
    B.handL.getWorldPosition(hdA);
    B.handR.getWorldPosition(hdB);
    hdA.add(hdB).multiplyScalar(0.5);
    B.foreL.getWorldPosition(hdB);
    hdB.add(B.foreR.getWorldPosition(hdC)).multiplyScalar(0.5);
    hdB.subVectors(hdA, hdB).normalize();
    return out.copy(hdA).addScaledVector(hdB, beyond);
  }
  const hdA = V3(),
    hdB = V3(),
    hdC = V3();
  function step(tk, dt) {
    const g = tk.g,
      C = tk.C,
      su = C === SU;
    tk.t += dt;
    const walking = tk.mode === 'walk' && !tk.act;
    tk.wW += ((walking ? 1 : 0) - tk.wW) * Math.min(1, dt * (tk.wRate || 3));
    if (tk.wW < 0.002) tk.wW = 0;
    if (tk.to) {
      const dx = tk.to.x - g.position.x,
        dz = tk.to.z - g.position.z,
        want = Math.atan2(dx, dz),
        da = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)),
        tr = dt * (tk.turnRate || (su ? 1.6 : 2.6));
      if (!tk.act) g.rotation.y += cl(da, -tr, tr);
      tk.offTo = Math.abs(da);
      if (Math.hypot(dx, dz) < (tk.arriveR || 1.2) && tk.onArrive) tk.onArrive(tk);
    }
    const k = g.scale.x * C.S,
      // (running at someone, he does not run flat out while he is still turned away from him: he would go round and
      // round his man and never reach him)
      v = tk.wW * tk.speed * (tk.run && tk.to ? Math.max(0.15, Math.cos(Math.min(1.5, tk.offTo || 0))) : 1);
    tk.ph += (dt * v * C.gait.beta) / ((tk.stride || C.gait.stride) * k);
    g.position.x += Math.sin(g.rotation.y) * v * dt;
    g.position.z += Math.cos(g.rotation.y) * v * dt;
    g.position.y = groundY(g.position.x, g.position.z);
    tk.danceW += ((tk.dancing && !tk.act ? 1 : 0) - tk.danceW) * Math.min(1, dt * 4);
    tk.anger += ((tk.angry ? 1 : 0) - tk.anger) * Math.min(1, dt * 2.5);
    tk.overW += ((tk.over && tk.overOn ? 1 : 0) - tk.overW) * Math.min(1, dt * (tk.overRate || 5));
    tk.over2W = (tk.over2W || 0) + ((tk.over2 && tk.over2On ? 1 : 0) - (tk.over2W || 0)) * Math.min(1, dt * 14);
    tk.fw = Math.max(0, tk.fw - dt * 3.5);
    // (his temper is in his face: the skin darkens, the brows come down, and his eyes begin to burn)
    const ang = tk.anger;
    tk.skin.color.lerpColors(tk.col0, tk.col1, ang * 0.6);
    tk.sk.color.copy(tk.skin.color);
    for (const gl of tk.glows) gl.material.opacity = 0.35 + ang * 0.5;
    tk.blink -= dt;
    if (tk.blink < 0) tk.blink = 2.5 + Math.random() * 4;
    // (his lids: slanted down toward the nose always, as hers are, and lower and harder when he is angry; in his glee
    // they lift and his eyes stare)
    // (glee: while he dances, or fouls the fire, and is not angry)
    tk.gleeW += ((tk.glee || (tk.dancing && !tk.angry) ? 1 : 0) - tk.gleeW) * Math.min(1, dt * 4);
    const gl = tk.gleeW * (1 - ang);
    for (const mm of [tk.headM, tk.jawM]) {
      mm.morphTargetInfluences[0] = gl;
      mm.morphTargetInfluences[1] = ang;
    }
    // (his eyes: burning, as his mother's are; but while he is happy they go white, the fire gone out of them and the
    // black of them shrunk almost to nothing)
    tk.ember.color.lerpColors(EMBER, WHITE, gl);
    tk.eyeW.color.lerpColors(tk.eye0, WHITE, gl);
    tk.eyeW.emissive.setRGB(0.42 + 0.3 * gl, 0.35 + 0.37 * gl, 0.12 + 0.6 * gl).multiplyScalar(0.4);
    for (const pu of tk.pupils) pu.scale.set(1 - 0.72 * gl, 1 - 0.72 * gl, 0.4);
    for (const g2 of tk.glows) g2.material.opacity *= 1 - gl;
    for (const [dg, s] of tk.dots) {
      dg.position.y = 0.095 + 0.024 * gl - 0.016 * ang;
      dg.rotation.z = s * (0.42 * ang - 0.12 * gl);
    }
    // (his lids: in glee they come down like a laughing man's and level out; in rage they slant hard down to the nose)
    for (const [l, s] of tk.lids) l.rotation.set((tk.blink < 0.14 ? 1.3 : 0) + 0.02 + 0.3 * gl + 0.12 * ang, 0, s * (0.36 - 0.34 * gl + 0.3 * ang));
    const ev = pose(tk, dt);
    tk.rig.group.rotation.x = (tk.fall || 0) * 1.5;
    if (tk.dis !== tk.disWas) {
      tk.disWas = tk.dis;
      tk.mats.forEach((q) => q.userData.dis && (q.userData.dis.value = tk.dis || 0));
      g.visible = (tk.dis || 0) < 0.97;
    }
    g.updateMatrixWorld(true);
    if (ev.fell && g.visible) {
      const f = tk.rig.bone[ev.fell > 0 ? 'footL' : 'footR'].getWorldPosition(vA);
      f.y = g.position.y + 0.1;
      puff(f, 0xcbb48a, su ? 18 : 8, su ? 2.2 : 1.6, 0.7, 2, su ? 0.35 : 0.2);
      quake(su ? 0.07 : 0.02, g.position);
      tk.bellyV -= su ? 0.5 : 0.15;
      SND.step(tk, near(g.position));
    }
    // (steam off an angry head)
    if (ang > 0.5 && Math.random() < dt * 9 * ang) puff(tk.headG.getWorldPosition(fV).setY(fV.y + 0.5 * k), 0xe8e0d8, 1, 0.5, 0.9, -1.6, 0.3 * k);
    // (the boulder, if he has one: between his hands)
    if (tk.rockM) {
      tk.rockM.visible = !!tk.hasRock;
      if (tk.hasRock) {
        hands(tk, tk.rockM.position, 0.42 * k);
        tk.rockM.rotation.set(tk.t * 0.3, 0.5, 0.2);
        tk.rockM.scale.setScalar(tk.hasRock * (su ? 1 : 0.9));
      }
    }
    return ev;
  }

  // ---------- their song ----------
  // A drum that is nowhere: a deep stroke on the first and third beats, a higher one on the second and fourth, and a
  // tick between. Over it Subahu grunts on the one and Maricha whoops on the three; every fourth bar they laugh.
  const SND = (() => {
    const ok = AU.ok;
    return {
      beat: (b, n) => {
        if (!ok()) return;
        const q = ((b % 4) + 4) % 4;
        if (q % 2 === 0) {
          AU.tone('sine', 112, 54, 0.7 * n, 0.018, 0.42);
          AU.hiss('lowpass', 380, 120, 0.7, 0.16 * n, 0.02, 0.2);
        } else {
          AU.tone('sine', 250, 190, 0.34 * n, 0.014, 0.24);
          AU.tone('sine', 500, 380, 0.07 * n, 0.014, 0.16);
        }
        const bar = Math.floor(b / 4);
        if (q === 0) AU.throat(92, 118, 78, 0.34 * n, 0.3, 30);
        if (q === 2) AU.throat(215, 290, 190, 0.2 * n, 0.26, 16);
        if (bar % 4 === 3 && q === 3) for (let i = 0; i < 4; i++) setTimeout(() => ok() && (AU.throat(130 - i * 8, 150 - i * 8, 100, 0.26 * n, 0.14, 20), AU.throat(260 - i * 14, 300 - i * 14, 210, 0.14 * n, 0.12, 18)), i * 115);
      },
      off: (n) => {
        if (!ok()) return;
        AU.tone('triangle', 820, 600, 0.07 * n, 0.002, 0.05);
      },
      slap: (n) => ok() && (AU.tone('sine', 165, 95, 0.36 * n, 0.012, 0.2), AU.hiss('lowpass', 500, 200, 0.7, 0.1 * n, 0.012, 0.12)),
      step: (tk, n) => {
        if (!ok()) return;
        const su = tk.C === SU;
        AU.tone('sine', su ? 90 : 150, su ? 36 : 70, (su ? 0.6 : 0.2) * n, 0.008, su ? 0.28 : 0.14);
        for (let i = 0; i < 2; i++) for (const f of su ? [1700, 2600] : [2500, 3700, 4900]) AU.tone('sine', f * (1 + (Math.random() - 0.5) * 0.02), f * 0.995, 0.02 * n, 0.004, 0.2, 0.04 + i * 0.06);
      },
      bells: (n) => {
        if (!ok()) return;
        for (const f of [2500, 3700, 4900]) AU.tone('sine', f * (1 + (Math.random() - 0.5) * 0.02), f * 0.995, 0.022 * n, 0.004, 0.2, Math.random() * 0.03);
      },
      whoosh: (n) => ok() && AU.hiss('bandpass', 300, 1100, 1.2, 0.3 * n, 0.1, 0.45),
      thud: (n) => ok() && (AU.tone('sine', 62, 24, 0.9 * n, 0.005, 0.6), AU.hiss('lowpass', 1400, 120, 0.6, 0.7 * n, 0.005, 0.7)),
      catch: (n) => ok() && (AU.tone('sine', 140, 70, 0.4 * n, 0.004, 0.14), AU.hiss('lowpass', 800, 300, 0.7, 0.2 * n, 0.003, 0.08)),
      snort: (tk, n) => ok() && AU.throat(tk.C === SU ? 80 : 170, tk.C === SU ? 150 : 300, tk.C === SU ? 70 : 150, 0.5 * n, 0.9, 28),
      wail: (tk, n) => ok() && AU.throat(tk.C === SU ? 150 : 270, tk.C === SU ? 190 : 340, tk.C === SU ? 60 : 110, 0.7 * n, 2.6, 9),
      laugh: (tk, n) => {
        if (!ok()) return;
        const f = tk.C === SU ? 125 : 250;
        for (let i = 0; i < 5; i++) setTimeout(() => ok() && AU.throat(f - i * 6, f * 1.15 - i * 6, f * 0.8, 0.24 * n, 0.13, 20), i * 120);
      },
      hiss: (n) => ok() && AU.hiss('bandpass', 2600, 1800, 1.2, 0.16 * n, 0.05, 0.5),
    };
  })();

  // ---------- the two of them together ----------
  // A pair has a temper and something it is doing:
  //   dance     jolly: they circle each other in time, each facing the other, and the middle of their circle drifts
  //             toward wherever they are making for. A boulder goes round with the dance: one stoops for it and lifts
  //             it, throws it to the other, who catches it and heaves it away at something; then the other stoops.
  //   angry     they stand glaring and stamping
  //   charge    each runs at a mark of his own
  //   foul      they go to the fire and foul it
  // A pair with one of them gone is that one alone, and he is angry for good.
  const GORE = {},
    STREAM_N = 26,
    STREAM_R = 6,
    pzA = V3(),
    pzB = V3(),
    pzC = V3(),
    pzD = V3(),
    DUOS = [],
    BPM = 100,
    ORB = 5.0;
  function pair(x, z) {
    const a = make(SU, x - ORB, z, 0),
      b = make(MA, x + ORB, z, 0),
      D = { a, b, both: [a, b], mode: 'dance', c: V3(x, 0, z), th: Math.PI, beat: 0, lastBeat: -1, toss: null, rocks: [], goal: null, n: 0, fx: [], marks: [] };
    D.rk = new THREE.Mesh(ROCK_G, ROCK_M);
    D.rk.castShadow = true;
    D.rk.visible = false;
    scene.add(D.rk);
    for (const t of D.both) {
      t.rockM = new THREE.Mesh(ROCK_G, ROCK_M);
      t.rockM.castShadow = true;
      t.rockM.visible = false;
      scene.add(t.rockM);
      t.duo = D;
    }
    a.other = b;
    b.other = a;
    // (dancing, they work their way in toward the fire, and stop a little way off it)
    D.goal = { x: 0, z: 0 };
    D.goalR = 10;
    DUOS.push(D);
    setMode(D, 'dance');
    return D;
  }
  function setMode(D, mode) {
    D.mode = mode;
    D.modeT = 0;
    const lone = D.both.length < 2;
    if (D.pass) D.pass.st = 'idle';
    if (D.rk) D.rk.visible = false;
    for (const t of D.both) {
      if (t.out) continue;
      t.fk = null;
      t.carryOn = false;
      t.followV = null;
      t.aimAt = null;
      t.glee = false;
      t.there = false;
      if (t.stream) t.stream.visible = false;
      t.dancing = mode === 'dance' && !lone;
      t.angry = mode === 'angry' || mode === 'charge' || lone || !!t.bereft;
      t.mode = 'idle';
      t.to = null;
      t.run = 0;
      t.overOn = false;
      t.over2On = false;
      t.trackW = 0;
      t.speed = t.C === SU ? 2.4 : 3.2;
      t.stride = 0;
      t.wRate = 0;
      t.onArrive = null;
      if (mode !== 'dance') t.hasRock = 0;
    }
    if (mode === 'dance' && D.both.length === 2) {
      // (they take up the dance from where they stand)
      D.c.set((D.a.g.position.x + D.b.g.position.x) / 2, 0, (D.a.g.position.z + D.b.g.position.z) / 2);
      D.th = Math.atan2(D.a.g.position.z - D.c.z, D.a.g.position.x - D.c.x);
      D.beat = Math.ceil(D.beat / 8) * 8;
      D.toss = null;
    }
    if (mode === 'angry') for (const t of D.both) SND.snort(t, near(t.g.position));
  }
  // a boulder in the air, from here to there
  // (How high it rises is not chosen: it is what its time in the air makes it, falling as things fall. So the line it
  // leaves along is the line of the throw that sent it: a quick flat pass, a longer and higher heave.)
  const GRAV = 13;
  function fly(D, from, to, T, h0, land) {
    const h = (GRAV * T * T) / 8;
    const m = new THREE.Mesh(ROCK_G, ROCK_M);
    m.castShadow = true;
    m.position.copy(from);
    scene.add(m);
    const r = { m, from: from.clone(), to: to.clone(), t: 0, T, h, land };
    D.rocks.push(r);
    return r;
  }
  // the shadow of one that is coming down
  function shadow(D, x, z, r, T) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ color: 0x08060a, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, groundY(x, z) + 0.09, z);
    m.scale.setScalar(r);
    m.renderOrder = 3;
    scene.add(m);
    D.marks.push({ m, t: 0, T });
  }
  function duoUpdate(D, dt) {
    const live = D.both.filter((t) => ALL.includes(t));
    if (live.length !== D.both.length) D.both = live;
    D.modeT += dt;
    D.beat += (dt * BPM) / 60;
    const two = D.both.length === 2,
      nearN = D.both.length ? near(D.both[0].g.position) : 0;
    // ----- the drum
    if (D.mode === 'dance' && two) {
      const hb = Math.floor(D.beat * 2);
      if (hb !== D.lastBeat) {
        D.lastBeat = hb;
        if (hb % 2 === 0) SND.beat(hb / 2, nearN);
      }
    }
    // ----- boulders in the air, and their shadows
    for (let i = D.rocks.length - 1; i >= 0; i--) {
      const r = D.rocks[i];
      r.t += dt / r.T;
      const u = Math.min(1, r.t);
      if (r.toFn) r.to.copy(r.toFn());
      r.m.position.lerpVectors(r.from, r.to, u);
      r.m.position.y += r.h * 4 * u * (1 - u);
      r.m.rotation.x += dt * 3;
      r.m.rotation.z += dt * 1.7;
      if (u >= 1) {
        scene.remove(r.m);
        D.rocks.splice(i, 1);
        if (r.land) r.land(r);
      }
    }
    for (let i = D.marks.length - 1; i >= 0; i--) {
      const q = D.marks[i];
      q.t += dt;
      q.m.material.opacity = 0.42 * ss(0, 0.25, q.t) * ss(q.T + 0.1, q.T - 0.05, q.t);
      if (q.t > q.T + 0.1) {
        scene.remove(q.m);
        D.marks.splice(i, 1);
      }
    }
    if (D.mode === 'dance' && two) {
      // ----- the dance: two drunkards. Neither follows a figure and they do not go round each other. Each makes it up
      // as he goes: every beat or few he does the next thing that comes into his head (sways where he stands with his
      // arms up, lurches off sideways, stamps, turns right round with his arms out, reels back on his heels and saves
      // himself, drums on his belly, leaps), for as long as it takes, and then another. Where each is, is where his
      // lurching has taken him: his body goes first and his feet step after it to keep him up. They keep loosely
      // together, neither too near nor too far, and between them they drift toward wherever they are making for.
      const bs = 60 / BPM;
      D.both.forEach((t, i) => {
        const P = t.g.position,
          su = t.C === SU,
          o = t.other,
          z = t.dz || (t.dz = { mv: 'sway', t: 0, dur: 2 * bs, dir: V3(0, 0, 1), seed: 3 + i * 7.3, turn: 0, n: 0 }),
          busy = t.trackW || 0;
        z.t += dt;
        // the next thing, begun on a beat
        if (z.t >= z.dur && D.beat - Math.floor(D.beat) < 0.25) {
          const ox = o.g.position.x - P.x,
            oz = o.g.position.z - P.z,
            od = Math.hypot(ox, oz) || 1,
            r = Math.random(),
            pick = su ? ['sway', 'stagger', 'stomp', 'stomp', 'drum', 'reel', 'turn', 'stagger'] : ['sway', 'stagger', 'leap', 'leap', 'turn', 'reel', 'stomp', 'stagger'];
          let mv = pick[(Math.random() * pick.length) | 0];
          if (mv === z.mv) mv = pick[(Math.random() * pick.length) | 0];
          z.mv = mv;
          z.t = 0;
          z.n++;
          z.dur = bs * ({ sway: 2, stagger: 2, stomp: 2, drum: 2, reel: 3, turn: 3, leap: 1 }[mv] + (r < 0.3 ? 1 : 0));
          z.side = Math.random() < 0.5 ? -1 : 1;
          // which way it takes him: anywhere, but more toward his brother if they have strayed apart, away from him if
          // they are on top of each other, and a little toward where they are making for
          // (sideways of the way he is going, mostly; sometimes anywhere)
          const a = Math.random() < 0.7 ? Math.atan2(z.vx || 0, z.vz || 1) + (Math.random() < 0.5 ? 1 : -1) * (1.1 + Math.random() * 0.8) : Math.random() * 6.283;
          z.dir.set(Math.sin(a), 0, Math.cos(a));
          const far = ss(D.far || 11, (D.far || 11) + 5, od),
            close = ss(4.2, 3, od);
          z.dir.x += (ox / od) * (far * 2.5 - close * 2.5);
          z.dir.z += (oz / od) * (far * 2.5 - close * 2.5);
          if (D.goal) {
            const gx = D.goal.x - P.x,
              gz = D.goal.z - P.z,
              gl = Math.hypot(gx, gz) || 1,
              pull = gl > (D.goalR || 0.5) ? 0.9 : -0.6;
            z.dir.x += (gx / gl) * pull;
            z.dir.z += (gz / gl) * pull;
          }
          z.dir.normalize();
        }
        const s = cl(z.t / z.dur),
          free = 1 - busy;
        // ----- where he goes. He is never still: under whatever he is doing he is always on his way somewhere, and
        // the way he goes is a drunkard's.
        //   He is making for the fire, but he cannot hold a line to it: he bears off to one side of it and then the
        //   other in long slow swings, and now and then well wide; so he comes on in a weave, a good deal of sideways
        //   for a little forwards. He goes in surges, on the beat, and all but stops between.
        //   On top of that, whatever he is doing throws him about: a stagger carries him off sideways, a reel takes
        //   him backward and then forward again, a leap is a leap.
        //   His brother draws him: farther off than they like to be, he bears toward him; nearer, away. So they keep
        //   company without ever being on top of each other.
        //   Come as near the fire as they mean to, they do not stand: they go round it, this way and that.
        const pulse = 0.5 - 0.5 * Math.cos(6.2832 * D.beat),
          gx = D.goal ? D.goal.x - P.x : 0,
          gz = D.goal ? D.goal.z - P.z : 0,
          gl = Math.hypot(gx, gz) || 1,
          gR = D.goalR || 0.5,
          // (how far off his line he is bearing, now)
          weave = 1.15 * Math.sin(t.t * 0.5 + z.seed) + 0.5 * Math.sin(t.t * 1.23 + z.seed * 2.1) + 0.25 * Math.sin(t.t * 2.6 + z.seed * 0.7),
          arrived = !D.goal ? 1 : ss(gR + 3, gR, gl),
          // (short of it: toward it, weaving. At it: round it, the way changing every so often, and out again if he
          // has come in too near)
          side = Math.sin(t.t * 0.21 + z.seed * 3) > 0 ? 1 : -1,
          a0 = D.goal ? Math.atan2(gx, gz) + weave * (1 - arrived) + (side * 1.5708 + weave * 0.5 + (gl < gR ? side * 0.9 : 0)) * arrived : weave * 2 + z.seed,
          base = (su ? 0.62 : 0.78) * (0.3 + 0.7 * pulse) * (1 - 0.35 * arrived),
          ox = o.g.position.x - P.x,
          oz = o.g.position.z - P.z,
          od = Math.hypot(ox, oz) || 1,
          // (toward his brother beyond about seven paces, away from him inside five)
          draw = cl((od - (D.near || 6)) * 0.3, -1.1, 0.9) * (od > (D.near || 6) + 1.2 || od < (D.near || 6) - 1.2 ? 1 : 0.25);
        let v = 0,
          back = 1;
        if (z.mv === 'stagger') v = (su ? 1.7 : 2.2) * Math.pow(Math.sin(Math.PI * s), 2);
        else if (z.mv === 'leap') v = 3.0 * Math.sin(Math.PI * s);
        else if (z.mv === 'reel') {
          v = (su ? 1.4 : 1.7) * Math.abs(Math.sin(2 * Math.PI * s));
          back = s < 0.5 ? -1 : 1;
        } else if (z.mv === 'turn') v = 0.4;
        // (with the boulder in his hands he only shuffles)
        const kv = 1 - 0.8 * busy,
          vx = (Math.sin(a0) * base + z.dir.x * v * back + (ox / od) * draw) * kv,
          vz = (Math.cos(a0) * base + z.dir.z * v * back + (oz / od) * draw) * kv;
        P.x += vx * dt;
        P.z += vz * dt;
        z.vx = (z.vx || 0) + (vx - (z.vx || 0)) * Math.min(1, dt * 3);
        z.vz = (z.vz || 0) + (vz - (z.vz || 0)) * Math.min(1, dt * 3);
        // which way he faces: where he has the boulder to throw or to catch, there; else more or less at his brother,
        // or the way he is going, wandering; a turn takes him right round
        const tw = Math.sin(t.t * 0.6 + z.seed) * 0.5 + Math.sin(t.t * 0.23 + z.seed * 2) * 0.4,
          toO = Math.atan2(o.g.position.x - P.x, o.g.position.z - P.z),
          going = Math.atan2(z.vx || 0, z.vz || 1e-3),
          // (half the way he is going and half at his brother: turned from the one toward the other)
          mid = going + Math.atan2(Math.sin(toO - going), Math.cos(toO - going)) * (z.mv === 'reel' ? 0.9 : 0.45),
          want = t.aimAt ? Math.atan2(t.aimAt.x - P.x, t.aimAt.z - P.z) : busy > 0.3 ? toO : mid + tw * 0.6;
        if (z.mv === 'turn' && busy < 0.3) t.g.rotation.y += z.side * ((6.2832 * dt) / z.dur) * (0.6 + 0.8 * Math.sin(Math.PI * s));
        else {
          // (he comes round to it, and no faster than something his size can turn: left to close the whole of a
          // half turn at once, he spun under his own hands)
          const d0 = Math.atan2(Math.sin(want - t.g.rotation.y), Math.cos(want - t.g.rotation.y)),
            rate = (t.aimAt ? 3.0 : busy > 0.3 ? 2.0 : 1.3) * dt;
          t.g.rotation.y += cl(d0 * Math.min(1, dt * 4), -rate, rate);
        }
        t.beat = D.beat;
      });
      D.c.set((D.a.g.position.x + D.b.g.position.x) / 2, 0, (D.a.g.position.z + D.b.g.position.z) / 2);
      // ----- the boulder goes round with the dance. Nothing of this is a pose made beforehand: the boulder has a path
      // and a speed of its own the whole way, and whoever has it is bent and reached to wherever it is (see `carry`,
      // in the pose). So what his arms do and what the boulder does cannot disagree; and they may be any distance
      // apart, for the throw is worked out for the distance.
      //   lift    it comes up out of the ground before him, to his chest
      //   hold    he has it there, until the dance comes to the beat he throws on
      //   wind    he turns to where it is going and takes it back and up, over his head
      //   throw   it comes forward out of there faster and faster, and at the top of that he lets go: it is already
      //           moving exactly as it must to get there
      //   fly     it falls as a thrown thing falls; his brother has his hands out to where it will arrive
      //   take    it lands in them still moving, and they give with it, in to his chest
      // and then his brother does the same, at whatever takes his fancy; and the next round is the other way about.
      const cb = D.beat % 8,
        turn = Math.floor(D.beat / 8);
      if (!D.pass) D.pass = { st: 'idle', t: 0, n: 0, X: V3(), V: V3(), a: V3(), b: V3(), v: V3(), dir: V3() };
      const X = D.pass,
        up0 = (t) => t.C.S * t.g.scale.x,
        // (places about him, as he stands: before his chest; back over his head; where he lets go; where he catches)
        at = (t, out, fwd, high, dir) => {
          const u = up0(t),
            P = t.g.position,
            fx = dir ? dir.x : Math.sin(t.g.rotation.y),
            fz = dir ? dir.z : Math.cos(t.g.rotation.y);
          return out.set(P.x + fx * fwd * u, P.y + (t.C.K.m.shY + high) * u, P.z + fz * fwd * u);
        },
        herm = (out, p0, v0, p1, v1, T0, s) => {
          const s2 = s * s,
            s3 = s2 * s,
            h00 = 2 * s3 - 3 * s2 + 1,
            h10 = s3 - 2 * s2 + s,
            h01 = -2 * s3 + 3 * s2,
            h11 = s3 - s2;
          return out.set(h00 * p0.x + h10 * T0 * v0.x + h01 * p1.x + h11 * T0 * v1.x, h00 * p0.y + h10 * T0 * v0.y + h01 * p1.y + h11 * T0 * v1.y, h00 * p0.z + h10 * T0 * v0.z + h01 * p1.z + h11 * T0 * v1.z);
        },
        // how it must be moving as it leaves `from` to come down on `to` in T seconds
        launch = (out, from, to, T0) => out.set((to.x - from.x) / T0, (to.y - from.y + 0.5 * GRAV * T0 * T0) / T0, (to.z - from.z) / T0),
        airT = (d) => cl(0.5 + 0.042 * d, 0.62, 2.4),
        go = (st) => {
          X.st = st;
          X.t = 0;
          if (st === 'hold' || st === 'hold2') X.aimed = false;
        },
        ZERO = pzA.set(0, 0, 0);
      X.t += dt;
      for (const t of D.both) {
        t.overOn = false;
        t.over2On = false;
        t.carryOn = false;
        t.aimAt = null;
      }
      if (X.st === 'idle') {
        D.rk.visible = false;
        // (a round begins with the bar)
        if (cb < 0.6 && X.turn !== turn) {
          X.turn = turn;
          X.T = X.n++ % 2 ? D.b : D.a;
          X.C = X.T === D.a ? D.b : D.a;
          X.who = X.T;
          go('lift');
          at(X.who, X.a, 0.85, -X.who.C.K.m.shY + 0.3, null);
          puff(X.a, 0x8f7a5a, 34, 4, 0.8, 6, 0.7);
          SND.catch(nearN);
        }
      }
      const W = X.who;
      if (X.st === 'lift' || X.st === 'lift2') {
        const s = cl(X.t / 1.05),
          e = ss(0.32, 1, s);
        at(W, X.a, 0.85, -W.C.K.m.shY + 0.3, null);
        at(W, X.b, W.C === SU ? 0.8 : 0.66, -0.24, null);
        X.X.lerpVectors(X.a, X.b, e);
        X.X.y += 0.25 * up0(W) * Math.sin(Math.PI * e) * 0;
        D.rk.scale.setScalar(0.35 + 0.65 * ss(0, 0.7, s));
        X.liftK = ss(0, 0.3, s);
        if (s >= 1) go('hold');
      } else if (X.st === 'hold' || X.st === 'hold2') {
        at(W, X.X, W.C === SU ? 0.8 : 0.66, -0.24, null);
        const second = W === X.C;
        // where it is to go: to his brother; or, the second time, at something (with nothing to aim at, somewhere out
        // away from his brother)
        if (!X.aimed) {
          X.aimed = true;
          X.mk = null;
          if (second) {
            const mk = D.pick ? D.pick(D, W) : null,
              P = W.g.position,
              a0 = Math.atan2(P.x - X.T.g.position.x, P.z - X.T.g.position.z) + (Math.random() - 0.5) * 1.6,
              r0 = 9 + Math.random() * 7,
              tx = mk ? mk.x : P.x + Math.sin(a0) * r0,
              tz = mk ? mk.z : P.z + Math.cos(a0) * r0;
            X.mk = { mk, to: V3(tx, groundY(tx, tz) + 0.5, tz) };
          }
        }
        const aimP = X.mk ? X.mk.to : X.C.g.position;
        X.dir.set(aimP.x - W.g.position.x, 0, aimP.z - W.g.position.z).normalize();
        W.aimAt = aimP;
        if (!X.mk) X.C.aimAt = W.g.position;
        // (he turns to it first, with it still at his chest; and only when he is facing it does he take it back)
        const off = Math.atan2(X.dir.x, X.dir.z) - W.g.rotation.y,
          faced = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.3,
          due = second ? X.t > 0.35 : cb >= 1.9 || X.t > 2.5;
        if (due && (faced || X.t > 4)) go('wind');
      } else if (X.st === 'wind') {
        const s = cl(X.t / 0.7),
          e = s * s * (3 - 2 * s);
        if (!X.mk) X.dir.set(X.C.g.position.x - W.g.position.x, 0, X.C.g.position.z - W.g.position.z).normalize();
        W.aimAt = X.mk ? X.mk.to : X.C.g.position;
        if (!X.mk) X.C.aimAt = W.g.position;
        at(W, X.a, W.C === SU ? 0.8 : 0.66, -0.24, null);
        at(W, X.b, -0.18, 0.98, X.dir);
        // (up in front of his face and over the top of his head: a curve, by way of a point out before him and high)
        at(W, pzD, 0.86, 1.32, X.dir);
        X.X.set((1 - e) * (1 - e) * X.a.x + 2 * e * (1 - e) * pzD.x + e * e * X.b.x, (1 - e) * (1 - e) * X.a.y + 2 * e * (1 - e) * pzD.y + e * e * X.b.y, (1 - e) * (1 - e) * X.a.z + 2 * e * (1 - e) * pzD.z + e * e * X.b.z);
        if (s >= 1) {
          // (worked out now, for where everything is now)
          at(W, X.a, -0.18, 0.98, X.dir);
          at(W, X.b, 0.78, 0.66, X.dir);
          if (X.mk) X.to = X.mk.to.clone();
          else X.to = at(X.C, V3(), 0.86, -0.12, pzB.copy(X.dir).negate()).clone();
          X.T1 = airT(X.b.distanceTo(X.to));
          launch(X.v, X.b, X.to, X.T1);
          X.p0 = X.a.clone();
          X.p1 = X.b.clone();
          go('throw');
          SND.snort(W, nearN * 0.5);
        }
      } else if (X.st === 'throw') {
        const TT0 = 0.4,
          s = cl(X.t / TT0);
        W.aimAt = X.mk ? X.mk.to : X.C.g.position;
        if (!X.mk) X.C.aimAt = W.g.position;
        herm(X.X, X.p0, ZERO, X.p1, X.v, TT0, s);
        if (s >= 1) {
          // let go: it is moving as it must
          X.V.copy(X.v);
          X.X.copy(X.p1);
          W.followT = 0;
          W.followV = X.v.clone();
          W.followX = X.p1.clone();
          SND.whoosh(nearN);
          if (X.mk) {
            // (the second throw: away, and done with)
            const mk = X.mk.mk,
              to = X.mk.to;
            shadow(D, to.x, to.z, mk ? mk.r || 2 : 2, X.T1);
            fly(D, X.p1, to, X.T1, 0, (r) => {
              puff(fV.set(r.to.x, r.to.y + 0.3, r.to.z), 0xcfc4a8, 60, 6, 0.9, 5, 0.9);
              puff(fV, 0x8f887a, 24, 8, 0.5, 12, 0.6);
              ring(fV.setY(r.to.y - 0.4), 2.6, 0xffd9a0, 0.6);
              quake(0.3, r.to);
              SND.thud(near(r.to));
              if (D.onRock) D.onRock(D, r.to, mk);
            });
            go('idle');
          } else go('fly');
        }
      } else if (X.st === 'fly') {
        // (as it falls it is drawn the last of the way to where his brother's hands now are, for he has not stood still)
        X.V.y -= GRAV * dt;
        X.X.addScaledVector(X.V, dt);
        at(X.C, X.b, 0.86, -0.12, pzB.copy(X.dir).negate());
        clearHead(X.C, X.b, 1);
        X.X.addScaledVector(pzC.subVectors(X.b, X.to), ss(0.45, 1, X.t / X.T1) - (X.homed || 0));
        X.homed = ss(0.45, 1, X.t / X.T1);
        X.C.carryOn = true;
        X.C.aimAt = X.T.g.position;
        X.C.carryX = (X.C.carryX || V3()).copy(X.b);
        X.C.carryK = 0.55 + 0.45 * ss(0.3, 0.95, X.t / X.T1);
        if (X.t >= X.T1) {
          X.homed = 0;
          X.X.copy(X.b);
          X.p0 = X.b.clone();
          // (most of its speed is spent the moment it is in his hands)
          X.vin = X.V.clone().multiplyScalar(0.3);
          X.who = X.C;
          X.C.bellyV -= 0.7;
          SND.catch(nearN);
          puff(X.X, 0xcfc4a8, 12, 2, 0.4, 3, 0.4);
          go('take');
        }
      } else if (X.st === 'take') {
        const TT0 = 0.5,
          s = cl(X.t / TT0);
        at(W, X.b, W.C === SU ? 0.8 : 0.66, -0.24, null);
        herm(X.X, X.p0, X.vin, X.b, ZERO, TT0, s);
        if (s >= 1) go('hold2');
      }
      // (It never goes through his head. Wherever a place for it would be inside him, that place is moved out: over
      // the top of him if it is above his face, out in front of him if it is below. The place he will catch it at is
      // moved the same way while it is still in the air, so that his hands are already waiting where it will be let
      // come, and it does not jump there as he takes it.)
      function clearHead(t, pt, sc) {
        const u = up0(t),
          hd = t.headG.getWorldPosition(pzC),
          keep = 0.9 * t.g.scale.x * sc + 0.3 * u,
          dx = pt.x - hd.x,
          dy = pt.y - hd.y,
          dz = pt.z - hd.z,
          l = Math.hypot(dx, dy, dz) || 1e-3;
        if (l < keep) {
          if (dy >= 0) {
            // (above him: straight out from his head)
            const k = (keep - l) / l;
            pt.x += dx * k;
            pt.y += dy * k;
            pt.z += dz * k;
          } else {
            // (below his face, at his chest or at his feet: out in front of him, the way he is facing, and not up into
            // it. Always the way he is facing: pushed "away from his head", it went to whichever side of his head it
            // happened to be on, and when he bent right over it that side changed from one frame to the next, and the
            // boulder and both his arms with it)
            const fx = Math.sin(t.g.rotation.y),
              fz = Math.cos(t.g.rotation.y),
              zf = dx * fx + dz * fz,
              lat = dx * fz - dz * fx,
              need = Math.sqrt(Math.max(0, keep * keep - dy * dy - lat * lat));
            if (zf < need) {
              pt.x += fx * (need - zf);
              pt.z += fz * (need - zf);
            }
          }
        }
      }
      // (whoever has it now: on the frame it changes hands, that is not who had it when the frame began)
      const Hd = X.who;
      if (X.st !== 'idle' && X.st !== 'fly' && Hd) clearHead(Hd, X.X, D.rk.scale.x);
      // (the boulder itself; and whoever has it is bent and reached to it)
      const held = X.st !== 'idle';
      D.rk.visible = held;
      if (held) {
        D.rk.position.copy(X.X);
        D.rk.rotation.x += dt * (X.st === 'fly' ? 3 : 0.3);
        D.rk.rotation.z += dt * (X.st === 'fly' ? 1.7 : 0.1);
        if (X.st !== 'lift') D.rk.scale.setScalar(1);
        if (X.st !== 'fly') {
          Hd.carryOn = true;
          Hd.carryX = (Hd.carryX || V3()).copy(X.X);
          Hd.carryK = X.st === 'lift' ? X.liftK : 1;
        }
      }
      // (a hand that has just let go carries on after what it threw for a moment, and then comes away)
      for (const t of D.both)
        if (t.followV && !t.carryOn) {
          t.followT += dt;
          if (t.followT > 0.3) t.followV = null;
          else {
            t.carryOn = true;
            t.carryX = (t.carryX || V3()).copy(t.followX).addScaledVector(t.followV, 0.06 * Math.sin((t.followT / 0.3) * 1.5708));
            t.carryX.y -= 0.9 * up0(t) * Math.pow(t.followT / 0.3, 2);
            t.carryK = 1 - ss(0.0, 0.3, t.followT);
          }
        }
    } else if (D.mode === 'foul') {
      // ----- fouling the fire, from wherever they are: neither goes up to it. Subahu makes water in a long arc that
      // comes down on it; Maricha throws bones at it, and whole carcasses, overarm. (Only if one of them is too far
      // off for even that does he come nearer first.)
      const at = D.fire || { x: 0, y: 0.9, z: 0 };
      for (const t of D.both) {
        if (t.out) continue;
        const P = t.g.position,
          su = t.C === SU,
          l = Math.hypot(P.x - at.x, P.z - at.z);
        if (!t.there && l > (su ? 18 : 24)) {
          t.mode = 'walk';
          t.to = at;
          continue;
        }
        if (!t.there) {
          t.there = true;
          t.mode = 'idle';
          t.to = null;
          t.foulT = 0;
          SND.laugh(t, near(P));
        }
        const wt = Math.atan2(at.x - P.x, at.z - P.z);
        t.g.rotation.y += Math.atan2(Math.sin(wt - t.g.rotation.y), Math.cos(wt - t.g.rotation.y)) * Math.min(1, dt * 4);
        t.foulT += dt;
        t.glee = true;
        t.over = t.C.FOUL;
        t.overOn = true;
        t.overRate = 5;
        if (t.foulT < 0.8) continue;
        if (su) {
          // the stream: one unbroken arc from under his belly, up, and down onto the foot of the flame. It takes half
          // a second to get there; where it lands it spatters and steams
          if (!t.stream) {
            const geo = new THREE.BufferGeometry(),
              N = STREAM_N,
              idx = [];
            geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * STREAM_R * 3), 3));
            for (let i = 0; i < N - 1; i++)
              for (let j = 0; j < STREAM_R; j++) {
                const q = i * STREAM_R + j,
                  q1 = i * STREAM_R + ((j + 1) % STREAM_R);
                idx.push(q, q1, q + STREAM_R, q1, q1 + STREAM_R, q + STREAM_R);
              }
            geo.setIndex(idx);
            t.stream = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x8a7424, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
            t.stream.frustumCulled = false;
            scene.add(t.stream);
          }
          t.stream.visible = true;
          t.rig.group.localToWorld(fV.set(0, t.C.K.m.hip - 0.13, 0.3));
          const fx = fV.x,
            fy = fV.y,
            fz = fV.z,
            hA = 0.2 * l + 0.8,
            head = cl((t.foulT - 0.8) / 0.5),
            pos = t.stream.geometry.attributes.position,
            sxx = (at.z - fz) / (l || 1),
            szz = -(at.x - fx) / (l || 1);
          for (let i = 0; i < STREAM_N; i++) {
            const u = (i / (STREAM_N - 1)) * head,
              cx = fx + (at.x - fx) * u + Math.sin(t.t * 9 + u * 7) * 0.06 * u * sxx,
              cy = fy + (at.y - fy) * u + hA * 4 * u * (1 - u),
              cz = fz + (at.z - fz) * u + Math.sin(t.t * 9 + u * 7) * 0.06 * u * szz,
              r = (0.04 - 0.014 * u) * (1 + 0.25 * Math.sin(u * 30 - t.t * 22));
            for (let j = 0; j < STREAM_R; j++) {
              const a = (j / STREAM_R) * 6.2832;
              pos.setXYZ(i * STREAM_R + j, cx + sxx * Math.cos(a) * r, cy + Math.sin(a) * r, cz + szz * Math.cos(a) * r);
            }
          }
          pos.needsUpdate = true;
          // (drops break from it along the way)
          if (Math.random() < dt * 50) {
            const u = Math.random() * head;
            puff(fW.set(fx + (at.x - fx) * u, fy + (at.y - fy) * u + hA * 4 * u * (1 - u), fz + (at.z - fz) * u), 0x9a8430, 1, 0.5, 0.35, 7, 0.1);
          }
          if (head >= 1) {
            for (let i = 0; i < 2; i++) puff(fV.set(at.x + (Math.random() - 0.5) * 0.7, at.y + 0.1, at.z + (Math.random() - 0.5) * 0.7), 0x9a8430, 1, 1.6, 0.3, 8, 0.1);
            if (Math.random() < dt * 34) puff(fV.set(at.x + (Math.random() - 0.5) * 0.9, at.y + 0.3, at.z + (Math.random() - 0.5) * 0.9), 0xe8e4dc, 2, 0.9, 1.3, -2.2, 0.3);
            if (Math.random() < dt * 4) SND.hiss(near(at));
            if (D.onFoul) D.onFoul(D, t, dt);
          }
          // (he shakes with laughing)
          t.bellyV += Math.sin(t.t * 16) * 14 * dt;
        } else {
          // a throw every beat and a half or so: his arm goes back, comes over, and lets go high. Now a pair of bones
          // turning end over end, now a carcass
          const per = 1.5,
            u = (t.foulT % per) / per;
          t.over2 = t.C.FLING;
          t.over2On = u > 0.42 && u < 0.86;
          if (t.flU !== undefined && t.flU < 0.56 && u >= 0.56) {
            t.rig.bone.handR.getWorldPosition(fV);
            // What he throws is butchery: a handful of torn flesh, a long bone or two with the meat still at the ends,
            // a piece of ribs; and blood coming off all of it as it goes. Each piece tumbles its own way and comes down
            // a little apart from the others.
            const hA = 0.22 * l + 1.2,
              T0 = Math.sqrt((8 * hA) / GRAV),
              M = GORE.m || (GORE.m = { flesh: toon(0x561210, { rim: 0.18 }), raw: toon(0x7a2a22, { rim: 0.18 }), bone: toon(0xc9bb9a, { rim: 0.3 }) });
            for (let i = 0; i < 6; i++) {
              const bn = new THREE.Group(),
                r1 = Math.random(),
                r2 = Math.random();
              if (i < 3) {
                add(bn, ROCK_G, i % 2 ? M.raw : M.flesh, [0, 0, 0], [r1 * 3, r2 * 3, 0], [0.26 + r1 * 0.16, 0.16 + r2 * 0.1, 0.2 + r1 * 0.12]);
                add(bn, ROCK_G, M.flesh, [0.14, -0.05, 0.08], [r2 * 3, 0, r1 * 3], [0.14, 0.1, 0.12]);
              } else if (i < 5) {
                cyl(bn, 0.026, 0.03, 0.6, M.bone);
                for (const e of [-1, 1]) {
                  sph(bn, 0.046, M.bone, [0.018, e * 0.3, 0], [1, 0.8, 1]);
                  sph(bn, 0.04, M.bone, [-0.022, e * 0.3, 0.01], [1, 0.8, 1]);
                }
                add(bn, ROCK_G, M.raw, [0, 0.2, 0], [r1 * 3, 0, 0], [0.1, 0.13, 0.09]);
              } else {
                for (let q = 0; q < 3; q++) add(bn, new THREE.TorusGeometry(0.3, 0.02, 6, 14, 2.3), M.bone, [0, 0, (q - 1) * 0.14], [0, 0, 0.4]);
                add(bn, ROCK_G, M.flesh, [0.05, 0.22, 0], [0, 0, 0], [0.14, 0.1, 0.24]);
              }
              bn.position.copy(fV);
              scene.add(bn);
              D.fx.push({
                g: bn,
                from: fV.clone(),
                to: V3(at.x + (Math.random() - 0.5) * 2.2, at.y, at.z + (Math.random() - 0.5) * 2.2),
                t: -i * 0.025,
                T: T0 * (0.94 + r1 * 0.12),
                h: hA * (0.88 + r2 * 0.26),
                sp: V3(4 + r1 * 8, 0, 3 + r2 * 7),
                blood: i < 3,
                worth: i < 3 ? 1 : 0.5,
              });
            }
            for (let i = 0; i < 16; i++) puff(fV, 0x6a0b0b, 1, 3 + Math.random() * 4, 0.5, 10, 0.25);
            SND.whoosh(near(P) * 0.7);
            SND.snort(t, near(P) * 0.5);
          }
          t.flU = u;
        }
      }
    }
    // (what has been flung is in the air whatever they do next)
    for (let i = D.fx.length - 1; i >= 0; i--) {
      const f = D.fx[i];
      f.t += dt / f.T;
      if (f.t < 0) continue;
      const u = Math.min(1, f.t);
      f.g.position.lerpVectors(f.from, f.to, u);
      f.g.position.y += (f.h || 1.8) * 4 * u * (1 - u);
      f.g.rotation.x += f.sp.x * dt;
      f.g.rotation.z += f.sp.z * dt;
      if (f.blood && Math.random() < dt * 26) puff(f.g.position, 0x6a0b0b, 1, 0.5, 0.5, 8, 0.12);
      if (u >= 1) {
        puff(f.to, 0x6a0b0b, f.blood ? 16 : 5, f.blood ? 3 : 1.6, 0.5, 6, 0.35);
        if (f.blood) puff(f.to, 0x4a4a40, 5, 1.2, 0.9, -1.2, 0.3);
        if (D.onFoul) D.onFoul(D, D.b, f.worth || 1);
        scene.remove(f.g);
        D.fx.splice(i, 1);
      }
    }
    for (const t of D.both) {
      const ev = step(t, dt);
      if (D.mode === 'dance' && two && ev.dn) {
        // (what the dance sounds like: his hands on his belly; Maricha's bells as he lands)
        if (t.C === SU) {
          if ((t.slapWas || 0) < 0.5 && ev.slap >= 0.5) {
            t.bellyV += 0.9;
            SND.slap(nearN);
          }
          t.slapWas = ev.slap;
          const st = ev.dn.stamp;
          if ((t.stWas || 0) > 0.5 && st <= 0.5 && (t.stUp || 0) > 0.9) {
            puff(fV.set(t.g.position.x, t.g.position.y + 0.1, t.g.position.z), 0xcbb48a, 22, 2.6, 0.7, 2, 0.8);
            quake(0.035, t.g.position);
            t.bellyV -= 0.7;
          }
          t.stUp = st > (t.stWas || 0) ? st : t.stUp;
          t.stWas = st;
        } else {
          if ((t.landWas || 0) > 0.8 && ev.dn.land < 0.2) {
            puff(fV.set(t.g.position.x, t.g.position.y + 0.1, t.g.position.z), 0xcbb48a, 8, 1.6, 0.5, 2, 0.4);
            SND.bells(nearN);
          }
          t.landWas = ev.dn.land;
        }
      }
      if (ev.began === 'slap') SND.whoosh(near(t.g.position));
      if (ev.hit && t.act && t.act.k === 'slap') {
        // (his hand, at that moment; whoever it was for, if he is still under it, is knocked by it)
        t.rig.bone.handR.getWorldPosition(fV);
        puff(fV, 0xffe2b0, 26, 5, 0.35, 2, 0.5);
        quake(0.3, t.g.position);
        SND.thud(near(t.g.position) * 0.8);
        const h = t.mark;
        if (h && Math.hypot(h.group.position.x - t.g.position.x, h.group.position.z - t.g.position.z) < (t.C === SU ? 6.2 : 5.4)) {
          if (typeof heroHit === 'function') heroHit(h, t.g.position.x, t.g.position.z);
          puff(fW.set(h.group.position.x, h.group.position.y + 1.2, h.group.position.z), 0xff6a50, 18, 4, 0.35, 2);
          if (D.onSlap) D.onSlap(D, t, h);
        }
      }
      if (ev.began === 'grief') SND.wail(t, near(t.g.position));
      if (ev.hit && t.act && t.act.k === 'grief') {
        // (his fists on the ground)
        puff(hands(t, fV, 0.2).setY(t.g.position.y + 0.15), 0xcbb48a, 40, 5, 0.8, 3, 0.7);
        quake(0.3, t.g.position);
        SND.thud(near(t.g.position) * 0.7);
      }
    }
  }
  function update(dt) {
    for (const D of [...DUOS]) if (!D.own) duoUpdate(D, dt);
  }
  // one of them is gone: the other cries out over him, and is angry ever after
  function bereave(D, gone) {
    const left = D.both.find((t) => t !== gone && !t.dying);
    if (gone) {
      if (gone.rockM) gone.hasRock = 0;
      D.both = D.both.filter((t) => t !== gone);
    }
    if (!left) return;
    left.bereft = true;
    setMode(D, 'angry');
    left.dancing = false;
    left.hasRock = 0;
    left.act = { k: 'grief', u: 0, fresh: true };
  }
  function removeDuo(D) {
    for (const t of [D.a, D.b]) if (ALL.includes(t)) remove(t);
    if (D.rk) scene.remove(D.rk);
    for (const r of D.rocks) scene.remove(r.m);
    for (const q of D.marks) scene.remove(q.m);
    for (const f of D.fx) scene.remove(f.g);
    DUOS.splice(DUOS.indexOf(D), 1);
  }
  // (told what to do by hand, in the workshop)
  function cmd(D, k, arg) {
    if (k === 'dance' || k === 'angry') setMode(D, k);
    else if (k === 'charge') {
      // each runs at his own mark (a brother, followed wherever he goes; or a place), and when he is on him, slaps
      setMode(D, 'charge');
      D.both.forEach((t, i) => {
        const who = (Array.isArray(arg) ? arg[i % arg.length] : arg) || { x: 0, z: 0 },
          su = t.C === SU;
        t.mark = who.group ? who : null;
        t.mode = 'walk';
        t.to = who.group ? who.group.position : { x: who.x, z: who.z };
        t.speed = su ? 9 : 12;
        t.stride = su ? 0.8 : 1.0;
        t.wRate = 10;
        t.run = 1;
        t.arriveR = su ? 4.2 : 3.6;
        SND.snort(t, near(t.g.position));
        t.onArrive = (q) => {
          q.mode = 'idle';
          q.run = 0;
          q.speed = q.C === SU ? 2.0 : 3.0;
          q.stride = 0;
          q.onArrive = null;
          q.to = null;
          q.act = { k: 'slap', u: 0, fresh: true };
        };
      });
    } else if (k === 'foul') {
      setMode(D, 'foul');
      for (const t of D.both) {
        t.there = false;
        t.spot = null;
        t.angry = false;
      }
    } else if (k === 'lose') {
      const gone = arg === 'su' ? D.a : D.b;
      if (!D.both.includes(gone)) return;
      // (he goes in a burst, as the summoned do; how each of them is really ended belongs to their fight)
      puff(fV.set(gone.g.position.x, gone.g.position.y + 2, gone.g.position.z), 0x9a5ad0, 80, 7, 1, -1, 1.5);
      remove(gone);
      bereave(D, gone);
    }
  }
  // ---------- their fight ----------
  // They come together, and what they do goes round in three:
  //   jolly     they dance in toward the fire, the boulder going between them, and whoever catches it heaves it on at
  //             the nearest of the fort's guardians, or its walls. Left alone they will dance right in, breaking as they
  //             come. Hurt either of them enough and both lose their tempers.
  //   angry     each runs at a brother (Subahu at Rama, Maricha at Lakshmana) and slaps him. Walls in the way go down.
  //             One who runs onto a mace-bearer is stopped dead and stunned, and so is Subahu if he runs into fire;
  //             stunned, he is hurt double.
  //   fouling   their tempers spent, they stand off and foul the fire from where they are, Subahu making water on it
  //             and Maricha flinging flesh and bones. They stand still for it, and are hurt half as much again; hurt
  //             enough, they leave off. And then they are jolly again.
  // Neither is ended as other demons are. Subahu cannot be brought down by anything but fire: at the last of his
  // strength he fights on until the Agneyastra burns him. Maricha cannot be killed at all: at nothing he sinks to his
  // knees, and then the Manavastra, and only that, takes him up and throws him into the sea.
  // When one of them is gone the other cries out over him; and after that he is never jolly again, only angry and
  // fouling by turns, and quicker.
  FOES.subahu = { hp: 30000, dmg: [110, 140], speed: 2.0, reach: 5, swing: 1.3, radius: 1.2, mass: 0, aimY: 3.2, barY: 5.6, hitR: 1.2, hitH: 4.8 };
  FOES.maricha = { hp: 18000, dmg: [60, 80], speed: 3.0, reach: 4.4, swing: 1.3, radius: 0.85, mass: 0, aimY: 3.0, barY: 5.2, hitR: 0.9, hitH: 4.4 };
  const FT = { anger: 0.05, foulT: 8, foulStop: 0.03, stun: 3.6, chargeT: 6.5, rockHero: 90 };
  let FD = null;
  const told = {},
    tell = (k, txt, secs = 7) => {
      if (typeof bossSay !== 'function' || told[k]) return;
      told[k] = 1;
      bossSay(txt, secs);
    },
    upHeroes = () => (typeof HEROES === 'undefined' ? [] : HEROES.filter((h) => (h.hp === undefined || h.hp > 0) && h.group.visible)),
    hurtHero = (h, n, fx, fz) => {
      if (h.hp !== undefined) h.hp = Math.max(0, h.hp - Math.round(n));
      if (typeof heroHit === 'function') heroHit(h, fx, fz);
      puff(fV.set(h.group.position.x, h.group.position.y + 1.2, h.group.position.z), 0xff6a50, 14, 3, 0.35, 2);
    },
    // each runs at his mark, and slaps when he is on him
    runAt = (t, who, fast = 1) => {
      const su = t.C === SU;
      t.angry = true;
      t.dancing = false;
      t.overOn = t.over2On = false;
      t.mark = who && who.group ? who : null;
      t.mode = 'walk';
      t.to = who && who.group ? who.group.position : { x: who ? who.x : 0, z: who ? who.z : 0 };
      t.speed = (su ? 9 : 12) * fast;
      t.stride = su ? 0.8 : 1.0;
      t.wRate = 10;
      t.run = 1;
      t.arriveR = su ? 4.2 : 3.6;
      t.turnRate = 4.2;
      SND.snort(t, near(t.g.position));
      t.onArrive = (q) => {
        halt(q);
        q.act = { k: 'slap', u: 0, fresh: true, rate: fast };
      };
    },
    halt = (q) => {
      q.mode = 'idle';
      q.run = 0;
      q.speed = q.C === SU ? 2.0 : 3.0;
      q.stride = 0;
      q.onArrive = null;
      q.to = null;
      q.turnRate = 0;
    };
  function newDuo() {
    const D = { a: null, b: null, both: [], mode: 'idle', c: V3(), th: 0, beat: 0, lastBeat: -1, toss: null, rocks: [], goal: { x: 0, z: 0 }, goalR: 12, n: 0, fx: [], marks: [], own: true, fs: 'wait', ft: 0 };
    D.rk = new THREE.Mesh(ROCK_G, ROCK_M);
    D.rk.castShadow = true;
    D.rk.visible = false;
    scene.add(D.rk);
    // what the boulder is heaved at: the nearest guardian still standing, or failing one, the nearest wall
    D.pick = (D0, t) => {
      const P = t.g.position;
      let best = null,
        bd = 26;
      if (typeof STATUES !== 'undefined')
        for (const S0 of STATUES) {
          if (S0.dead || S0.hurt) continue;
          const l = Math.hypot(S0.x - P.x, S0.z - P.z);
          if (l < bd && l > 5) (bd = l), (best = { x: S0.x, z: S0.z, r: 2.2 });
        }
      if (!best && typeof WALLS !== 'undefined') {
        bd = 22;
        for (const W of WALLS) {
          if (W.dead) continue;
          const l = Math.hypot(W.x - P.x, W.z - P.z);
          if (l < bd && l > 5) (bd = l), (best = { x: W.x, z: W.z, r: 2.6 });
        }
      }
      return best;
    };
    D.onRock = (D0, at) => {
      if (typeof STATUES !== 'undefined') for (const S0 of STATUES) if (!S0.dead && !S0.hurt && Math.hypot(S0.x - at.x, S0.z - at.z) < 2.6) statueHurt(S0, 1e6);
      if (typeof WALLS !== 'undefined') for (const W of WALLS) if (!W.dead && Math.hypot(W.x - at.x, W.z - at.z) < W.len / 2 + 1.2) wallHurt(W, 1500, at.x, at.z);
      if (typeof LAMPS !== 'undefined' && typeof lampOut === 'function') for (const l of LAMPS) if (l.lit && Math.hypot(l.x - at.x, l.z - at.z) < 2) lampOut(l);
      if (typeof fireHurt === 'function' && Math.hypot(at.x, at.z) < 3) fireHurt(6);
      for (const h of upHeroes()) if (Math.hypot(h.group.position.x - at.x, h.group.position.z - at.z) < 3.2) hurtHero(h, FT.rockHero, at.x, at.z);
    };
    D.onSlap = (D0, t, h) => {
      const [lo, hi] = t.d.def.dmg;
      hurtHero(h, (lo + Math.random() * (hi - lo)) * (t.d.dmgK || 1), t.g.position.x, t.g.position.z);
    };
    // (the fire: so much for every second of Subahu's water on it, so much for each piece of what Maricha throws)
    D.onFoul = (D0, t, n) => {
      if (typeof fireHurt === 'function') fireHurt(t.C === SU ? 0.6 * n : 0.26 * n);
    };
    DUOS.push(D);
    return D;
  }
  function foe(C) {
    return (d, seed) => {
      const su = C === SU,
        tk = make(C, 0, 0, 0, d.g);
      d.tk = tk;
      tk.d = d;
      d.br = su;
      d.boss = su ? 'subahu' : 'maricha';
      d.k = d.sz = 1;
      d.def = Object.assign({}, FOES[d.boss]);
      d.mats = tk.mats;
      d.mat = tk.skin;
      d.mat2 = tk.sk;
      d.base = tk.skin.color.clone();
      d.rig = tk.rig;
      d.seed = seed;
      d.hp0 = d.hp = Math.round(d.def.hp * (d.hpK || 1));
      d.dead = 0;
      d.pw = 0;
      tk.took = 0;
      if (!FD || !DUOS.includes(FD) || FD[su ? 'a' : 'b']) FD = newDuo();
      const D = FD;
      D[su ? 'a' : 'b'] = tk;
      D.both.push(tk);
      tk.duo = D;
      tk.rockM = new THREE.Mesh(ROCK_G, ROCK_M);
      tk.rockM.visible = false;
      scene.add(tk.rockM);
      if (D.a && D.b) {
        D.a.other = D.b;
        D.b.other = D.a;
      }
      // (the pair is seen to once a frame, by whichever of them comes first)
      d.own = (dt) => {
        if (D.stamp !== T) {
          D.stamp = T;
          fight(D, dt);
        }
      };
      grunts.push(d);
    };
  }
  BOSS_MAKE.subahu = foe(SU);
  BOSS_MAKE.maricha = foe(MA);
  // one of them is out of it for good
  function gone(D, tk) {
    const d = tk.d;
    if (d.bar) scene.remove(d.bar.g);
    remove(tk);
    if (grunts.includes(d)) grunts.splice(grunts.indexOf(d), 1);
    if (dummies.includes(d)) dummies.splice(dummies.indexOf(d), 1);
    D.both = D.both.filter((t) => t !== tk);
    if (!D.both.length) {
      for (const r of D.rocks) scene.remove(r.m);
      for (const q of D.marks) scene.remove(q.m);
      for (const f of D.fx) scene.remove(f.g);
      scene.remove(D.rk);
      DUOS.splice(DUOS.indexOf(D), 1);
      if (FD === D) FD = null;
    }
  }
  function stunFoe(tk, n) {
    halt(tk);
    tk.act = null;
    tk.stun = n;
    tk.out = true;
    tk.over = tk.C.POUND;
    tk.overOn = true;
    tk.overRate = 8;
    ring(fV.set(tk.g.position.x, tk.g.position.y + 0.1, tk.g.position.z), 3, 0xfff0c0, 0.6);
  }
  function fight(D, dt) {
    D.ft += dt;
    // ----- what each takes
    for (const tk of [...D.both]) {
      const d = tk.d,
        su = tk.C === SU,
        P = tk.g.position;
      if (tk.dying) {
        // (Subahu burnt: he goes over on his face, lies, and wastes away)
        tk.dying += dt;
        halt(tk);
        tk.over = tk.C.POUND;
        tk.overOn = true;
        tk.fall = ss(0.7, 1.6, tk.dying);
        tk.dis = ss(3.4, 5, tk.dying);
        if (Math.random() < dt * 14) puff(fV.set(P.x + (Math.random() - 0.5) * 2, P.y + 0.5 + Math.random() * 2, P.z + (Math.random() - 0.5) * 2), Math.random() < 0.6 ? 0xff7a20 : 0x3a3030, 2, 0.8, 0.8, -2.5, 0.3);
        if (tk.dying > 5.1) {
          gone(D, tk);
          if (D.both.length) bereave(D, null), (D.fs = 'grief'), (D.ft = 0);
        }
        continue;
      }
      if (d.flung) {
        // (Maricha, taken up by the Manavastra: he is in the air, and will not be seen again)
        tk.thrown = (tk.thrown || 0) + dt;
        halt(tk);
        if (tk.thrown > 1.9) {
          puff(fV.copy(P), 0xbfe6ff, 60, 8, 0.9, 0, 1);
          tell('margone', 'Maricha is thrown a hundred yojanas, into the sea.', 7);
          d.dead = 1;
          gone(D, tk);
          if (D.both.length) bereave(D, null), (D.fs = 'grief'), (D.ft = 0);
        }
        continue;
      }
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
      const burning = typeof zones !== 'undefined' && zones.some((z) => Math.hypot(P.x - z.x, P.z - z.z) < z.r + d.def.radius);
      if (burning) got += (su ? 520 : 260) * dt;
      tk.burning = burning;
      if (got > 0) {
        const n = got * (tk.stun > 0 ? 2 : D.fs === 'foul' ? 1.5 : 1);
        d.hp -= n;
        tk.took += n;
        if (blow) tk.fw = Math.max(tk.fw, 0.5);
      }
      if (su && d.hp < 1) {
        // (at the last of his strength: nothing but fire ends him)
        if (burning) {
          d.hp = 0;
          d.dead = 0.0001;
          tk.dying = 0.001;
          tk.out = true;
          tk.act = null;
          SND.wail(tk, 1);
          tell('subdead', 'Subahu burns.', 6);
          continue;
        }
        d.hp = 1;
        tell('subfire', 'Subahu will not fall to arrows. Only the Agneyastra ends him: press 2.', 10);
      }
      if (!su && d.hp < 1) {
        d.hp = 1;
        if (!d.down) {
          d.down = true;
          tk.out = true;
          tk.act = null;
          halt(tk);
          tell('mardown', 'Maricha will not die. Only the Manavastra can end it: press 4.', 12);
        }
      }
      if (d.down) {
        // (on his knees, swaying: he cannot be killed, and he cannot get up)
        halt(tk);
        tk.angry = false;
        tk.dancing = false;
        tk.over = tk.C.WAIL;
        tk.overOn = true;
        tk.overRate = 3;
        if (Math.random() < dt * 8) puff(fV.set(P.x + (Math.random() - 0.5), P.y + 1 + Math.random() * 2.5, P.z + (Math.random() - 0.5)), 0xbfe6ff, 1, 0.6, 0.5, -1, 0.2);
      }
      if (tk.stun > 0) {
        tk.stun -= dt;
        tk.over = tk.C.POUND;
        tk.overOn = true;
        if (Math.random() < dt * 6) puff(tk.headG.getWorldPosition(fV).setY(fV.y + 1), 0xfff0a0, 1, 1.2, 0.6, -1, 0.8);
        if (tk.stun <= 0) {
          tk.out = false;
          tk.overOn = false;
          tk.did = true;
        }
      }
      // (where a shot at him is aimed, and his health over his head once he has been hurt)
      d.def.aimY = Math.max(1.2, tk.rig.bone.chest.getWorldPosition(fV).y - P.y);
      if (d.hp < d.hp0) {
        if (!d.bar) {
          const bg = new THREE.Sprite(HPBG),
            fg = new THREE.Sprite(HPFG),
            b2 = new THREE.Group();
          bg.scale.set(2.7, 0.22, 1);
          fg.center.set(0, 0.5);
          fg.renderOrder = 11;
          bg.renderOrder = 10;
          b2.add(bg, fg);
          scene.add(b2);
          d.bar = { g: b2, fg };
          tk.barV = 1;
        }
        tk.headG.getWorldPosition(fV);
        d.bar.g.position.set(fV.x, fV.y + (su ? 1.5 : 2.2), fV.z);
        d.bar.fg.position.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(-1.3);
        tk.barV += (Math.max(0, d.hp) / d.hp0 - tk.barV) * Math.min(1, dt * 7);
        d.bar.fg.scale.set(2.6 * tk.barV, 0.15, 1);
      }
    }
    if (!D.both.length) return;
    // ----- what they are doing
    const act = D.both.filter((t) => !t.out && !t.dying && !t.d.flung),
      pairUp = act.length === 2 && !act.some((t) => t.bereft),
      fast = pairUp ? 1 : 1.25,
      to = (fs) => {
        D.fs = fs;
        D.ft = 0;
        for (const t of act) {
          t.took = 0;
          t.did = false;
        }
      };
    if (D.fs === 'wait') {
      // (they are both here: it begins)
      if (D.a && D.b) {
        tell('sons', 'Subahu and Maricha, the sons of Tataka. They dance; and what they throw, breaks.', 8);
        setMode(D, 'dance');
        to('dance');
      } else if (D.ft > 4) to('angry');
    } else if (D.fs === 'grief') {
      // (one is gone: the other cries out over him, and nothing else, until he has done)
      const t = act[0];
      if (t && !t.act) to('angry');
    } else if (D.fs === 'dance') {
      if (!pairUp) to('angry');
      else if (act.some((t) => t.took > t.d.hp0 * FT.anger)) {
        tell('angry', 'They are angry. Step out of their way; or stand where they must run onto your mace-bearers.', 8);
        setMode(D, 'angry');
        to('angry');
      }
    } else if (D.fs === 'angry') {
      // (a moment of glaring and stamping; and then each is off at his man)
      if (D.mode !== 'angry' && D.mode !== 'charge') setMode(D, 'angry');
      for (const t of act) {
        t.angry = true;
        t.dancing = false;
      }
      if (D.ft > 1.1 / fast) {
        const hs = upHeroes();
        if (!hs.length) to('foul');
        else {
          D.mode = 'charge';
          act.forEach((t, i) => {
            const rama = typeof RAMA !== 'undefined' && hs.includes(RAMA) ? RAMA : hs[0],
              lak = typeof LAK !== 'undefined' && hs.includes(LAK) ? LAK : hs[0],
              // (alone, at whoever is nearest)
              nearest = hs.reduce((p, h) => (h.group.position.distanceTo(t.g.position) < p.group.position.distanceTo(t.g.position) ? h : p), hs[0]);
            runAt(t, pairUp ? (t.C === SU ? rama : lak) : nearest, fast);
          });
          to('charge');
        }
      }
    } else if (D.fs === 'charge') {
      for (const t of act) {
        if (t.did) continue;
        const P = t.g.position;
        if (t.mode === 'walk') {
          // what is in his way as he runs: a wall goes down; a mace-bearer stops him; and fire stops Subahu
          if (typeof WALLS !== 'undefined')
            for (const W of WALLS) {
              if (W.dead) continue;
              const t0 = cl((P.x - W.x) * W.ux + (P.z - W.z) * W.uz, -W.len / 2, W.len / 2);
              if (Math.hypot(P.x - W.x - W.ux * t0, P.z - W.z - W.uz * t0) < 1.7) {
                wallHurt(W, 1e6, P.x, P.z);
                SND.thud(near(P));
                quake(0.35, P);
              }
            }
          let stopped = t.C === SU && t.burning;
          if (typeof STATUES !== 'undefined')
            for (const S0 of STATUES) {
              if (S0.dead || S0.hurt || Math.hypot(S0.x - P.x, S0.z - P.z) > (S0.r || 0.8) + 1.9) continue;
              if (S0.kind === 'tower') statueHurt(S0, 1e6);
              else {
                puff(fV.set(S0.x, S0.y + 2, S0.z), 0xfff0c8, 50, 7, 0.6, 4, 0.8);
                t.d.hp -= 450;
                stopped = true;
              }
            }
          if (stopped) {
            SND.thud(near(P));
            quake(0.45, P);
            tell('stunned', 'Stopped dead, and stunned. Strike now: he is hurt double.', 6);
            stunFoe(t, FT.stun);
          }
        } else if (!t.act && !t.stun) t.did = true;
      }
      if (act.every((t) => t.did) || D.ft > FT.chargeT) {
        for (const t of act) halt(t);
        to('foul');
      }
    } else if (D.fs === 'foul') {
      if (D.mode !== 'foul') {
        tell('foul', 'They foul the fire from where they stand. They are standing still: strike now.', 8);
        const keep = D.both;
        D.both = act;
        setMode(D, 'foul');
        D.both = keep;
        for (const t of act) t.angry = false;
      }
      // (hurt enough, or long enough at it, they leave off)
      if (D.ft > (pairUp ? FT.foulT : 5.5) || act.some((t) => t.took > t.d.hp0 * FT.foulStop)) {
        if (pairUp) {
          setMode(D, 'dance');
          to('dance');
        } else to('angry');
      }
    }
    // (those who are out of it are held as they are, whatever the rest are set to do)
    for (const t of D.both)
      if (t.out) {
        t.dancing = false;
        t.glee = false;
        t.mode = 'idle';
        t.overOn = true;
        if (t.stream) t.stream.visible = false;
      }
    duoUpdate(D, dt);
  }
  // (begun by hand, in the workshop: the pair as they are in the level, there and then)
  function fightAt(x, z) {
    const a = spawn(0, 'subahu', V3(x - 5, 0, z)),
      b = spawn(0, 'maricha', V3(x + 5, 0, z));
    return a && b ? a.tk.duo : null;
  }
  setTimeout(() => (build(SU), build(MA)), 5000);
  // (a fight called off, in the workshop)
  const endFight = (D) => {
    for (const t of [...D.both]) gone(D, t);
  };
  return { pair, update, duoUpdate, cmd, setMode, bereave, removeDuo, fightAt, endFight, make, remove, step, DUOS, ALL, SU, MA, SND, BPM };
})();
