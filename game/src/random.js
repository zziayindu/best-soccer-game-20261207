// EMBER DERBY — seeded random numbers. Deterministic replays for screenshots.
(function () {
  'use strict';
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  window.ED_RNG = {
    create: mulberry32,
    // Pick one item from an array with a given rng function.
    pick: function (rng, arr) { return arr[Math.floor(rng() * arr.length)]; },
    // Random float in [lo, hi).
    range: function (rng, lo, hi) { return lo + rng() * (hi - lo); }
  };
})();
