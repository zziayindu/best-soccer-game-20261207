// EMBER DERBY — passing, shooting, power bar, stamina and SECOND WIND.
// One job: turn a button press into a pass or a shot, and price the effort.
(function () {
  'use strict';
  var C = window.ED_CONFIG;
  var PH = window.ED_PHYSICS;

  function aimPoint(game) {
    // Mouse aim: the pass/shoot target follows the cursor. If the cursor
    // never moved, aim at the opponent goal mouth.
    var m = window.ED_INPUT.mouse;
    if (m.x === 640 && m.y === 360 && !m.down && !m.clicked) {
      var pt = C.pitch;
      return { x: pt.x + pt.w + 10, y: pt.y + pt.h / 2 };
    }
    return { x: m.x, y: m.y };
  }

  function bestPassTarget(game, from) {
    // The teammate best placed in the aim direction: most aligned, then nearest.
    var aim = aimPoint(game);
    var ax = aim.x - from.x, ay = aim.y - from.y;
    var al = Math.sqrt(ax * ax + ay * ay) || 1;
    ax /= al; ay /= al;
    var best = null, bestScore = -1;
    game.players.forEach(function (p) {
      if (p.team !== 'home' || p === from || p.role === 'keeper') return;
      var dx = p.x - from.x, dy = p.y - from.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var align = (dx / d) * ax + (dy / d) * ay;
      var score = align * 2 - d / 900;
      if (score > bestScore) { bestScore = score; best = p; }
    });
    return best;
  }

  var passing = {
    // Current pass target, for the on-pitch indicator.
    target: null,

    updateTarget: function (game) {
      var c = game.controlled;
      passing.target = (game.possession === c && c) ? bestPassTarget(game, c) : null;
    },

    // J or click: pass to the teammate in the aim direction.
    pass: function (game) {
      var from = game.controlled;
      if (game.possession !== from) return false;
      var to = bestPassTarget(game, from);
      if (!to) return false;
      var lead = 0.22; // lead the receiver so the pass travels into space
      var tx = to.x + to.vx * lead, ty = to.y + to.vy * lead;
      PH.kickToward(game.ball, tx, ty, C.passSpeed, 0);
      game.possession = null;
      game.noTouch = from;
      game.passGrace = 0.3;
      game.stats.passes++;
      game.stats.passAttempts++;
      game.lastPasser = from;
      game.passChain = (game.passChain || 0) + 1;
      game.feed.push(from.name.split(' ')[0] + ' → ' + to.name.split(' ')[0] + '  PASS');
      window.ED_AUDIO.thump(0.5);
      return true;
    },

    // K or hold Space: charge, then release a shot with a rising arc.
    // power is 0..1; returns the shot description for the banner/feed.
    shoot: function (game, power) {
      var from = game.controlled;
      if (game.possession !== from) return null;
      var pt = C.pitch;
      var goalX = pt.x + pt.w + 10;
      var goalY = pt.y + pt.h / 2 + (window.ED_INPUT.mouse.y - (pt.y + pt.h / 2)) * 0.35;
      var speed = C.shotSpeed * (0.55 + 0.45 * power);
      var lift = C.shotRise * power;
      PH.kickToward(game.ball, goalX, goalY, speed, lift);
      game.possession = null;
      game.noTouch = from;
      game.passGrace = 0.3;
      game.stats.shots++;
      game.shotPower = 0;
      game.shotInFlight = { power: power, from: from, t: 0 };
      window.ED_AUDIO.thump(1);
      return { power: power, long: PH.dist(from.x, from.y, goalX, goalY) > 420 };
    },

    // Sprinting drains stamina; a full bar banks one SECOND WIND burst.
    spendStamina: function (p, dt, sprinting) {
      if (sprinting && (p.vx !== 0 || p.vy !== 0)) {
        p.stamina = Math.max(0, p.stamina - C.sprintDrain * dt);
        if (p.stamina <= 0) p.windReady = false;
      } else {
        p.stamina = Math.min(C.staminaMax, p.stamina + C.staminaRegen * dt);
        if (p.stamina >= C.staminaMax) p.windReady = true;
      }
      // SECOND WIND: at a full bar the next sprint gets a burst of speed.
      if (p.windReady && sprinting && p.stamina >= C.staminaMax - 1) {
        p.stamina = C.staminaMax - C.secondWindBonus;
        p.windReady = false;
        p.windBurst = 0.9; // seconds of extra pace
      }
      if (p.windBurst > 0) p.windBurst -= dt;
    },

    // Sprint speed with a SECOND WIND burst applied.
    sprintTop: function (p) {
      return p.windBurst > 0 ? C.sprintSpeed + 55 : C.sprintSpeed;
    }
  };
  window.ED_PASSING = passing;
})();
