/*
 * Unit tests for the question bank and scoring. Open tests/test.html in a browser.
 * Results are shown on the page and exposed as window.__results for automation.
 */
(function () {
  'use strict';

  var OPSEC = window.OPSEC;
  var results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name: name, ok: true });
    } catch (err) {
      results.push({ name: name, ok: false, error: String((err && err.message) || err) });
    }
  }

  function assert(cond, msg) {
    if (!cond) throw new Error(msg || 'assertion failed');
  }

  function assertEqual(actual, expected, msg) {
    if (actual !== expected) {
      throw new Error((msg ? msg + ': ' : '') + 'expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
    }
  }

  function assertThrows(fn, msg) {
    var threw = false;
    try {
      fn();
    } catch (e) {
      threw = true;
    }
    if (!threw) throw new Error(msg || 'expected an error');
  }

  /* Small seeded PRNG (mulberry32) so random tests are repeatable. */
  function rng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var Q = OPSEC.QUESTIONS;

  function bestAnswers() {
    return Q.map(function (q) {
      return OPSEC.bestIndex(q);
    });
  }

  function worstAnswers() {
    return Q.map(function (q) {
      var worst = 0;
      q.options.forEach(function (o, i) {
        if (o.points < q.options[worst].points) worst = i;
      });
      return worst;
    });
  }

  function randomAnswers(rand) {
    return Q.map(function (q) {
      return Math.floor(rand() * q.options.length);
    });
  }

  /* Independent re-implementation of the level formula, used to cross-check. */
  function expectedLevel(answers, filterCat) {
    var earned = 0;
    var possible = 0;
    Q.forEach(function (q, i) {
      if (filterCat && q.category !== filterCat) return;
      earned += q.weight * q.options[answers[i]].points;
      possible += q.weight * 10;
    });
    return Math.round((earned * 100) / possible);
  }

  /* ------------------------------------------------------------ data checks */

  test('there are 21 questions', function () {
    assertEqual(Q.length, 21);
  });

  test('question ids are unique', function () {
    var seen = {};
    Q.forEach(function (q) {
      assert(!seen[q.id], 'duplicate id ' + q.id);
      seen[q.id] = true;
    });
  });

  test('categories are unique and each one has questions', function () {
    var ids = {};
    OPSEC.CATEGORIES.forEach(function (c) {
      assert(!ids[c.id], 'duplicate category ' + c.id);
      assert(typeof c.label === 'string' && c.label.length > 0, 'category label');
      ids[c.id] = 0;
    });
    Q.forEach(function (q) {
      assert(q.category in ids, q.id + ' has unknown category ' + q.category);
      ids[q.category]++;
    });
    Object.keys(ids).forEach(function (id) {
      assert(ids[id] > 0, 'category ' + id + ' has no questions');
    });
  });

  test('every question has text, a weight of 1–3 and 2–9 options', function () {
    Q.forEach(function (q) {
      ['prompt', 'why', 'tip'].forEach(function (k) {
        assert(typeof q[k] === 'string' && q[k].trim().length > 10, q.id + '.' + k + ' missing');
      });
      assert(q.weight === 1 || q.weight === 2 || q.weight === 3, q.id + ' weight');
      assert(q.options.length >= 2 && q.options.length <= 9, q.id + ' option count');
    });
  });

  test('option points are integers 0–10, with exactly one best answer worth 10', function () {
    Q.forEach(function (q) {
      var tens = 0;
      var below = 0;
      q.options.forEach(function (o) {
        assert(typeof o.label === 'string' && o.label.trim().length > 0, q.id + ' option label');
        assert(o.note === undefined || (typeof o.note === 'string' && o.note.length > 0), q.id + ' option note');
        assert(Number.isInteger(o.points) && o.points >= 0 && o.points <= 10, q.id + ' points ' + o.points);
        if (o.points === 10) tens++;
        else below++;
      });
      assertEqual(tens, 1, q.id + ' options worth 10');
      assert(below >= 1, q.id + ' needs a non-best option');
    });
  });

  test('no two options of a question look identical', function () {
    Q.forEach(function (q) {
      var seen = {};
      q.options.forEach(function (o) {
        var key = o.label + '|' + (o.note || '');
        assert(!seen[key], q.id + ' duplicate option ' + key);
        seen[key] = true;
      });
    });
  });

  test('ranks cover 0–100 with no gaps or overlaps', function () {
    var R = OPSEC.RANKS;
    assertEqual(R[0].min, 0, 'first rank min');
    assertEqual(R[R.length - 1].max, 100, 'last rank max');
    R.forEach(function (r, i) {
      assert(r.min <= r.max, r.title + ' min<=max');
      assert(r.title && r.line && /^#[0-9a-f]{6}$/i.test(r.color), r.title + ' fields');
      if (i > 0) assertEqual(r.min, R[i - 1].max + 1, r.title + ' starts right after previous');
    });
  });

  /* --------------------------------------------------------------- scoring */

  test('best answers give LEVEL 100, GHOST, all bars 100 and no tips', function () {
    var r = OPSEC.score(bestAnswers());
    assertEqual(r.level, 100);
    assertEqual(r.rank.title, 'GHOST');
    r.categories.forEach(function (c) {
      assertEqual(c.percent, 100, c.id);
    });
    assertEqual(r.tips.length, 0);
  });

  test('worst answers give the expected level (6) and GLASS HOUSE', function () {
    var a = worstAnswers();
    var r = OPSEC.score(a);
    assertEqual(r.level, expectedLevel(a));
    assertEqual(r.level, 6);
    assertEqual(r.rank.title, 'GLASS HOUSE');
    assertEqual(r.tips.length, 5);
  });

  test('random answers: level, categories and rank match an independent calculation', function () {
    var rand = rng(1337);
    for (var n = 0; n < 500; n++) {
      var a = randomAnswers(rand);
      var r = OPSEC.score(a);
      assertEqual(r.level, expectedLevel(a), 'level');
      assert(Number.isInteger(r.level) && r.level >= 0 && r.level <= 100, 'level range');
      assert(r.level >= r.rank.min && r.level <= r.rank.max, 'rank range');
      assertEqual(r.categories.length, OPSEC.CATEGORIES.length, 'category count');
      r.categories.forEach(function (c) {
        assertEqual(c.percent, expectedLevel(a, c.id), 'category ' + c.id);
      });
    }
  });

  test('improving any single answer never lowers the level', function () {
    var rand = rng(42);
    for (var n = 0; n < 200; n++) {
      var a = randomAnswers(rand);
      var base = OPSEC.score(a).level;
      Q.forEach(function (q, i) {
        var current = q.options[a[i]].points;
        q.options.forEach(function (o, j) {
          if (o.points <= current) return;
          var b = a.slice();
          b[i] = j;
          assert(OPSEC.score(b).level >= base, 'q ' + q.id + ' option ' + j + ' lowered level');
        });
      });
    }
  });

  test('tips: at most 5, sorted by gain then question order, never for best answers', function () {
    var rand = rng(7);
    for (var n = 0; n < 300; n++) {
      var a = randomAnswers(rand);
      var r = OPSEC.score(a);
      var notBest = Q.filter(function (q, i) {
        return q.options[a[i]].points < 10;
      }).length;
      assertEqual(r.tips.length, Math.min(5, notBest), 'tip count');
      var order = Q.map(function (q) {
        return q.id;
      });
      for (var t = 0; t < r.tips.length; t++) {
        var tip = r.tips[t];
        var qi = order.indexOf(tip.questionId);
        assert(qi >= 0, 'tip question exists');
        assert(Q[qi].options[a[qi]].points < 10, 'tip for a best answer');
        assertEqual(tip.gain, Q[qi].weight * (10 - Q[qi].options[a[qi]].points), 'gain');
        assertEqual(tip.text, Q[qi].tip, 'tip text');
        var fixed = a.slice();
        fixed[qi] = OPSEC.bestIndex(Q[qi]);
        assertEqual(tip.newLevel, expectedLevel(fixed), 'newLevel');
        assertEqual(tip.boost, tip.newLevel - r.level, 'boost');
        assert(tip.boost >= 0, 'boost >= 0');
        if (t > 0) {
          var prev = r.tips[t - 1];
          var prevIdx = order.indexOf(prev.questionId);
          assert(prev.gain > tip.gain || (prev.gain === tip.gain && prevIdx < qi), 'tip order');
        }
      }
    }
  });

  test('invalid answers throw', function () {
    var good = bestAnswers();
    assertThrows(function () {
      OPSEC.score(null);
    }, 'null');
    assertThrows(function () {
      OPSEC.score(good.slice(1));
    }, 'too short');
    assertThrows(function () {
      OPSEC.score(good.concat([0]));
    }, 'too long');
    var bad = good.slice();
    bad[0] = Q[0].options.length;
    assertThrows(function () {
      OPSEC.score(bad);
    }, 'out of range');
    bad[0] = -1;
    assertThrows(function () {
      OPSEC.score(bad);
    }, 'negative');
    bad[0] = 0.5;
    assertThrows(function () {
      OPSEC.score(bad);
    }, 'fraction');
    bad[0] = '0';
    assertThrows(function () {
      OPSEC.score(bad);
    }, 'string');
    bad[0] = undefined;
    assertThrows(function () {
      OPSEC.score(bad);
    }, 'missing');
  });

  test('rankFor handles every boundary and rejects out-of-range levels', function () {
    OPSEC.RANKS.forEach(function (r) {
      assertEqual(OPSEC.rankFor(r.min).title, r.title, 'min ' + r.min);
      assertEqual(OPSEC.rankFor(r.max).title, r.title, 'max ' + r.max);
    });
    assertThrows(function () {
      OPSEC.rankFor(-1);
    }, '-1');
    assertThrows(function () {
      OPSEC.rankFor(101);
    }, '101');
  });

  test('every level from 0 to 100 has exactly one rank', function () {
    for (var lvl = 0; lvl <= 100; lvl++) {
      var hits = OPSEC.RANKS.filter(function (r) {
        return lvl >= r.min && lvl <= r.max;
      }).length;
      assertEqual(hits, 1, 'level ' + lvl);
    }
  });

  /* ---------------------------------------------------------------- report */

  var passed = results.filter(function (r) {
    return r.ok;
  }).length;
  window.__results = { passed: passed, failed: results.length - passed, tests: results };

  var summary = document.getElementById('summary');
  summary.textContent = passed + ' / ' + results.length + ' tests passed';
  summary.className = passed === results.length ? 'pass' : 'fail';

  var list = document.getElementById('list');
  results.forEach(function (r) {
    var li = document.createElement('li');
    li.className = r.ok ? 'pass' : 'fail';
    li.textContent = (r.ok ? '✔ ' : '✘ ') + r.name + (r.ok ? '' : ' — ' + r.error);
    list.appendChild(li);
  });
})();
