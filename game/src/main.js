// EMBER DERBY — main loop, state machine, shot scenes and self-test.
// One job: run the game. Everything else is a module this file calls.
(function () {
  'use strict';
  var C = window.ED_CONFIG;
  var IN = window.ED_INPUT;
  var PH = window.ED_PHYSICS;
  var M = window.ED_MATCH;
  var P = window.ED_PASSING;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  IN.bindCanvas(canvas);

  var params = new URLSearchParams(window.location.search);
  var seed = parseInt(params.get('seed') || '7', 10) || 7;
  var shotScene = params.get('shot') || '';
  var selftest = params.get('selftest') === '1';
  var rng = window.ED_RNG.create(seed);
  var game = M.create(rng);

  var spaceDownAt = 0;
  var frame = 0;

  // --- Shot scenes: deterministic staged states for the screenshots. ---
  // Staged scenes are frozen: no input, no AI, no clock — the frame the
  // screenshot takes is exactly the frame that was staged.
  function stageScene(name) {
    game.frozen = true;
    var pt = C.pitch, cy = pt.y + pt.h / 2;
    if (name === 'start') {
      game.state = 'title';
    } else if (name === 'play') {
      game.state = 'play';
      game.clock = 96; // 01:36 left — mid-match
      game.score.home = 1; game.score.away = 0;
      game.passChain = 3;
      game.stats.passes = 7; game.stats.passAttempts = 9; game.stats.shots = 2;
      game.ball.x = pt.x + pt.w * 0.55; game.ball.y = cy - 40;
      game.ball.vx = 120; game.ball.vy = 30;
      game.possession = game.players[3];
      game.controlled = game.players[3];
      game.players[3].x = game.ball.x - 20; game.players[3].y = game.ball.y + 10;
      game.feed.push('VOSS → ADEYEMI  PASS');
      game.feed.push('ROVERS 1–0 — VOSS 12\'');
    } else if (name === 'shoot') {
      game.state = 'play';
      game.clock = 41;
      game.score.home = 1; game.score.away = 1;
      game.charging = true; game.shotPower = 0.85;
      game.ball.x = pt.x + pt.w * 0.72; game.ball.y = cy - 30;
      game.ball.z = 40; game.ball.vx = 500; game.ball.vy = -40; game.ball.vz = 60;
      game.possession = null;
      game.shotInFlight = { power: 0.85, from: game.players[3], t: 0 };
      var keeper = game.players[9];
      keeper.x = pt.x + pt.w - 60; keeper.y = cy - 30; keeper.diving = true;
      game.controlled = game.players[3];
      game.players[3].x = game.ball.x - 90; game.players[3].y = game.ball.y + 60;
      game.feed.push('VOSS SHOOTS — 85% POWER');
    } else if (name === 'goal') {
      game.state = 'goal';
      game.goalTimer = 2.6;
      game.clock = 88;
      game.score.home = 2; game.score.away = 0;
      game.ball.x = pt.x + pt.w + 8; game.ball.y = cy - 10; game.ball.z = 12;
      game.ball.vx = 120; game.ball.vy = 0;
      game.goalInfo = {
        team: 'home', teamName: 'ASHFIELD ROVERS', scorer: 'MARA VOSS',
        buildUp: 4, longShot: true, score: '2 – 0'
      };
      game.scorers.push({ team: 'home', name: 'MARA VOSS', at: "12'" });
      game.scorers.push({ team: 'home', name: 'MARA VOSS', at: "31'" });
      window.ED_CROWD.cheer(game);
      game.feed.push('GOAL! ASHFIELD ROVERS 2 – 0');
    } else if (name === 'end') {
      game.state = 'fulltime';
      game.clock = 0;
      game.score.home = 2; game.score.away = 1;
      game.scorers.push({ team: 'home', name: 'MARA VOSS', at: "12'" });
      game.scorers.push({ team: 'away', name: 'DARA SLOAN', at: "47'" });
      game.scorers.push({ team: 'home', name: 'TOMI ADEYEMI', at: "71'" });
      game.stats.passes = 34; game.stats.passAttempts = 41;
      game.stats.shots = 9; game.stats.tackles = 6; game.stats.staminaSpent = 212;
      game.feed.push('FULL TIME — ROVERS WIN THE DERBY');
    }
  }

  // --- Self-test: scripted kickoff → pass → shot → goal → full time. ---
  function runSelfTest() {
    var checks = [];
    function check(name, ok) { checks.push({ name: name, ok: !!ok }); }
    var g = M.create(window.ED_RNG.create(99));
    check('starts on title screen', g.state === 'title');
    g.state = 'play';
    check('kickoff gives the ball to a Rover', g.possession && g.possession.team === 'home');
    check('controlled player holds the ball', g.possession === g.controlled);
    var passed = P.pass(g);
    check('pass leaves the boot', passed === true && g.possession === null);
    var caught = false;
    for (var i = 0; i < 180 && !caught; i++) {
      M.step(g, 1 / 60);
      if (g.possession && g.possession.team === 'home') caught = true;
    }
    check('a teammate collects the pass', caught);
    if (g.possession && g.possession.team === 'home') {
      g.controlled = g.possession;
      var shot = P.shoot(g, 0.9);
      check('shot fires with power', !!shot && shot.power === 0.9);
    } else {
      check('shot fires with power', false);
    }
    // Force the ball over the line and confirm the goal registers.
    g.ball.x = C.pitch.x + C.pitch.w - 4;
    g.ball.y = C.pitch.y + C.pitch.h / 2;
    g.ball.vx = 500; g.ball.vy = 0; g.ball.z = 0;
    g.state = 'play';
    for (var j = 0; j < 60 && g.state === 'play'; j++) M.step(g, 1 / 60);
    check('goal registers and score rises', g.state === 'goal' && g.score.home === 1);
    check('goal banner names the scorer', !!(g.goalInfo && g.goalInfo.scorer));
    M.afterGoal(g);
    check('kickoff resumes after a goal', g.state === 'play');
    g.clock = 0.4;
    for (var k = 0; k < 60 && g.state !== 'fulltime'; k++) M.step(g, 1 / 60);
    check('clock reaching zero ends the match', g.state === 'fulltime');
    check('full-time result is readable', M.resultText(g).length > 0);
    var allOk = checks.every(function (c) { return c.ok; });
    window.__selftest = { pass: allOk, checks: checks };
    console.log('SELFTEST ' + JSON.stringify(window.__selftest));
    window.__shotReady = true;
  }

  // --- Input: one frame of play. ---
  function switchPlayer() {
    // Switch to the Rover nearest the ball who is not the current one.
    var best = null, bestD = 1e9;
    game.players.forEach(function (p) {
      if (p.team !== 'home' || p === game.controlled) return;
      var d = PH.dist(p.x, p.y, game.ball.x, game.ball.y);
      if (d < bestD) { bestD = d; best = p; }
    });
    if (best) game.controlled = best;
  }

  function handleTitleInput() {
    if (IN.pressed('Enter') || IN.mouse.clicked) {
      window.ED_AUDIO.click();
      game.state = 'play';
    }
  }

  function handlePlayInput(dt) {
    var c = game.controlled;
    var mv = IN.moveVector();
    var sprinting = IN.sprinting() && c.stamina > 0;
    // SECOND WIND burst changes the sprint ceiling.
    var top = sprinting ? P.sprintTop(c) : C.walkSpeed;
    c.vx += mv.x * C.accel * dt;
    c.vy += mv.y * C.accel * dt;
    var sp = Math.sqrt(c.vx * c.vx + c.vy * c.vy);
    if (sp > top) { c.vx = c.vx / sp * top; c.vy = c.vy / sp * top; }
    c.x += c.vx * dt; c.y += c.vy * dt;
    var pt = C.pitch;
    c.x = PH.clamp(c.x, pt.x - 8, pt.x + pt.w + 8);
    c.y = PH.clamp(c.y, pt.y + 4, pt.y + pt.h - 4);
    if (mv.x === 0 && mv.y === 0) { c.vx *= C.friction; c.vy *= C.friction; }
    var before = c.stamina;
    P.spendStamina(c, dt, sprinting);
    game.stats.staminaSpent += Math.max(0, before - c.stamina);

    // Dribble: the ball sticks to the carrier's feet.
    if (game.possession === c) {
      game.ball.x = c.x + (c.vx >= 0 ? 18 : -18);
      game.ball.y = c.y + 12;
      game.ball.vx = c.vx; game.ball.vy = c.vy;
    }
    // J = pass. K = instant shot. Space = hold to charge, tap to switch.
    if (IN.pressed('J')) P.pass(game);
    if (IN.pressed('K')) P.shoot(game, 0.75);
    if (IN.pressed('Space')) spaceDownAt = game.time;
    if (IN.keys['Space'] && game.possession === c && !game.charging) {
      game.charging = true; game.shotPower = 0;
    }
    if (game.charging) {
      game.shotPower = Math.min(1, game.shotPower + dt * 1.4);
      if (!IN.keys['Space']) {
        var held = game.time - spaceDownAt;
        game.charging = false;
        if (held > 0.2) P.shoot(game, game.shotPower);
        else switchPlayer();
        game.shotPower = 0;
      }
    } else if (IN.pressed('Space') && game.possession !== c) {
      switchPlayer();
    }
    // Mouse click: on a teammate switches; elsewhere passes toward the click.
    if (IN.mouse.clicked) {
      var hit = null;
      game.players.forEach(function (p) {
        if (p.team === 'home' && PH.dist(p.x, p.y, IN.mouse.clickX, IN.mouse.clickY) < 26) hit = p;
      });
      if (hit) { game.controlled = hit; window.ED_AUDIO.click(); }
      else if (game.possession === c) P.pass(game);
    }
    if (IN.pressed('Escape')) { game.prevState = 'play'; game.state = 'paused'; }
    P.updateTarget(game);
  }

  function handlePausedInput() {
    if (IN.pressed('Escape')) game.state = game.prevState || 'play';
    if (IN.pressed('R')) { game = M.create(window.ED_RNG.create(seed + 1)); game.state = 'play'; }
  }

  function handleFulltimeInput() {
    if (IN.pressed('R') || IN.mouse.clicked) {
      game = M.create(window.ED_RNG.create(seed + 1));
      game.state = 'play';
    }
  }

  // --- Frame. ---
  function update(dt) {
    game.time += dt;
    if (game.frozen) { window.ED_CROWD.step(dt); return; }
    if (game.state === 'title') handleTitleInput();
    else if (game.state === 'play') {
      handlePlayInput(dt);
      game.players.forEach(function (p) {
        if (p === game.controlled) return;
        window.ED_AI.step(p, game, dt);
      });
      // Separate overlapping players.
      for (var i = 0; i < game.players.length; i++) {
        for (var j = i + 1; j < game.players.length; j++) {
          PH.separatePlayers(game.players[i], game.players[j]);
        }
      }
      M.step(game, dt);
      if (game.shotInFlight) game.shotInFlight.t += dt;
    } else if (game.state === 'goal') {
      game.goalTimer -= dt;
      PH.moveBall(game.ball, dt);
      window.ED_CROWD.step(dt);
      if (game.goalTimer <= 0) M.afterGoal(game);
    } else if (game.state === 'paused') {
      handlePausedInput();
    } else if (game.state === 'fulltime') {
      handleFulltimeInput();
    }
    window.ED_CROWD.step(dt);
  }

  function render() {
    window.ED_RENDER_PITCH.draw(ctx, game, game.time);
    window.ED_RENDER_PLAYERS.draw(ctx, game);
    window.ED_RENDER_HUD.draw(ctx, game);
    window.ED_RENDER_SCREENS.draw(ctx, game);
  }

  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frame++;
    update(dt);
    render();
    IN.endFrame();
    if (frame === 3) window.__shotReady = true;
    requestAnimationFrame(loop);
  }

  if (shotScene) stageScene(shotScene);
  if (selftest) {
    stageScene('play');
    runSelfTest();
    render();
  } else {
    requestAnimationFrame(loop);
  }
})();
