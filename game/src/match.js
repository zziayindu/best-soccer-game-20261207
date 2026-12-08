// EMBER DERBY — match state machine: clock, score, kickoff, goal, full time.
// One job: the rules of the match itself. No input, no rendering.
(function () {
  'use strict';
  var C = window.ED_CONFIG;
  var PH = window.ED_PHYSICS;

  function formation(team, attackRight) {
    // 5v5: keeper + 2 defenders + 2 forwards, mirrored per side.
    var pt = C.pitch;
    var cx = pt.x + pt.w / 2, cy = pt.y + pt.h / 2;
    var dir = attackRight ? 1 : -1;
    var base = attackRight ? pt.x : pt.x + pt.w;
    return [
      { role: 'keeper', x: base + dir * -14, y: cy },
      { role: 'defender', x: cx - dir * 260, y: cy - 110 },
      { role: 'defender', x: cx - dir * 260, y: cy + 110 },
      { role: 'forward', x: cx - dir * 90, y: cy - 70 },
      { role: 'forward', x: cx - dir * 90, y: cy + 70 }
    ];
  }

  function makePlayers(teamKey, attackRight, rng) {
    var team = C.teams[teamKey];
    var spots = formation(teamKey, attackRight);
    return spots.map(function (s, i) {
      return {
        team: teamKey, role: s.role, name: team.players[i],
        x: s.x, y: s.y, home: { x: s.x, y: s.y },
        vx: 0, vy: 0, stamina: C.staminaMax, windReady: true, windBurst: 0,
        diving: false, number: i + 1
      };
    });
  }

  var match = {
    // Fresh match state. rng is the seeded generator for the session.
    create: function (rng) {
      var g = {
        rng: rng,
        state: 'title', // title | play | goal | fulltime | paused
        prevState: 'play',
        clock: C.matchSeconds,
        score: { home: 0, away: 0 },
        scorers: [],
        players: [],
        ball: { x: 640, y: 360, z: 0, vx: 0, vy: 0, vz: 0 },
        possession: null,
        controlled: null,
        lastPasser: null,
        passChain: 0,
        goalTimer: 0,
        goalInfo: null,
        concedeInfo: null,
        feed: [],
        stats: { passes: 0, passAttempts: 0, shots: 0, tackles: 0, staminaSpent: 0, goals: 0 },
        shotPower: 0,
        charging: false,
        shotInFlight: null,
        passGrace: 0,
        noTouch: null,
        time: 0
      };
      g.players = makePlayers('home', true, rng).concat(makePlayers('away', false, rng));
      g.controlled = g.players[3]; // a forward starts on the ball
      match.kickoff(g, 'home');
      return g;
    },

    // Reset everyone to formation and give the ball to a side at centre.
    kickoff: function (g, team) {
      g.players.forEach(function (p) { p.x = p.home.x; p.y = p.home.y; p.vx = 0; p.vy = 0; });
      g.ball.x = C.pitch.x + C.pitch.w / 2;
      g.ball.y = C.pitch.y + C.pitch.h / 2;
      g.ball.z = 0; g.ball.vx = 0; g.ball.vy = 0; g.ball.vz = 0;
      g.possession = team === 'home' ? g.players[3] : g.players[8];
      g.controlled = team === 'home' ? g.players[3] : g.players[3];
      g.passChain = 0;
      g.shotInFlight = null;
    },

    // One fixed step of match logic while the ball is live.
    step: function (g, dt) {
      g.clock = Math.max(0, g.clock - dt);
      if (g.clock <= 0) { match.fullTime(g); return; }
      if (g.passGrace > 0) g.passGrace -= dt;
      PH.moveBall(g.ball, dt);
      match.checkGoal(g);
      if (g.state !== 'play') return;
      match.checkPossession(g);
      match.checkTackle(g);
    },

    // Who has the ball: nearest player in control range takes it.
    checkPossession: function (g) {
      var b = g.ball;
      if (g.possession) {
        var p = g.possession;
        if (!PH.canControl(p, b)) g.possession = null;
        return;
      }
      var best = null, bestD = 1e9;
      g.players.forEach(function (pl) {
        // The passer cannot re-collect their own pass during the grace window.
        if (g.passGrace > 0 && pl === g.noTouch) return;
        if (PH.canControl(pl, b)) {
          var d = PH.dist(pl.x, pl.y, b.x, b.y);
          if (d < bestD) { bestD = d; best = pl; }
        }
      });
      if (best) {
        g.possession = best;
        if (best.team === 'home') g.controlled = best;
      }
    },

    // A defender arriving at speed wins the ball: a tackle.
    checkTackle: function (g) {
      var carrier = g.possession;
      if (!carrier) return;
      g.players.forEach(function (p) {
        if (p.team === carrier.team || p === carrier) return;
        var d = PH.dist(p.x, p.y, carrier.x, carrier.y);
        var closing = Math.abs(p.vx) + Math.abs(p.vy) > 200;
        if (d < C.playerRadius * 2 + 4 && closing && g.ball.z < 10) {
          g.possession = p;
          if (p.team === 'home') g.controlled = p;
          g.ball.vx = p.vx * 0.6; g.ball.vy = p.vy * 0.6;
          if (carrier.team === 'home') {
            g.stats.tackles++;
            g.feed.push('TACKLED — ' + p.name.split(' ')[0] + ' wins it back');
          }
        }
      });
    },

    // Ball fully over a goal line inside the mouth scores.
    checkGoal: function (g) {
      var b = g.ball, pt = C.pitch;
      var cy = pt.y + pt.h / 2;
      if (Math.abs(b.y - cy) > C.goalHalf || b.z > 30) return;
      if (b.x < pt.x - 2) {
        match.goal(g, 'away', 'CINDER TOWN');
      } else if (b.x > pt.x + pt.w + 2) {
        match.goal(g, 'home', 'ASHFIELD ROVERS');
      }
    },

    goal: function (g, team, teamName) {
      g.score[team]++;
      g.state = 'goal';
      g.goalTimer = 2.6;
      var scorer = g.shotInFlight ? g.shotInFlight.from : g.lastPasser;
      var buildUp = g.passChain;
      g.goalInfo = {
        team: team, teamName: teamName,
        scorer: scorer ? scorer.name : '—',
        buildUp: buildUp,
        longShot: g.shotInFlight ? g.shotInFlight.long : false,
        score: g.score.home + ' – ' + g.score.away
      };
      if (team === 'home') {
        g.scorers.push({ team: 'home', name: g.goalInfo.scorer, at: match.clockText(g) });
        g.stats.goals++;
      } else {
        // Conceding must be readable and fixable: named cause + numbers + tip.
        g.concedeInfo = {
          cause: 'Cinder Town scores — your press left the far post open.',
          numbers: 'Shots faced ' + g.stats.shots + ' · tackles ' + g.stats.tackles,
          tip: 'TIP: switch early (Space / click a teammate) and cover the far post.'
        };
        g.scorers.push({ team: 'away', name: g.goalInfo.scorer, at: match.clockText(g) });
      }
      g.feed.push('GOAL! ' + teamName + ' ' + g.goalInfo.score);
      window.ED_AUDIO.whistle(1);
      window.ED_CROWD.cheer(g);
    },

    // After the banner, kick off again; if time is up, the whistle ends it.
    afterGoal: function (g) {
      if (g.clock <= 0) { match.fullTime(g); return; }
      match.kickoff(g, g.goalInfo.team === 'home' ? 'away' : 'home');
      g.state = 'play';
      g.goalInfo = null;
    },

    fullTime: function (g) {
      g.state = 'fulltime';
      g.clock = 0;
      window.ED_AUDIO.whistle(3);
    },

    clockText: function (g) {
      var s = Math.ceil(g.clock);
      var m = Math.floor(s / 60), r = s % 60;
      return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
    },

    resultText: function (g) {
      if (g.score.home > g.score.away) return 'ROVERS WIN THE DERBY';
      if (g.score.home < g.score.away) return 'CINDER TOWN TAKE IT';
      return 'DEAD LEVEL — A DRAW';
    },

    nearestAwayToBall: function (g) {
      var best = null, bestD = 1e9;
      g.players.forEach(function (p) {
        if (p.team !== 'away' || p.role === 'keeper') return;
        var d = PH.dist(p.x, p.y, g.ball.x, g.ball.y);
        if (d < bestD) { bestD = d; best = p; }
      });
      return best;
    },

    nearestHomeTo: function (g, p) {
      var best = null, bestD = 1e9;
      g.players.forEach(function (q) {
        if (q.team !== 'home' || q.role === 'keeper') return;
        var d = PH.dist(q.x, q.y, p.x, p.y);
        if (d < bestD) { bestD = d; best = q; }
      });
      return best;
    }
  };
  window.ED_MATCH = match;
})();
