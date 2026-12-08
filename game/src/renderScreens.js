// EMBER DERBY — render the title screen and the full-time settlement screen.
// One job: the two screens that bookend the match.
(function () {
  'use strict';
  var C = window.ED_CONFIG;
  var M = window.ED_MATCH;

  function title(ctx, game) {
    ctx.fillStyle = 'rgba(6,12,9,0.82)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff7a1a';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('EMBER DERBY', 640, 170);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('ASHFIELD ROVERS  vs  CINDER TOWN', 640, 218);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.fillText('A 5-a-side night match under the floodlights — 3 minutes, winner takes the derby.', 640, 262);
    // The one rule.
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('ONE RULE:  PASS INTO SPACE — THE BALL MOVES FASTER THAN FEET.', 640, 316);
    ctx.fillStyle = '#bfe0ff';
    ctx.font = '17px sans-serif';
    ctx.fillText('SECOND WIND: a full stamina bar banks one burst sprint. Spend it on the run that matters.', 640, 348);
    // Controls.
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px sans-serif';
    var lines = [
      'MOVE  WASD / ARROWS      SPRINT  SHIFT (drains stamina)',
      'PASS  J or CLICK a teammate      SHOOT  K or HOLD SPACE, release to strike',
      'SWITCH PLAYER  SPACE or CLICK a teammate      PAUSE  ESC      RESTART  R'
    ];
    lines.forEach(function (l, i) { ctx.fillText(l, 640, 408 + i * 28); });
    // Tonight's fixture strip.
    ctx.fillStyle = 'rgba(255,122,26,0.16)';
    ctx.fillRect(340, 510, 600, 64);
    ctx.strokeStyle = '#ff7a1a';
    ctx.strokeRect(340, 510, 600, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText("TONIGHT'S FIXTURE", 640, 534);
    ctx.font = '16px sans-serif';
    ctx.fillText('ASHFIELD ROVERS (you, ember orange)  —  CINDER TOWN (ash blue)', 640, 560);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px sans-serif';
    var blink = Math.floor(game.time * 2) % 2 === 0;
    if (blink) ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', 640, 630);
  }

  function fulltime(ctx, game) {
    ctx.fillStyle = 'rgba(6,12,9,0.86)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('FULL TIME', 640, 110);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText(game.score.home + '  –  ' + game.score.away, 640, 178);
    ctx.fillStyle = '#ff7a1a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(M.resultText(game), 640, 226);
    // Scorers.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('SCORERS', 640, 272);
    ctx.font = '16px sans-serif';
    if (game.scorers.length === 0) {
      ctx.fillText('No goals — a goalless derby. The next one is yours.', 640, 300);
    } else {
      game.scorers.forEach(function (s, i) {
        var team = s.team === 'home' ? 'ASH' : 'CIN';
        ctx.fillText(team + '  ' + s.name + '  ·  ' + s.at, 640, 300 + i * 24);
      });
    }
    // Breakdown: the match ledger.
    var y0 = 300 + Math.max(1, game.scorers.length) * 24 + 30;
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('MATCH LEDGER', 640, y0);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px sans-serif';
    var st = game.stats;
    var rows = [
      'Shots  ' + st.shots + '      Passes completed  ' + st.passes + ' / ' + st.passAttempts,
      'Tackles won  ' + st.tackles + '      Stamina spent  ' + Math.round(st.staminaSpent)
    ];
    rows.forEach(function (r, i) { ctx.fillText(r, 640, y0 + 28 + i * 26); });
    if (game.score.home < game.score.away && game.concedeInfo) {
      ctx.fillStyle = '#ff9a9a';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(game.concedeInfo.cause, 640, y0 + 96);
      ctx.fillStyle = '#ffd23e';
      ctx.font = '15px sans-serif';
      ctx.fillText(game.concedeInfo.tip, 640, y0 + 120);
    }
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('PRESS R TO PLAY AGAIN', 640, 660);
  }

  window.ED_RENDER_SCREENS = {
    draw: function (ctx, game) {
      if (game.state === 'title') title(ctx, game);
      else if (game.state === 'fulltime') fulltime(ctx, game);
      else if (game.state === 'paused') {
        ctx.fillStyle = 'rgba(6,12,9,0.7)';
        ctx.fillRect(0, 0, 1280, 720);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 44px sans-serif';
        ctx.fillText('PAUSED', 640, 340);
        ctx.font = '18px sans-serif';
        ctx.fillText('ESC to resume  ·  R to restart', 640, 384);
      }
    }
  };
})();
