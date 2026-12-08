// EMBER DERBY — sound. WebAudio oscillator synth only, no audio files.
// One job: every sound the game makes.
(function () {
  'use strict';
  var ctx = null;
  function ac() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    var c = ac();
    if (!c) return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  function noise(dur, gain) {
    var c = ac();
    if (!c) return;
    var len = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf;
    g.gain.setValueAtTime(gain || 0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(g); g.connect(c.destination);
    src.start();
  }
  window.ED_AUDIO = {
    // Kick thump: low sine drop, louder for a shot.
    thump: function (power) { tone(140, 0.14, 'sine', 0.10 + 0.12 * power, 55); },
    // Whistle: two-tone pea whistle; blasts=1 for a goal, 3 for full time.
    whistle: function (blasts) {
      for (var i = 0; i < blasts; i++) {
        setTimeout(function () { tone(2350, 0.28, 'square', 0.05); tone(2600, 0.28, 'sine', 0.04); }, i * 340);
      }
    },
    // Crowd swell after a goal: rising filtered noise.
    swell: function () { noise(1.4, 0.10); },
    // Click on the title screen.
    click: function () { tone(660, 0.07, 'triangle', 0.08); }
  };
})();
