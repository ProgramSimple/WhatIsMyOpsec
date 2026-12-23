/*
 * What is my Opsec Level? — app: screens, quiz flow, results, saving and sharing.
 * Answers only live in memory in this file. Nothing is stored or sent anywhere.
 */
(function (root) {
  'use strict';

  var OPSEC = root.OPSEC;
  var doc = root.document;
  var nav = root.navigator;
  var Q = OPSEC.QUESTIONS;
  var N = Q.length;

  function $(id) {
    return doc.getElementById(id);
  }

  var el = {
    fxToggle: $('fx-toggle'),
    screens: { boot: $('screen-boot'), quiz: $('screen-quiz'), scan: $('screen-scan'), result: $('screen-result') },
    bootLog: $('boot-log'),
    start: $('start'),
    qSection: $('q-section'),
    qCount: $('q-count'),
    qBar: $('q-bar'),
    qCmd: $('q-cmd'),
    qPrompt: $('q-prompt'),
    qPromptSr: $('q-prompt-sr'),
    qPromptTyped: $('q-prompt-typed'),
    qWhy: $('q-why'),
    qOptions: $('q-options'),
    back: $('back'),
    scanTitle: $('scan-title'),
    scanLog: $('scan-log'),
    scanBar: $('scan-bar'),
    scanSkip: $('scan-skip'),
    rHeading: $('r-heading'),
    rLevel: $('r-level'),
    rRank: $('r-rank'),
    rLine: $('r-line'),
    rCats: $('r-cats'),
    rTips: $('r-tips'),
    rPerfect: $('r-perfect'),
    cardFrame: doc.querySelector('.card-frame'),
    cardPreview: $('card-preview'),
    alias: $('alias'),
    save: $('save'),
    copy: $('copy'),
    share: $('share'),
    status: $('share-status'),
    howRanks: $('how-ranks'),
    retake: $('retake')
  };

  var catLabel = {};
  OPSEC.CATEGORIES.forEach(function (c) {
    catLabel[c.id] = c.label;
  });

  var state = {
    screen: 'boot',
    index: 0,
    answers: [],
    busy: false,
    advanceTimer: 0,
    bootSkip: null,
    promptTyping: null,
    scanTimers: [],
    result: null,
    resultDate: null,
    card: { token: 0, blob: null, url: null },
    aliasTimer: 0
  };

  var canCopy = false;
  var canShareFiles = false;

  /* ---------------------------------------------------------------- helpers */

  function span(className, text) {
    var s = doc.createElement('span');
    if (className) s.className = className;
    if (text != null) s.textContent = text;
    return s;
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function focusEl(node) {
    if (!node) return;
    try {
      node.focus({ preventScroll: true });
    } catch (e) {
      node.focus();
    }
  }

  function showScreen(name) {
    state.screen = name;
    Object.keys(el.screens).forEach(function (key) {
      el.screens[key].hidden = key !== name;
    });
    root.scrollTo(0, 0);
  }

  function setStatus(message, isError) {
    el.status.textContent = message || '';
    el.status.classList.toggle('error', !!isError);
  }

  function fileName() {
    return 'opsec-level-' + state.result.level + '.png';
  }

  /* -------------------------------------------------------------------- FX */

  function syncFxButton() {
    var on = OPSEC.fx.isEnabled();
    el.fxToggle.textContent = 'FX: ' + (on ? 'ON' : 'OFF');
    el.fxToggle.setAttribute('aria-pressed', String(on));
  }

  /* ------------------------------------------------------------------ boot */

  var BOOT_LINES = [
    ['ok', '[ OK ] opsec-scan v1.0 loaded'],
    ['ok', '[ OK ] Question bank mounted: ' + N + ' modules'],
    ['ok', "[ OK ] Outbound connections: BLOCKED (CSP connect-src 'none')"],
    ['ok', '[ OK ] Cookies: 0 · Trackers: 0 · Analytics: 0'],
    ['ok', '[ OK ] Answers stay in memory only. Refresh = wiped.'],
    ['warn', '[ .. ] Awaiting operator...']
  ];

  function runBoot() {
    var log = el.bootLog;
    var i = 0;
    var skipped = false;
    var current = null;
    log.textContent = '';

    state.bootSkip = function () {
      skipped = true;
      if (current) current.finish();
    };

    function next() {
      if (i >= BOOT_LINES.length) {
        state.bootSkip = null;
        return;
      }
      var line = BOOT_LINES[i];
      i += 1;
      if (i > 1) log.appendChild(doc.createTextNode('\n'));
      var s = span(line[0]);
      log.appendChild(s);
      current = OPSEC.fx.type(s, line[1], skipped ? 0 : 6);
      current.done.then(function () {
        if (skipped || !OPSEC.fx.isEnabled()) next();
        else setTimeout(next, 90);
      });
    }
    next();
  }

  /* ------------------------------------------------------------------ quiz */

  function startQuiz() {
    if (state.bootSkip) state.bootSkip();
    clearTimeout(state.advanceTimer);
    clearScanTimers();
    state.index = 0;
    state.busy = false;
    state.answers = [];
    for (var i = 0; i < N; i++) state.answers.push(-1);
    state.result = null;
    showScreen('quiz');
    renderQuestion();
  }

  function renderQuestion() {
    var q = Q[state.index];
    el.qSection.textContent = catLabel[q.category];
    el.qCount.textContent = pad(state.index + 1) + ' / ' + N;
    el.qBar.style.setProperty('--p', ((state.index / N) * 100).toFixed(2) + '%');
    el.qCmd.textContent = './scan --module=' + q.id;
    el.qPromptSr.textContent = q.prompt;
    if (state.promptTyping) state.promptTyping.finish();
    state.promptTyping = OPSEC.fx.type(el.qPromptTyped, q.prompt, 12);
    el.qWhy.textContent = q.why;

    el.qOptions.textContent = '';
    q.options.forEach(function (opt, i) {
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'option';
      b.setAttribute('data-index', String(i));
      b.setAttribute('aria-pressed', String(state.answers[state.index] === i));
      b.style.setProperty('--i', String(i));
      var key = span('key', '[' + (i + 1) + ']');
      key.setAttribute('aria-hidden', 'true');
      var text = span('opt-text');
      text.appendChild(span('opt-label', opt.label));
      if (opt.note) text.appendChild(span('opt-note', opt.note));
      b.appendChild(key);
      b.appendChild(text);
      el.qOptions.appendChild(b);
    });

    el.back.disabled = state.index === 0;
    focusEl(el.qPrompt);
  }

  function choose(i) {
    if (state.screen !== 'quiz' || state.busy) return;
    var q = Q[state.index];
    if (!(i >= 0 && i < q.options.length)) return;
    state.busy = true;
    state.answers[state.index] = i;
    if (state.promptTyping) state.promptTyping.finish();

    var buttons = el.qOptions.querySelectorAll('.option');
    for (var j = 0; j < buttons.length; j++) buttons[j].setAttribute('aria-pressed', String(j === i));
    buttons[i].classList.add('picked');

    state.advanceTimer = setTimeout(function () {
      state.busy = false;
      if (state.index < N - 1) {
        state.index += 1;
        renderQuestion();
      } else {
        runScan();
      }
    }, OPSEC.fx.isEnabled() ? 280 : 120);
  }

  function goBack() {
    if (state.screen !== 'quiz' || state.index === 0) return;
    clearTimeout(state.advanceTimer);
    state.busy = false;
    state.index -= 1;
    renderQuestion();
  }

  /* ------------------------------------------------------------------ scan */

  var SCAN_LINES = [
    'probing operating system telemetry',
    'fingerprinting browser surface',
    'checking message encryption',
    'auditing passwords + 2FA',
    'tracing network exposure',
    'inspecting data at rest',
    'reviewing app supply chain',
    'mapping identity graph',
    'compiling OPSEC level'
  ];

  function clearScanTimers() {
    state.scanTimers.forEach(clearTimeout);
    state.scanTimers = [];
  }

  function runScan() {
    state.result = OPSEC.score(state.answers);
    state.resultDate = new Date();

    if (!OPSEC.fx.isEnabled()) {
      showResult();
      return;
    }

    showScreen('scan');
    el.scanLog.textContent = '';
    el.scanBar.style.setProperty('--p', '0%');
    focusEl(el.scanTitle);

    var step = 260;
    SCAN_LINES.forEach(function (text, i) {
      state.scanTimers.push(
        setTimeout(function () {
          if (i > 0) el.scanLog.appendChild(doc.createTextNode('\n'));
          el.scanLog.appendChild(doc.createTextNode('> ' + text + '... '));
          el.scanLog.appendChild(span('ok', '[DONE]'));
          el.scanBar.style.setProperty('--p', Math.round(((i + 1) / SCAN_LINES.length) * 100) + '%');
        }, i * step)
      );
    });
    state.scanTimers.push(setTimeout(showResult, SCAN_LINES.length * step + 350));
  }

  /* ---------------------------------------------------------------- result */

  function showResult() {
    clearScanTimers();
    if (state.screen === 'result' || !state.result) return;
    var r = state.result;
    showScreen('result');

    el.screens.result.style.setProperty('--rank', r.rank.color);
    el.rRank.textContent = r.rank.title;
    el.rRank.setAttribute('data-text', r.rank.title);
    el.rLine.textContent = r.rank.line;
    el.rLevel.textContent = '0';
    OPSEC.fx.countUp(el.rLevel, r.level, 1300);

    var fills = [];
    el.rCats.textContent = '';
    r.categories.forEach(function (c) {
      var li = doc.createElement('li');
      li.className = 'cat';
      li.style.setProperty('--bar-color', OPSEC.barColor(c.percent));
      var bar = doc.createElement('div');
      bar.className = 'bar';
      bar.setAttribute('aria-hidden', 'true');
      var fill = doc.createElement('div');
      fill.className = 'bar-fill';
      bar.appendChild(fill);
      li.appendChild(span('cat-label', c.label));
      li.appendChild(bar);
      li.appendChild(span('cat-pct', c.percent + '%'));
      el.rCats.appendChild(li);
      fills.push([fill, c.percent]);
    });
    // Let the empty bars paint first so the fill animates in.
    root.requestAnimationFrame(function () {
      root.requestAnimationFrame(function () {
        fills.forEach(function (f) {
          f[0].style.setProperty('--p', f[1] + '%');
        });
      });
    });

    el.rTips.textContent = '';
    r.tips.forEach(function (t) {
      var li = doc.createElement('li');
      li.appendChild(span('tip-cat', '[' + catLabel[t.category] + '] '));
      li.appendChild(doc.createTextNode(t.text));
      if (t.boost > 0) {
        li.appendChild(span('tip-boost', '→ this alone would make you LEVEL ' + t.newLevel + ' (+' + t.boost + ')'));
      }
      el.rTips.appendChild(li);
    });
    el.rTips.hidden = r.tips.length === 0;
    el.rPerfect.hidden = r.tips.length !== 0;

    setStatus('');
    renderCardPreview();
    focusEl(el.rHeading);
  }

  /* ------------------------------------------------------------ share card */

  function setShareButtons(enabled) {
    el.save.disabled = !enabled;
    el.copy.disabled = !enabled;
    el.share.disabled = !enabled;
  }

  function renderCardPreview() {
    if (!state.result) return;
    var token = ++state.card.token;
    el.cardFrame.classList.add('loading');
    setShareButtons(false);
    OPSEC.renderCard(state.result, {
      alias: el.alias.value,
      date: state.resultDate || new Date(),
      siteUrl: OPSEC.SITE_URL
    })
      .then(OPSEC.canvasToBlob)
      .then(function (blob) {
        if (token !== state.card.token) return;
        var oldUrl = state.card.url;
        state.card.blob = blob;
        state.card.url = URL.createObjectURL(blob);
        el.cardPreview.src = state.card.url;
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        el.cardFrame.classList.remove('loading');
        setShareButtons(true);
      })
      .catch(function (err) {
        if (token !== state.card.token) return;
        el.cardFrame.classList.remove('loading');
        setStatus('Could not draw the picture: ' + ((err && err.message) || err), true);
      });
  }

  function savePng() {
    if (!state.card.blob || !state.card.url) return;
    var a = doc.createElement('a');
    a.href = state.card.url;
    a.download = fileName();
    a.rel = 'noopener';
    doc.body.appendChild(a);
    a.click();
    doc.body.removeChild(a);
    setStatus('Saving ' + fileName() + ' to your downloads.');
  }

  function copyImage() {
    if (!state.card.blob || !canCopy) return;
    nav.clipboard.write([new root.ClipboardItem({ 'image/png': state.card.blob })]).then(
      function () {
        setStatus('Copied! Paste it anywhere.');
      },
      function () {
        setStatus("Your browser blocked copying. Use SAVE PNG instead.", true);
      }
    );
  }

  function shareImage() {
    if (!state.card.blob || !canShareFiles) return;
    var r = state.result;
    var file = new root.File([state.card.blob], fileName(), { type: 'image/png' });
    var text = 'I got OPSEC LEVEL ' + r.level + ' (' + r.rank.title + ') on "What is my Opsec Level?"';
    if (OPSEC.SITE_URL) text += ' ' + OPSEC.SITE_URL;
    var data = { files: [file], title: 'My OPSEC level', text: text };
    if (nav.canShare && !nav.canShare(data)) {
      setStatus("Sharing isn't supported here. Use SAVE PNG instead.", true);
      return;
    }
    nav.share(data).then(
      function () {
        setStatus('Shared!');
      },
      function (err) {
        if (err && err.name === 'AbortError') return;
        setStatus('Sharing failed. Use SAVE PNG instead.', true);
      }
    );
  }

  function detectShareSupport() {
    canCopy = !!(nav.clipboard && typeof nav.clipboard.write === 'function' && typeof root.ClipboardItem === 'function');
    if (canCopy && typeof root.ClipboardItem.supports === 'function') {
      try {
        canCopy = root.ClipboardItem.supports('image/png');
      } catch (e) {
        canCopy = false;
      }
    }
    try {
      canShareFiles = !!(
        typeof nav.share === 'function' &&
        typeof nav.canShare === 'function' &&
        typeof root.File === 'function' &&
        nav.canShare({ files: [new root.File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' })] })
      );
    } catch (e) {
      canShareFiles = false;
    }
    el.copy.hidden = !canCopy;
    el.share.hidden = !canShareFiles;
  }

  /* ----------------------------------------------------------- how-it-works */

  function buildRankList() {
    el.howRanks.textContent = '';
    OPSEC.RANKS.forEach(function (r) {
      var li = doc.createElement('li');
      li.style.setProperty('--rank', r.color);
      li.appendChild(span('range', r.min + '–' + r.max));
      li.appendChild(span('name', r.title));
      el.howRanks.appendChild(li);
    });
  }

  /* ---------------------------------------------------------------- events */

  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (state.screen === 'boot') {
      if (state.bootSkip) state.bootSkip();
      return;
    }

    if (state.screen === 'quiz') {
      if (/^[1-9]$/.test(e.key)) {
        if (e.repeat) return;
        var i = Number(e.key) - 1;
        if (i < Q[state.index].options.length) {
          e.preventDefault();
          choose(i);
        }
      } else if (e.key === 'Backspace' || e.key === 'ArrowLeft') {
        e.preventDefault();
        goBack();
      }
      return;
    }

    if (state.screen === 'scan' && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
      e.preventDefault();
      showResult();
    }
  }

  function bind() {
    el.fxToggle.addEventListener('click', function () {
      OPSEC.fx.setEnabled(!OPSEC.fx.isEnabled());
      syncFxButton();
    });

    el.bootLog.addEventListener('click', function () {
      if (state.bootSkip) state.bootSkip();
    });
    el.start.addEventListener('click', startQuiz);

    el.qOptions.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.option') : null;
      if (!btn || !el.qOptions.contains(btn)) return;
      choose(Number(btn.getAttribute('data-index')));
    });
    el.back.addEventListener('click', goBack);

    el.scanSkip.addEventListener('click', showResult);

    el.alias.addEventListener('input', function () {
      clearTimeout(state.aliasTimer);
      state.aliasTimer = setTimeout(renderCardPreview, 250);
    });
    el.save.addEventListener('click', savePng);
    el.copy.addEventListener('click', copyImage);
    el.share.addEventListener('click', shareImage);
    el.retake.addEventListener('click', startQuiz);

    doc.addEventListener('keydown', onKeyDown);
  }

  /* ------------------------------------------------------------------ init */

  el.alias.maxLength = OPSEC.ALIAS_MAX;
  OPSEC.fx.initRain($('rain'));
  syncFxButton();
  buildRankList();
  detectShareSupport();
  bind();
  showScreen('boot');
  runBoot();

  /* Read-only hooks for the automated tests. */
  OPSEC.app = {
    screen: function () {
      return state.screen;
    },
    index: function () {
      return state.index;
    },
    answers: function () {
      return state.answers.slice();
    },
    result: function () {
      return state.result;
    },
    cardReady: function () {
      return !!state.card.blob && !el.cardFrame.classList.contains('loading');
    }
  };
})(window);
