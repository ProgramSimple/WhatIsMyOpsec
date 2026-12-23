/*
 * What is my Opsec Level? — visual effects: matrix rain, typewriter, count-up.
 * Everything is purely visual and respects prefers-reduced-motion and the FX toggle.
 */
(function (root) {
  'use strict';

  var OPSEC = (root.OPSEC = root.OPSEC || {});
  var doc = root.document;

  var reduceMotion = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var enabled = !reduceMotion;
  var listeners = [];

  /* ------------------------------------------------------------ matrix rain */

  var RAIN_CHARS =
    'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン' +
    '0123456789ABCDEF<>/\\{}[]$#*+=';
  var RAIN_FRAME_MS = 50; // ~20 fps is plenty and easy on batteries

  var rain = {
    canvas: null,
    ctx: null,
    drops: [],
    size: 16,
    width: 0,
    height: 0,
    raf: 0,
    last: 0,
    running: false
  };

  function resizeRain() {
    var c = rain.canvas;
    if (!c) return;
    var dpr = Math.min(root.devicePixelRatio || 1, 2);
    rain.width = root.innerWidth;
    rain.height = root.innerHeight;
    rain.size = rain.width < 600 ? 14 : 16;
    c.width = Math.floor(rain.width * dpr);
    c.height = Math.floor(rain.height * dpr);
    rain.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var cols = Math.ceil(rain.width / rain.size);
    var old = rain.drops;
    rain.drops = [];
    for (var i = 0; i < cols; i++) {
      rain.drops.push(i < old.length ? old[i] : -Math.floor(Math.random() * 60));
    }
    rain.ctx.fillStyle = '#030806';
    rain.ctx.fillRect(0, 0, rain.width, rain.height);
  }

  function drawRain(ts) {
    if (!rain.running) return;
    rain.raf = root.requestAnimationFrame(drawRain);
    if (ts - rain.last < RAIN_FRAME_MS) return;
    rain.last = ts;

    var ctx = rain.ctx;
    var size = rain.size;
    ctx.fillStyle = 'rgba(3, 8, 6, 0.14)';
    ctx.fillRect(0, 0, rain.width, rain.height);
    ctx.font = size + 'px OpsecMono, monospace';
    ctx.textBaseline = 'top';

    for (var i = 0; i < rain.drops.length; i++) {
      var y = rain.drops[i] * size;
      if (y >= 0) {
        var ch = RAIN_CHARS.charAt(Math.floor(Math.random() * RAIN_CHARS.length));
        ctx.fillStyle = Math.random() < 0.08 ? '#d8ffe4' : '#39ff6a';
        ctx.fillText(ch, i * size, y);
      }
      if (y > rain.height && Math.random() > 0.975) {
        rain.drops[i] = -Math.floor(Math.random() * 20);
      } else {
        rain.drops[i]++;
      }
    }
  }

  function startRain() {
    if (!rain.canvas || rain.running) return;
    rain.running = true;
    rain.last = 0;
    rain.raf = root.requestAnimationFrame(drawRain);
  }

  function stopRain() {
    rain.running = false;
    if (rain.raf) root.cancelAnimationFrame(rain.raf);
    rain.raf = 0;
  }

  function initRain(canvas) {
    if (!canvas || !canvas.getContext) return;
    rain.canvas = canvas;
    rain.ctx = canvas.getContext('2d');
    resizeRain();
    var timer = 0;
    root.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(resizeRain, 150);
    });
    if (enabled) startRain();
  }

  /* --------------------------------------------------------------- toggle */

  function setEnabled(on) {
    enabled = !!on;
    doc.documentElement.classList.toggle('fx-off', !enabled);
    if (enabled) startRain();
    else stopRain();
    listeners.forEach(function (fn) {
      fn(enabled);
    });
  }

  /* ------------------------------------------------------------ typewriter */

  /*
   * Types `text` into `el`. Returns a handle { done: Promise, finish() }.
   * finish() completes the text immediately. With FX off it is instant.
   */
  function type(el, text, msPerChar) {
    var handle = { finished: false };
    var timer = 0;
    var i = 0;
    var resolveDone;
    handle.done = new Promise(function (resolve) {
      resolveDone = resolve;
    });
    handle.finish = function () {
      if (handle.finished) return;
      handle.finished = true;
      clearTimeout(timer);
      el.textContent = text;
      resolveDone();
    };
    if (!enabled || !msPerChar) {
      handle.finish();
      return handle;
    }
    el.textContent = '';
    (function step() {
      if (handle.finished) return;
      i += 1;
      el.textContent = text.slice(0, i);
      if (i >= text.length) handle.finish();
      else timer = setTimeout(step, msPerChar);
    })();
    return handle;
  }

  /* ------------------------------------------------------------- count-up */

  var countTokens = typeof WeakMap === 'function' ? new WeakMap() : null;

  function countUp(el, to, ms) {
    var token = {};
    if (countTokens) countTokens.set(el, token);
    return new Promise(function (resolve) {
      if (!enabled || !ms || to <= 0) {
        el.textContent = String(to);
        resolve();
        return;
      }
      var start = 0;
      function frame(ts) {
        if (countTokens && countTokens.get(el) !== token) {
          resolve(); // a newer count-up took over this element
          return;
        }
        if (!start) start = ts;
        var t = Math.min(1, (ts - start) / ms);
        var eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(to * eased));
        if (t < 1) root.requestAnimationFrame(frame);
        else {
          el.textContent = String(to);
          resolve();
        }
      }
      root.requestAnimationFrame(frame);
    });
  }

  OPSEC.fx = {
    reduceMotion: reduceMotion,
    isEnabled: function () {
      return enabled;
    },
    setEnabled: setEnabled,
    onChange: function (fn) {
      listeners.push(fn);
    },
    initRain: initRain,
    type: type,
    countUp: countUp
  };

  if (!enabled) doc.documentElement.classList.add('fx-off');
})(window);
