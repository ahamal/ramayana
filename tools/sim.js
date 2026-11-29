// A trial of the campaign, for tuning: plays whole nights of Level 1 with nobody at the keys.
// It is not part of the game. Load the level at a later morning (level1.html?dev&skip=saved&plan=0&day=2), then in the
// console:   const s = document.createElement('script'); s.src = 'tools/sim.js'; document.head.append(s);
//            SIM.camp(30000)      plays on, night after night, for up to that many frames, and returns what happened
// Each morning it stands the example build of the plan board on the plinths (ignoring coins) and takes powers in a fixed
// order. By night the brothers stand where they are: Rama shoots on his own and looses the fire astra at the thickest of
// what is in reach whenever he can; Lakshmana does as he does when left alone. Nothing is drawn, so a night takes seconds.
// What it reports for each night: how long it took, how low the fire went, the brothers' health at the end, and how many
// statues and walls still stood. It is a floor, not a player: someone at the keys moves, aims and uses every astra.
const SIM = (() => {
  const draw = composer.render.bind(composer),
    fast = (on) => (composer.render = on ? () => {} : draw),
    run = (n, each) => {
      const t0 = performance.now() + (SIM.off = (SIM.off || 0) + 1e7);
      for (let i = 0; i < n; i++) {
        frame(t0 + i * 33);
        if (each && each(i)) break;
      }
    },
    // [pair, level] to reach on each morning
    BUYS = { 2: [[0, 1]], 3: [[1, 1], [2, 1]], 4: [[3, 1], [4, 1], [0, 2], [1, 2]], 5: [[5, 1], [6, 1], [7, 1], [2, 2], [3, 2], [0, 3]], 6: [[4, 2], [5, 2], [6, 2], [7, 2], [1, 3], [2, 3]] },
    PICK = [[1, 0], [0, 0], [5, 0], [1, 1], [2, 0], [2, 1], [3, 0], [6, 0], [0, 1], [4, 0], [7, 0], [0, 2], [6, 1], [1, 2], [5, 1], [4, 1], [3, 1], [6, 2], [7, 1]],
    prep = () => {
      const d = dayN();
      if (POWER.el) document.querySelector('#powers button').click();
      for (let dd = 2; dd <= d; dd++) for (const [pair, lv] of BUYS[dd] || []) for (const q of FORT.slots.filter((s) => s.pair === pair)) while (q.lv < lv) slotBuilt(q);
      for (const [i, j] of PICK) powerTake(i, j);
      CALM = false;
      return FORT.slots.map((q) => q.lv).join('');
    },
    cast = () => {
      if (RAMA.mp < 25 || RAMA.hp <= 0) return;
      const P = RAMA.group.position;
      let b = null,
        bs = 0;
      for (const d of WAVE.live) {
        if (d.dead || d.flung) continue;
        if (Math.hypot(d.g.position.x - P.x, d.g.position.z - P.z) > 15) continue;
        const sc = (d.boss ? 50 : d.br ? 20 : 1) + WAVE.live.filter((o) => !o.dead && Math.hypot(o.g.position.x - d.g.position.x, o.g.position.z - d.g.position.z) < 2.5).length;
        if (sc > bs) (bs = sc), (b = d);
      }
      if (b && bs >= 3) {
        agniHit(b.g.position.clone());
        RAMA.mp -= 25;
        SIM.casts++;
      }
    },
    night = (max) => {
      const d0 = dayN(),
        st = SIM.st || (SIM.st = { fireMin: 100, t0: T, on: false }),
        over = () => !!(dayN() !== d0 || NIGHT.lost || NIGHT.end);
      if (!NIGHT.on && !st.on) {
        nightStart();
        st.on = true;
        st.t0 = T;
      }
      fast(true);
      try {
        run(max, (i) => {
          st.fireMin = Math.min(st.fireMin, FIRE.hp);
          // (brought to nothing, Maricha is ended as a player would end him)
          if (i % 30 === 0) {
            cast();
            for (const d of WAVE.live) if (d.down && !d.flung && !d.dead) fling(d, V3(1, 0, 0), 17, 13);
          }
          return over();
        });
      } finally {
        fast(false);
      }
      const out = { night: d0, done: over(), lost: !!NIGHT.lost, secs: (T - st.t0) | 0, wave: WAVE.i, alive: WAVE.live.filter((x) => !x.dead).length, fireMin: st.fireMin | 0, rama: RAMA.hp | 0, lak: LAK.hp | 0, statues: STATUES.filter((s) => !s.dead).length + '/' + STATUES.length, walls: FORT.walls.filter((w) => !w.dead).length + '/' + FORT.walls.length, casts: SIM.casts };
      if (out.done) SIM.st = null;
      return out;
    },
    camp = (budget) => {
      const res = [];
      if (!SIM.ready) {
        run(60);
        res.push(prep());
        SIM.ready = true;
      }
      while (budget > 0 && !NIGHT.lost && !NIGHT.end) {
        const r = night(Math.min(6000, budget));
        budget -= 6000;
        if (r.done) {
          res.push(r);
          if (NIGHT.lost || NIGHT.end) break;
          fast(true);
          run(120);
          fast(false);
          res.push(prep());
        } else if (budget <= 0) res.push({ partial: r });
      }
      return res;
    };
  return { camp, night, prep, run, fast, casts: 0 };
})();
