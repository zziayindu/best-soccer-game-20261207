// EMBER DERBY — keyboard and mouse input. One job: raw device state.
(function () {
  'use strict';
  var keys = {};
  var mouse = { x: 640, y: 360, down: false, clicked: false, clickX: 0, clickY: 0 };
  var justPressed = {};

  function keyName(e) {
    var k = e.key;
    if (k === ' ') return 'Space';
    if (k.length === 1) return k.toUpperCase();
    return k;
  }

  window.addEventListener('keydown', function (e) {
    var k = keyName(e);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(k) >= 0) {
      e.preventDefault();
    }
    if (!keys[k]) justPressed[k] = true;
    keys[k] = true;
  });
  window.addEventListener('keyup', function (e) { keys[e.key === ' ' ? 'Space' : (e.key.length === 1 ? e.key.toUpperCase() : e.key)] = false; });
  window.addEventListener('blur', function () { keys = {}; });

  window.ED_INPUT = {
    keys: keys,
    mouse: mouse,
    // True only on the frame the key went down.
    pressed: function (k) { return !!justPressed[k]; },
    // Movement vector from WASD or arrows, normalised.
    moveVector: function () {
      var x = 0, y = 0;
      if (keys['A'] || keys['ArrowLeft']) x -= 1;
      if (keys['D'] || keys['ArrowRight']) x += 1;
      if (keys['W'] || keys['ArrowUp']) y -= 1;
      if (keys['S'] || keys['ArrowDown']) y += 1;
      if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
      return { x: x, y: y };
    },
    sprinting: function () { return !!(keys['Shift']); },
    // Called once per frame by the main loop, after the game has read input.
    endFrame: function () { justPressed = {}; mouse.clicked = false; },
    // Wired by main.js to the canvas element.
    bindCanvas: function (canvas) {
      canvas.addEventListener('mousemove', function (e) {
        var r = canvas.getBoundingClientRect();
        mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
        mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      });
      canvas.addEventListener('mousedown', function (e) {
        mouse.down = true; mouse.clicked = true;
        var r = canvas.getBoundingClientRect();
        mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
        mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
      });
      canvas.addEventListener('mouseup', function () { mouse.down = false; });
    }
  };
})();
