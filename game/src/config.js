// EMBER DERBY — configuration: teams, kits, pitch, match length, tuning.
// One job: every number the rest of the game reads lives here.
(function () {
  'use strict';
  var W = 1280, H = 720;
  window.ED_CONFIG = {
    canvasW: W,
    canvasH: H,
    // Pitch rectangle inside the canvas (stands sit outside it).
    pitch: { x: 90, y: 110, w: 1100, h: 500 },
    goalDepth: 26,
    goalHalf: 62,
    matchSeconds: 180,
    ballRadius: 9,
    playerRadius: 15,
    teams: {
      home: {
        name: 'ASHFIELD ROVERS', short: 'ASH', color: '#ff7a1a', dark: '#c24e00',
        trim: '#ffd23e', keeper: '#ffe9a8',
        players: ['MARA VOSS', 'JULES OKAFOR', 'TOMI ADEYEMI', 'NESSA IBARRA', 'KAI FENN']
      },
      away: {
        name: 'CINDER TOWN', short: 'CIN', color: '#3f8cff', dark: '#1d4fa8',
        trim: '#bfe0ff', keeper: '#ffe9a8',
        players: ['DARA SLOAN', 'PETR HLAVAC', 'MILO BRANT', 'SANA QURESHI', 'ELI TORRES']
      }
    },
    // Movement tuning.
    walkSpeed: 235,
    sprintSpeed: 335,
    accel: 1900,
    friction: 0.86,
    ballFriction: 0.985,
    ballMaxSpeed: 900,
    passSpeed: 620,
    shotSpeed: 780,
    shotRise: 150,
    // Stamina: SECOND WIND — a full bar grants one burst sprint.
    staminaMax: 100,
    sprintDrain: 34,
    staminaRegen: 16,
    secondWindBonus: 40,
    // AI tuning.
    pressRadius: 170,
    markDistance: 46,
    keeperDive: 420,
    // Crowd.
    crowdRows: 3,
    // Scoring flavour: a goal is worth its build-up, shown on the banner.
    goalPoints: { buildUpPasses: 1, longShot: 2, volley: 3 }
  };
})();
