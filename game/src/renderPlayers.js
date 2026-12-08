// EMBER DERBY — render players, the ball and the pass lane.
// One job: draw the moving pieces on the pitch.
(function () {
  'use strict';
  var C = window.ED_CONFIG;

  function drawPlayer(ctx, p, game) {
    var team = C.teams[p.team];
    var isControlled = game.controlled === p;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + C.playerRadius - 2, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: kit colour with trim ring; keepers wear pale gold.
    ctx.fillStyle = p.role === 'keeper' ? team.keeper : team.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, C.playerRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.role === 'keeper' ? '#8a6d1f' : team.dark;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Number.
    ctx.fillStyle = p.role === 'keeper' ? '#5a4510' : '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 0.5);
    // Direction tick: which way the player faces (toward the ball).
    var dx = game.ball.x - p.x, dy = game.ball.y - p.y;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + dx / d * (C.playerRadius - 2), p.y + dy / d * (C.playerRadius - 2));
    ctx.lineTo(p.x + dx / d * (C.playerRadius + 6), p.y + dy / d * (C.playerRadius + 6));
    ctx.stroke();
    // Controlled player: bright ring + name tag.
    if (isControlled) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, C.playerRadius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(p.name, p.x, p.y - C.playerRadius - 12);
    }
    // Sprinting: a small SECOND WIND flame when the burst is live.
    if (p.windBurst > 0) {
      ctx.fillStyle = '#ffb347';
      ctx.font = '14px sans-serif';
      ctx.fillText('▲', p.x, p.y - C.playerRadius - 26);
    }
  }

  function drawBall(ctx, b) {
    // Shadow on the grass, then the ball lifted by its arc height.
    var lift = b.z || 0;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 4, 10 - Math.min(4, lift / 30), 4, 0, 0, Math.PI * 2);
    ctx.fill();
    var bx = b.x, by = b.y - lift * 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, C.ballRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Classic pentagon patches so the ball reads at speed.
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
    ctx.fill();
    [[-6, -4], [6, -4], [0, 7]].forEach(function (o) {
      ctx.beginPath();
      ctx.arc(bx + o[0], by + o[1], 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawPassLane(ctx, game) {
    var target = window.ED_PASSING.target;
    if (!target || !game.controlled) return;
    var from = game.controlled;
    ctx.strokeStyle = 'rgba(255,210,62,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Target marker.
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(target.x, target.y, C.playerRadius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  window.ED_RENDER_PLAYERS = {
    draw: function (ctx, game) {
      drawPassLane(ctx, game);
      // Ball under players when on the ground, over them when rising.
      if (game.ball.z < 12) drawBall(ctx, game.ball);
      game.players.forEach(function (p) { drawPlayer(ctx, p, game); });
      if (game.ball.z >= 12) drawBall(ctx, game.ball);
    }
  };
})();
