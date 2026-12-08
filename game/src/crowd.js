// EMBER DERBY — crowd reaction and banners. One job: how the stands feel.
// The stands ring the pitch; a goal makes them wave and the noise swell.
(function () {
  'use strict';
  var C = window.ED_CONFIG;

  var crowd = {
    level: 0.25, // 0 quiet .. 1 roaring
    wave: 0,     // wave animation phase, 0 = still
    banner: null,

    cheer: function (game) {
      crowd.level = 1;
      crowd.wave = 1;
      crowd.banner = { text: 'GOAL!', sub: game.goalInfo ? game.goalInfo.teamName : '', t: 2.6 };
    },

    // Ease the noise back down and let the wave settle.
    step: function (dt) {
      crowd.level += (0.25 - crowd.level) * dt * 0.5;
      if (crowd.wave > 0) crowd.wave = Math.max(0, crowd.wave - dt * 0.4);
      if (crowd.banner) {
        crowd.banner.t -= dt;
        if (crowd.banner.t <= 0) crowd.banner = null;
      }
    },

    // Per-fan excitement: fans near the ball jump higher when the crowd roars.
    fanJump: function (i, t, ballX) {
      var near = 1 - Math.min(1, Math.abs((i % 40) * 32 - ballX) / 700);
      return crowd.level * near * (6 + 4 * Math.sin(t * 9 + i * 1.7));
    }
  };
  window.ED_CROWD = crowd;
})();
