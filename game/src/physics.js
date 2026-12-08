// EMBER DERBY — ball and player physics: movement, collisions, shot arc.
// One job: where things are and how fast they move. No rules, no rendering.
(function () {
  'use strict';
  var C = window.ED_CONFIG;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }

  var physics = {
    clamp: clamp,
    dist: dist,

    // Move a player by an input vector for dt seconds, with sprint speed.
    movePlayer: function (p, mx, my, dt, sprinting) {
      var top = sprinting ? C.sprintSpeed : C.walkSpeed;
      p.vx += mx * C.accel * dt;
      p.vy += my * C.accel * dt;
      var sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (sp > top) { p.vx = p.vx / sp * top; p.vy = p.vy / sp * top; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      // Keep players on the pitch (keepers may step into the goal mouth).
      var pt = C.pitch;
      p.x = clamp(p.x, pt.x - 8, pt.x + pt.w + 8);
      p.y = clamp(p.y, pt.y + 4, pt.y + pt.h - 4);
      // Friction when no input.
      if (mx === 0 && my === 0) { p.vx *= C.friction; p.vy *= C.friction; }
    },

    // Advance the ball: roll, bounce off the pitch edges, arc in the air.
    moveBall: function (b, dt) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      if (b.z > 0) {
        b.vz -= 520 * dt; // gravity pulls a rising shot back down
        if (b.z <= 0) { b.z = 0; b.vz = 0; b.vx *= 0.55; b.vy *= 0.55; }
      }
      b.vx *= C.ballFriction;
      b.vy *= C.ballFriction;
      if (Math.abs(b.vx) < 4) b.vx = 0;
      if (Math.abs(b.vy) < 4) b.vy = 0;
      var pt = C.pitch;
      var inMouth = Math.abs(b.y - (pt.y + pt.h / 2)) < C.goalHalf;
      // Top / bottom walls always bounce; left / right bounce unless inside a goal mouth.
      if (b.y < pt.y + C.ballRadius) { b.y = pt.y + C.ballRadius; b.vy = Math.abs(b.vy) * 0.7; }
      if (b.y > pt.y + pt.h - C.ballRadius) { b.y = pt.y + pt.h - C.ballRadius; b.vy = -Math.abs(b.vy) * 0.7; }
      if (!inMouth) {
        if (b.x < pt.x + C.ballRadius) { b.x = pt.x + C.ballRadius; b.vx = Math.abs(b.vx) * 0.7; }
        if (b.x > pt.x + pt.w - C.ballRadius) { b.x = pt.x + pt.w - C.ballRadius; b.vx = -Math.abs(b.vx) * 0.7; }
      }
    },

    // Soft body collision between two players: push them apart.
    separatePlayers: function (a, b) {
      var dx = b.x - a.x, dy = b.y - a.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      var min = C.playerRadius * 2 - 2;
      if (d > 0 && d < min) {
        var push = (min - d) / 2, nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
      }
    },

    // Kick the ball toward a target point with a given speed and lift.
    kickToward: function (b, tx, ty, speed, lift) {
      var d = dist(b.x, b.y, tx, ty) || 1;
      b.vx = (tx - b.x) / d * speed;
      b.vy = (ty - b.y) / d * speed;
      b.vz = lift || 0;
      var bs = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (bs > C.ballMaxSpeed) { b.vx *= C.ballMaxSpeed / bs; b.vy *= C.ballMaxSpeed / bs; }
    },

    // Is the ball close enough for a player to control it?
    canControl: function (p, b) {
      return b.z < 26 && dist(p.x, p.y, b.x, b.y) < C.playerRadius + C.ballRadius + 6;
    }
  };
  window.ED_PHYSICS = physics;
})();
