// EMBER DERBY — AI: teammate runs, opponent pressing and marking, keeper dives.
// One job: decide where the nine computer-controlled players run each frame.
(function () {
  'use strict';
  var C = window.ED_CONFIG;
  var PH = window.ED_PHYSICS;

  function toward(p, tx, ty, dt, speed) {
    var dx = tx - p.x, dy = ty - p.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < 4) return;
    PH.movePlayer(p, dx / d, dy / d, dt, false);
    // Cap AI speed a touch below the human sprint so pressing is fair.
    var sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    var cap = Math.min(speed, C.walkSpeed * 0.98);
    if (sp > cap) { p.vx = p.vx / sp * cap; p.vy = p.vy / sp * cap; }
  }

  function homeOf(p) { return p.home; }

  var ai = {
    // A teammate without the ball: push into space ahead of the play.
    teammateRun: function (p, game, dt) {
      var b = game.ball;
      var attackRight = p.team === 'home';
      var dir = attackRight ? 1 : -1;
      // Run toward the gap between the ball and the opponent goal.
      var tx = homeOf(p).x + dir * 130 + (b.x - homeOf(p).x) * 0.25;
      var ty = homeOf(p).y + (b.y - homeOf(p).y) * 0.35;
      // Stay onside-ish: never drift past the deepest defender line.
      var pt = C.pitch;
      tx = PH.clamp(tx, pt.x + 30, pt.x + pt.w - 30);
      ty = PH.clamp(ty, pt.y + 24, pt.y + pt.h - 24);
      toward(p, tx, ty, dt, C.walkSpeed * 0.9);
    },

    // An opponent without the ball: the nearest presses, the rest mark.
    opponentRun: function (p, game, dt) {
      var b = game.ball;
      var carrier = game.possession;
      if (carrier && carrier.team === 'home' && p.role !== 'keeper') {
        var d = PH.dist(p.x, p.y, b.x, b.y);
        var nearest = window.ED_MATCH.nearestAwayToBall(game);
        if (p === nearest && d < C.pressRadius * 1.6) {
          toward(p, b.x, b.y, dt, C.walkSpeed); // press the carrier
          return;
        }
        // Mark the nearest Rover, staying goal-side of them.
        var mark = window.ED_MATCH.nearestHomeTo(game, p);
        if (mark) {
          var gx = p.team === 'away' ? C.pitch.x : C.pitch.x + C.pitch.w;
          var mx = mark.x + (gx - mark.x) * 0.22;
          var my = mark.y + (C.pitch.y + C.pitch.h / 2 - mark.y) * 0.15;
          toward(p, mx, my, dt, C.walkSpeed * 0.9);
          return;
        }
      }
      toward(p, homeOf(p).x, homeOf(p).y, dt, C.walkSpeed * 0.8);
    },

    // Keeper: shuffle along the goal line, dive at a fast incoming shot.
    keeperRun: function (p, game, dt) {
      var b = game.ball;
      var pt = C.pitch;
      var ownX = p.team === 'home' ? pt.x + 14 : pt.x + pt.w - 14;
      var cy = pt.y + pt.h / 2;
      // Track the ball's line, staying between ball and goal centre.
      var ty = cy + (b.y - cy) * 0.42;
      ty = PH.clamp(ty, cy - C.goalHalf + 8, cy + C.goalHalf - 8);
      // Dive: a shot travelling fast toward this goal pulls the keeper across.
      var incoming = (p.team === 'home' ? b.vx < -260 : b.vx > 260) &&
        Math.abs(b.y - cy) < C.goalHalf + 60;
      if (incoming && Math.abs(b.x - ownX) < 420) {
        toward(p, ownX, b.y, dt, C.keeperDive);
        p.diving = true;
      } else {
        p.diving = false;
        toward(p, ownX, ty, dt, C.walkSpeed * 0.85);
      }
    },

    // Decide the steering target for a computer player each frame.
    step: function (p, game, dt) {
      if (p.role === 'keeper') { ai.keeperRun(p, game, dt); return; }
      if (game.possession && game.possession.team === p.team) {
        if (p.team === 'home' && p !== game.controlled) ai.teammateRun(p, game, dt);
        else if (p.team === 'away') ai.opponentRun(p, game, dt);
      } else if (p.team === 'away') {
        ai.opponentRun(p, game, dt);
      } else if (p !== game.controlled) {
        ai.teammateRun(p, game, dt);
      }
    }
  };
  window.ED_AI = ai;
})();
