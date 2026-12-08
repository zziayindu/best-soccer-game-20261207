// EMBER DERBY — render the pitch: grass, markings, goals, floodlight glow.
// One job: draw everything that is not a player, the ball, the HUD or a screen.
(function () {
  'use strict';
  var C = window.ED_CONFIG;

  function stripe(ctx, pt) {
    // Mown stripes, alternating light and dark green.
    var n = 11;
    for (var i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2f8f3a' : '#2a7f33';
      ctx.fillRect(pt.x + (pt.w / n) * i, pt.y, pt.w / n + 1, pt.h);
    }
  }

  function lines(ctx, pt) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(pt.x, pt.y, pt.w, pt.h);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(pt.x + pt.w / 2, pt.y);
    ctx.lineTo(pt.x + pt.w / 2, pt.y + pt.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pt.x + pt.w / 2, pt.y + pt.h / 2, 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(pt.x + pt.w / 2, pt.y + pt.h / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    [0, 1].forEach(function (side) {
      var x0 = side === 0 ? pt.x : pt.x + pt.w;
      var dir = side === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(x0, x0 + dir * 150), pt.y + 110, 150, pt.h - 220);
      ctx.strokeRect(Math.min(x0, x0 + dir * 62), pt.y + 190, 62, pt.h - 380);
      ctx.beginPath();
      ctx.arc(x0 + dir * 105, pt.y + pt.h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    // Corner arcs.
    [[pt.x, pt.y], [pt.x + pt.w, pt.y], [pt.x, pt.y + pt.h], [pt.x + pt.w, pt.y + pt.h]]
      .forEach(function (c, i) {
        ctx.beginPath();
        ctx.arc(c[0], c[1], 14, i === 0 ? 0 : i === 1 ? Math.PI / 2 : i === 2 ? -Math.PI / 2 : Math.PI, i === 0 ? Math.PI / 2 : i === 1 ? Math.PI : i === 2 ? 0 : -Math.PI / 2);
        ctx.stroke();
      });
  }

  function goal(ctx, pt, side) {
    var cy = pt.y + pt.h / 2;
    var x = side === 0 ? pt.x : pt.x + pt.w;
    var dir = side === 0 ? -1 : 1;
    // Net: white mesh in a shallow box behind the line.
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(Math.min(x, x + dir * C.goalDepth), cy - C.goalHalf, C.goalDepth, C.goalHalf * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(Math.min(x, x + dir * C.goalDepth), cy - C.goalHalf, C.goalDepth, C.goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (var i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + dir * (C.goalDepth * i / 5), cy - C.goalHalf);
      ctx.lineTo(x + dir * (C.goalDepth * i / 5), cy + C.goalHalf);
      ctx.stroke();
    }
    for (var j = 1; j < 4; j++) {
      ctx.beginPath();
      ctx.moveTo(x, cy - C.goalHalf + (C.goalHalf * 2 * j / 4));
      ctx.lineTo(x + dir * C.goalDepth, cy - C.goalHalf + (C.goalHalf * 2 * j / 4));
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 3, cy - C.goalHalf - 3, 6, 6);
    ctx.fillRect(x - 3, cy + C.goalHalf - 3, 6, 6);
  }

  function stands(ctx, t, ballX) {
    var pt = C.pitch;
    var crowd = window.ED_CROWD;
    // Stands: dark banks with rows of fans around the pitch.
    ctx.fillStyle = '#1c2733';
    ctx.fillRect(0, 0, 1280, pt.y - 18);
    ctx.fillRect(0, pt.y + pt.h + 18, 1280, 720 - (pt.y + pt.h + 18));
    ctx.fillRect(0, pt.y - 18, pt.x - 34, pt.h + 36);
    ctx.fillRect(pt.x + pt.w + 34, pt.y - 18, 1280 - (pt.x + pt.w + 34), pt.h + 36);
    var palette = ['#ffd23e', '#ff7a1a', '#3f8cff', '#e8e8e8', '#ff5a5a', '#7ddc8a'];
    for (var row = 0; row < C.crowdRows; row++) {
      for (var i = 0; i < 46; i++) {
        var fx = 30 + i * 27 + (row % 2) * 13;
        var fy = 26 + row * 24 - crowd.fanJump(i + row * 46, t, ballX) * crowd.wave;
        ctx.fillStyle = palette[(i * 7 + row * 3) % palette.length];
        ctx.fillRect(fx, fy, 9, 11);
        var fy2 = 720 - 30 - row * 24 + crowd.fanJump(i + row * 46 + 100, t, ballX) * crowd.wave;
        ctx.fillRect(fx, fy2, 9, 11);
      }
    }
  }

  function floodlights(ctx) {
    // Brass floodlight glow from the four corners.
    [[70, 60], [1210, 60], [70, 660], [1210, 660]].forEach(function (p) {
      var g = ctx.createRadialGradient(p[0], p[1], 4, p[0], p[1], 260);
      g.addColorStop(0, 'rgba(255,214,120,0.28)');
      g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(p[0] - 260, p[1] - 260, 520, 520);
      ctx.fillStyle = '#ffd678';
      ctx.fillRect(p[0] - 14, p[1] - 6, 28, 12);
    });
  }

  window.ED_RENDER_PITCH = {
    draw: function (ctx, game, t) {
      var pt = C.pitch;
      ctx.fillStyle = '#0d1a12';
      ctx.fillRect(0, 0, 1280, 720);
      stands(ctx, t, game.ball.x);
      stripe(ctx, pt);
      lines(ctx, pt);
      goal(ctx, pt, 0);
      goal(ctx, pt, 1);
      floodlights(ctx);
    }
  };
})();
