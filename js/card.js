/*
 * What is my Opsec Level? — share card renderer.
 * Draws a 1080×1350 PNG entirely in the browser with <canvas>. No images are
 * loaded, so the canvas is never "tainted" and can always be saved.
 * The card shows level, rank, category bars, alias and date — never answers.
 */
(function (root) {
  'use strict';

  var OPSEC = (root.OPSEC = root.OPSEC || {});
  var doc = root.document;

  var W = 1080;
  var H = 1350;
  var FAMILY = 'OpsecMono, ui-monospace, Menlo, Consolas, monospace';
  var GREEN = '#39ff6a';
  var TEXT = '#c9ffd9';
  var MUTED = '#74b48a';
  var CYAN = '#00e5ff';
  var RED = '#ff3b5c';
  var AMBER = '#ffb800';
  var ALIAS_MAX = 24;

  function font(weight, size) {
    return weight + ' ' + size + 'px ' + FAMILY;
  }

  /* Bar colour for a 0–100 score (shared with the result screen). */
  function barColor(percent) {
    if (percent < 34) return RED;
    if (percent < 67) return AMBER;
    return GREEN;
  }

  /* Removes control / invisible / text-direction characters and limits length (in characters). */
  function cleanText(value, max) {
    var s = String(value == null ? '' : value)
      .replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    var chars = Array.from(s);
    if (chars.length > max) s = chars.slice(0, max).join('').trim();
    return s;
  }

  function cleanAlias(value) {
    return cleanText(value, ALIAS_MAX);
  }

  /* Local date as YYYY-MM-DD (not UTC, so it matches the user's calendar). */
  function formatDate(d) {
    function two(n) {
      return n < 10 ? '0' + n : String(n);
    }
    return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  }

  function hexToRgba(hex, alpha) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  /* Deterministic pseudo-random numbers so the same result draws the same card. */
  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seeded(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Waits (max 3 s) for the bundled font so the card looks the same everywhere. */
  function loadFonts() {
    if (!doc.fonts || typeof doc.fonts.load !== 'function') return Promise.resolve();
    var loads = Promise.all([doc.fonts.load(font(700, 100)), doc.fonts.load(font(400, 30))]);
    var timeout = new Promise(function (resolve) {
      setTimeout(resolve, 3000);
    });
    return Promise.race([loads, timeout]).catch(function () {});
  }

  /* Sets the largest font size (down to minSize) at which text fits maxWidth.
     If it still doesn't fit, the text is shortened with an ellipsis. Returns the text to draw. */
  function fit(ctx, text, weight, maxSize, minSize, maxWidth) {
    var size = maxSize;
    ctx.font = font(weight, size);
    while (size > minSize && ctx.measureText(text).width > maxWidth) {
      size -= 1;
      ctx.font = font(weight, size);
    }
    if (ctx.measureText(text).width <= maxWidth) return text;
    var chars = Array.from(text);
    while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > maxWidth) chars.pop();
    return chars.join('') + '…';
  }

  function drawBackground(ctx, color, rand) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#07190e');
    g.addColorStop(0.5, '#030b06');
    g.addColorStop(1, '#010402');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var glow = ctx.createRadialGradient(W / 2, 390, 10, W / 2, 390, 560);
    glow.addColorStop(0, hexToRgba(color, 0.24));
    glow.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Faint digital-rain columns.
    var glyphs = '01ABCDEF23456789<>/{}$#';
    ctx.font = font(400, 22);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (var x = 18; x < W; x += 30) {
      var len = 4 + Math.floor(rand() * 22);
      var y0 = Math.floor(rand() * H) - 220;
      for (var k = 0; k < len; k++) {
        var alpha = 0.025 + 0.13 * (k / len);
        ctx.fillStyle = 'rgba(57,255,106,' + alpha.toFixed(3) + ')';
        ctx.fillText(glyphs.charAt(Math.floor(rand() * glyphs.length)), x, y0 + k * 26);
      }
    }
    ctx.textBaseline = 'alphabetic';
  }

  function drawFrame(ctx) {
    ctx.strokeStyle = 'rgba(57,255,106,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, W - 80, H - 80);

    var L = 64;
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 6;
    ctx.lineCap = 'square';
    [
      [40, 40, 1, 1],
      [W - 40, 40, -1, 1],
      [40, H - 40, 1, -1],
      [W - 40, H - 40, -1, -1]
    ].forEach(function (c) {
      ctx.beginPath();
      ctx.moveTo(c[0], c[1] + c[3] * L);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0] + c[2] * L, c[1]);
      ctx.stroke();
    });
  }

  function divider(ctx, y) {
    ctx.save();
    ctx.strokeStyle = 'rgba(57,255,106,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(80, y);
    ctx.lineTo(W - 80, y);
    ctx.stroke();
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawCard(canvas, result, opts) {
    var ctx = canvas.getContext('2d');
    var rank = result.rank;
    var color = rank.color;
    var alias = cleanAlias(opts.alias) || 'ANONYMOUS';
    var date = formatDate(opts.date || new Date());
    var siteUrl = cleanAlias(opts.siteUrl || '').slice(0, 60);
    var rand = seeded(hashString(result.level + '|' + rank.title + '|' + alias + '|' + date));

    drawBackground(ctx, color, rand);
    drawFrame(ctx);

    // Header
    var header = '> WHAT IS MY OPSEC LEVEL?';
    ctx.textAlign = 'left';
    ctx.font = font(700, 38);
    ctx.fillStyle = GREEN;
    ctx.shadowColor = GREEN;
    ctx.shadowBlur = 14;
    ctx.fillText(header, 80, 124);
    ctx.fillRect(80 + ctx.measureText(header).width + 12, 94, 20, 36);
    ctx.shadowBlur = 0;
    divider(ctx, 162);

    // "OPSEC LEVEL" label
    ctx.textAlign = 'center';
    ctx.font = font(700, 32);
    ctx.fillStyle = MUTED;
    ctx.fillText('O P S E C   L E V E L', W / 2, 232);

    // Big number + "/100"
    var num = String(result.level);
    ctx.textAlign = 'left';
    ctx.font = font(700, 300);
    var numW = ctx.measureText(num).width;
    ctx.font = font(700, 64);
    var ofW = ctx.measureText('/100').width;
    var gap = 14;
    var x0 = (W - (numW + gap + ofW)) / 2;
    ctx.font = font(700, 300);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 60;
    ctx.fillText(num, x0, 498);
    ctx.shadowBlur = 18;
    ctx.fillText(num, x0, 498);
    ctx.shadowBlur = 0;
    ctx.font = font(700, 64);
    ctx.fillStyle = MUTED;
    ctx.fillText('/100', x0 + numW + gap, 498);

    // Rank title with a little chromatic glitch
    ctx.textAlign = 'center';
    var title = fit(ctx, rank.title, 700, 80, 40, W - 160);
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = CYAN;
    ctx.fillText(title, W / 2 - 5, 592);
    ctx.fillStyle = RED;
    ctx.fillText(title, W / 2 + 5, 592);
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
    ctx.fillText(title, W / 2, 592);
    ctx.shadowBlur = 0;

    // Rank line
    ctx.fillStyle = TEXT;
    ctx.fillText(fit(ctx, rank.line, 400, 30, 20, W - 160), W / 2, 642);

    // Alias
    ctx.font = font(700, 34);
    var label = 'AGENT: ';
    var labelW = ctx.measureText(label).width;
    var aliasText = fit(ctx, alias, 700, 34, 22, W - 160 - labelW);
    var aliasW = ctx.measureText(aliasText).width;
    var ax = (W - (labelW + aliasW)) / 2;
    ctx.textAlign = 'left';
    ctx.font = font(700, 34);
    ctx.fillStyle = MUTED;
    ctx.fillText(label, ax, 708);
    fit(ctx, alias, 700, 34, 22, W - 160 - labelW); // restore the fitted font size
    ctx.fillStyle = GREEN;
    ctx.fillText(aliasText, ax + labelW, 708);

    // Category panel
    roundRect(ctx, 70, 742, W - 140, 452, 14);
    ctx.fillStyle = 'rgba(2,9,5,0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(57,255,106,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = font(700, 26);
    ctx.fillStyle = CYAN;
    ctx.fillText('// BREAKDOWN', 100, 790);

    var barX = 330;
    var barW = 550;
    var barH = 24;
    result.categories.forEach(function (cat, i) {
      var cy = 838 + i * 46;
      var c = barColor(cat.percent);

      ctx.textAlign = 'left';
      ctx.font = font(700, 27);
      ctx.fillStyle = TEXT;
      ctx.fillText(cat.label, 100, cy + 10);

      ctx.fillStyle = 'rgba(57,255,106,0.10)';
      ctx.fillRect(barX, cy - barH / 2, barW, barH);
      ctx.fillStyle = c;
      ctx.shadowColor = c;
      ctx.shadowBlur = 10;
      ctx.fillRect(barX, cy - barH / 2, Math.round((barW * cat.percent) / 100), barH);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#020905';
      for (var gx = barX + 18; gx < barX + barW; gx += 22) ctx.fillRect(gx, cy - barH / 2, 4, barH);
      ctx.strokeStyle = 'rgba(57,255,106,0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(barX, cy - barH / 2, barW, barH);

      ctx.textAlign = 'right';
      ctx.font = font(700, 27);
      ctx.fillStyle = c;
      ctx.fillText(cat.percent + '%', 980, cy + 10);
    });

    // Footer
    divider(ctx, 1218);
    ctx.font = font(400, 25);
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'left';
    ctx.fillText('SCANNED ' + date, 80, 1262);
    ctx.textAlign = 'right';
    ctx.fillText('COMPUTED 100% CLIENT-SIDE', W - 80, 1262);
    if (siteUrl) {
      ctx.textAlign = 'center';
      ctx.fillStyle = GREEN;
      ctx.fillText(fit(ctx, siteUrl, 700, 24, 16, W - 160), W / 2, 1294);
    }

    // CRT vignette + scanlines over everything
    var vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.78);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (var y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

    return canvas;
  }

  /* Returns a Promise for a finished 1080×1350 canvas. */
  function renderCard(result, opts) {
    return loadFonts().then(function () {
      var canvas = doc.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      return drawCard(canvas, result, opts || {});
    });
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error('the browser could not create the PNG'));
        }, 'image/png');
        return;
      }
      try {
        var data = canvas.toDataURL('image/png');
        var bin = atob(data.split(',')[1]);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        resolve(new Blob([bytes], { type: 'image/png' }));
      } catch (err) {
        reject(err);
      }
    });
  }

  OPSEC.CARD_WIDTH = W;
  OPSEC.CARD_HEIGHT = H;
  OPSEC.ALIAS_MAX = ALIAS_MAX;
  OPSEC.barColor = barColor;
  OPSEC.cleanAlias = cleanAlias;
  OPSEC.formatDate = formatDate;
  OPSEC.renderCard = renderCard;
  OPSEC.canvasToBlob = canvasToBlob;
})(window);
