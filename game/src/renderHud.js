// EMBER DERBY — render the HUD: scoreboard, clock, stamina, power, feed.
// One job: every number the player needs while the match is live.
(function () {
  'use strict';
  var C = window.ED_CONFIG;
  var M = window.ED_MATCH;

  function scoreboard(ctx, game) {
    var pt = C.pitch;
    var w = 460, h = 64, x = (1280 - w) / 2, y = 8;
    ctx.fillStyle = 'rgba(10,16,12,0.88)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Team names in kit colours — short forms so the score never collides.
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = C.teams.home.color;
    ctx.fillText('ROVERS', x + 105, y + 22);
    ctx.fillStyle = C.teams.away.color;
    ctx.fillText('CINDER', x + w - 105, y + 22);
    // Score, big.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(game.score.home + '  –  ' + game.score.away, x + w / 2, y + 22);
    // Clock.
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(M.clockText(game) + '  ·  ' + (game.state === 'play' ? '2ND HALF' : game.state.toUpperCase()), x + w / 2, y + 50);
    // Objective line under the board.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '13px sans-serif';
    var obj = game.possession === game.controlled
      ? 'YOU HAVE IT — J / CLICK TO PASS INTO SPACE, K / HOLD SPACE TO SHOOT'
      : 'WIN IT BACK — PRESS THE CARRIER, SWITCH WITH SPACE';
    ctx.fillText(obj, 640, y + h + 16);
  }

  function bars(ctx, game) {
    var p = game.controlled;
    if (!p) return;
    var x = 90, y = 640, w = 300;
    // Stamina bar with SECOND WIND marker.
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x, y, w, 18);
    var frac = p.stamina / C.staminaMax;
    ctx.fillStyle = p.windReady ? '#ffb347' : '#7ddc8a';
    ctx.fillRect(x + 2, y + 2, (w - 4) * frac, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('STAMINA  ' + Math.round(p.stamina) + (p.windReady ? '  ·  SECOND WIND READY' : ''), x, y + 28);
    // Shot power bar while charging.
    if (game.charging) {
      var pw = 220, px = 1280 - 90 - pw, py = 640;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(px, py, pw, 18);
      ctx.fillStyle = game.shotPower > 0.8 ? '#ff5a5a' : '#ffd23e';
      ctx.fillRect(px + 2, py + 2, (pw - 4) * game.shotPower, 14);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'right';
      ctx.fillText('SHOT POWER ' + Math.round(game.shotPower * 100) + '%', px + pw, py + 28);
      ctx.textAlign = 'left';
    }
    // Pass chain: the build-up the goal banner will quote.
    if (game.passChain > 1) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BUILD-UP: ' + game.passChain + ' PASSES', 640, 668);
      ctx.textAlign = 'left';
    }
  }

  function feed(ctx, game) {
    // Last three events, bottom-left above the stamina bar.
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    var items = game.feed.slice(-3);
    items.forEach(function (line, i) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(90, 560 + i * 20, ctx.measureText(line).width + 16, 17);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(line, 98, 569 + i * 20);
    });
  }

  function goalBanner(ctx, game) {
    var info = game.goalInfo;
    if (!info) return;
    var cx = 640, cy = 300;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, cy - 70, 1280, 140);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('GOAL!', cx, cy - 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    var line = info.scorer + '  ·  ' + info.teamName + '  ·  ' + info.score;
    ctx.fillText(line, cx, cy + 30);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#bfe0ff';
    var build = 'Build-up: ' + info.buildUp + ' pass' + (info.buildUp === 1 ? '' : 'es') +
      (info.longShot ? '  ·  LONG-RANGE STRIKE' : '');
    ctx.fillText(build, cx, cy + 56);
  }

  function concedeNote(ctx, game) {
    var c = game.concedeInfo;
    if (!c || game.state !== 'goal') return;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9a9a';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(c.cause, 640, 470);
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px sans-serif';
    ctx.fillText(c.numbers, 640, 494);
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(c.tip, 640, 516);
  }

  window.ED_RENDER_HUD = {
    draw: function (ctx, game) {
      scoreboard(ctx, game);
      bars(ctx, game);
      feed(ctx, game);
      if (game.state === 'goal') {
        goalBanner(ctx, game);
        concedeNote(ctx, game);
      }
    }
  };
})();
