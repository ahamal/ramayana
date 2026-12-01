'use strict';
// The six nights of the rite, as numbers: who comes each night and how strong, what each dawn pays, and what the brothers'
// powers are. (This file comes before the level, which reads it; the board at plan/six-nights.html is the same plan drawn.)
//
// A night is a list of waves; a wave is a list of [kind, how many, side, seconds after the wave begins]. A side is a number of
// quarter turns from the side the night's first wave came from, which is drawn afresh each night.
//   night 1   one side at a time: foot soldiers, pishachas, runners, a brute to end
//   night 2   two opposite sides together, and the first archers
//   night 3   a short host, then Tataka from the other side
//   night 4   three sides: defilers over the walls, stone-hurlers beyond the guards' reach. Everything 2.4 times as strong
//   night 5   all four sides, the longest, the brutes in pairs. 2.3 times
//   night 6   the host 3.8 times as strong, then Subahu and Maricha together
// (those figures were set by trials of the whole campaign with nobody at the keys: see tools/sim.js. At 2, nothing reached
// the fire on night 5; at 2.7 the fire went out. They are where a trial loses some of the fire and no more)
// Rank: `hp` multiplies a demon's health and `dmg` what his blows do (less steeply, or the brothers could not stand a blow).
const NIGHTS = [
  {
    name: 'The first watch',
    hp: 1,
    dmg: 1,
    waves: [
      [['grunt', 2, 0, 0], ['grunt', 2, 0, 5]],
      [['pish', 4, 1, 0], ['pish', 4, 1, 6]],
      [['grunt', 3, 2, 0], ['runner', 2, 2, 3], ['grunt', 3, 2, 7]],
      [['pish', 4, 3, 0], ['brute', 1, 3, 3], ['runner', 2, 3, 6]],
      [['grunt', 4, 0, 0], ['brute', 1, 0, 4]],
    ],
  },
  {
    name: 'Two fronts',
    hp: 1,
    dmg: 1,
    waves: [
      [['grunt', 3, 0, 0], ['grunt', 3, 2, 0], ['archer', 2, 0, 5]],
      [['pish', 4, 1, 0], ['pish', 4, 3, 0], ['runner', 2, 1, 5], ['runner', 2, 3, 5]],
      [['grunt', 4, 0, 0], ['grunt', 4, 2, 0], ['archer', 2, 2, 4], ['brute', 1, 0, 6]],
      [['pish', 4, 0, 0], ['pish', 4, 2, 0], ['brute', 1, 2, 3], ['runner', 2, 0, 6]],
      [['grunt', 3, 1, 0], ['grunt', 3, 3, 0], ['archer', 2, 1, 4], ['brute', 1, 1, 6], ['brute', 1, 3, 6]],
    ],
  },
  {
    name: 'Tataka',
    hp: 1,
    dmg: 1,
    waves: [
      [['grunt', 4, 0, 0], ['pish', 4, 0, 4], ['hurler', 1, 0, 6]],
      [['pish', 6, 0, 0], ['grunt', 4, 1, 3], ['hurler', 1, 1, 5]],
      [['grunt', 4, 3, 0], ['pish', 6, 3, 3], ['hurler', 1, 3, 5]],
      [['tataka', 1, 2, 0]],
    ],
  },
  {
    name: 'Filth from the sky',
    hp: 2.4,
    dmg: 1.5,
    waves: [
      [['grunt', 4, 0, 0], ['grunt', 4, 1, 2], ['defiler', 2, 2, 4]],
      [['archer', 3, 0, 0], ['archer', 3, 2, 0], ['runner', 4, 1, 3], ['grunt', 4, 1, 5]],
      [['hurler', 2, 0, 0], ['grunt', 4, 0, 2], ['defiler', 3, 1, 4], ['brute', 1, 2, 5]],
      [['grunt', 4, 2, 0], ['runner', 4, 0, 3], ['brute', 2, 1, 4], ['archer', 2, 1, 6]],
      [['hurler', 2, 2, 0], ['defiler', 3, 0, 2], ['grunt', 4, 1, 4], ['brute', 1, 0, 6]],
      [['grunt', 4, 0, 0], ['brute', 1, 2, 3]],
    ],
  },
  {
    name: 'The long night',
    hp: 2.3,
    dmg: 1.55,
    waves: [
      [['grunt', 5, 0, 0], ['grunt', 5, 2, 0], ['pish', 5, 1, 3], ['pish', 5, 3, 3]],
      [['archer', 3, 0, 0], ['archer', 3, 2, 0], ['runner', 3, 1, 0], ['runner', 3, 3, 0], ['brute', 1, 0, 5], ['brute', 1, 2, 5]],
      [['defiler', 3, 0, 0], ['defiler', 3, 2, 0], ['grunt', 5, 1, 2], ['grunt', 5, 3, 2], ['hurler', 2, 1, 5]],
      [['pish', 5, 0, 0], ['pish', 5, 1, 0], ['pish', 5, 2, 0], ['pish', 5, 3, 0], ['brute', 2, 3, 4]],
      [['hurler', 2, 0, 0], ['hurler', 2, 2, 0], ['archer', 3, 1, 2], ['archer', 3, 3, 2], ['grunt', 5, 0, 4], ['grunt', 5, 2, 4]],
      [['defiler', 3, 1, 0], ['defiler', 3, 3, 0], ['runner', 3, 0, 2], ['runner', 3, 2, 2], ['brute', 2, 1, 4], ['brute', 2, 3, 4], ['hurler', 2, 3, 6]],
      [['grunt', 5, 0, 0], ['grunt', 5, 1, 0], ['brute', 1, 0, 4], ['brute', 1, 2, 4]],
    ],
  },
  {
    name: 'The sixth night',
    hp: 3.8,
    dmg: 1.9,
    waves: [
      [['grunt', 4, 0, 0], ['grunt', 4, 1, 0], ['grunt', 4, 2, 0], ['grunt', 4, 3, 0], ['pish', 6, 0, 4], ['pish', 6, 2, 4]],
      [['archer', 3, 1, 0], ['archer', 3, 3, 0], ['defiler', 4, 0, 2], ['brute', 1, 0, 4], ['brute', 1, 2, 4], ['hurler', 2, 2, 5]],
      [['grunt', 4, 0, 0], ['grunt', 4, 2, 0], ['pish', 6, 1, 2], ['pish', 6, 3, 2], ['hurler', 2, 1, 4], ['brute', 1, 1, 5], ['brute', 1, 3, 5]],
      [['grunt', 4, 1, 0], ['grunt', 4, 3, 0], ['archer', 4, 0, 3], ['defiler', 4, 2, 3], ['hurler', 2, 3, 5], ['brute', 2, 0, 6]],
      // (the two of them together, out of the same side of the forest)
      [['subahu', 1, 0, 0], ['maricha', 1, 0, 0]],
    ],
  },
];
const LAST_NIGHT = NIGHTS.length,
  nightOf = (day) => NIGHTS[Math.max(1, Math.min(day, LAST_NIGHT)) - 1];
// What a dawn pays, by the number of the day that is dawning (so [3] is paid on the third morning):
//   wood, stone   the workers' day, paid whole whatever they were seen to carry
//   offer         what the valley sends as word of the rite spreads, in full only if the fire ended the night above three quarters
//   merit         what the brahmins' chanting has earned for the brothers' powers
const DAWN = { wood: 12, stone: 4, offer: [0, 0, 0, 8, 32, 80, 176], merit: [0, 0, 0, 2, 4, 8, 16], hoard: 20 };
// A demon of a later night: stronger by the night's rank, a little bigger, and darker, with a dull red in him
let SPAWN_K = 1;
function rankUp(d, hp, dmg) {
  if (!d) return;
  // (his health is set when he first moves: see the enemies)
  d.hpK = hp;
  d.dmgK = dmg;
  d.rank = hp >= 3 ? 3 : hp >= 2 ? 2 : 1;
  if (d.rank < 2 || !d.mats) return;
  for (const m of d.mats)
    if (m.color && m.emissive) {
      m.color.multiplyScalar(d.rank > 2 ? 0.72 : 0.84);
      m.emissive.setHex(d.rank > 2 ? 0x4a0a06 : 0x2a0806);
    }
}
// The brothers' powers: what has been earned and what has been taken. (The powers themselves are in powers.js.)
const POWER = { merit: 0, spent: 0, open: false };
