/*
 * What is my Opsec Level? — scoring (pure functions, no DOM, no network).
 *
 * answers: an array with one option index per question, in OPSEC.QUESTIONS order.
 *
 * level    = round(100 × Σ(weight × points) / Σ(weight × 10))   → 0–100
 * category = the same formula using only that category's questions
 * tips     = questions not at their best answer, biggest weighted gain first
 */
(function (root) {
  'use strict';

  var OPSEC = (root.OPSEC = root.OPSEC || {});

  var MAX_POINTS = 10;
  var MAX_TIPS = 5;

  function percent(earned, possible) {
    if (possible <= 0) return 0;
    var value = Math.round((100 * earned) / possible);
    return Math.min(100, Math.max(0, value));
  }

  function rankFor(level) {
    var ranks = OPSEC.RANKS;
    for (var i = 0; i < ranks.length; i++) {
      if (level >= ranks[i].min && level <= ranks[i].max) return ranks[i];
    }
    throw new Error('No rank covers level ' + level);
  }

  function bestIndex(question) {
    var best = 0;
    for (var i = 1; i < question.options.length; i++) {
      if (question.options[i].points > question.options[best].points) best = i;
    }
    return best;
  }

  /* Throws a clear error when the answers can't be scored. */
  function validate(answers, questions) {
    if (!Array.isArray(answers)) throw new TypeError('answers must be an array');
    if (answers.length !== questions.length) {
      throw new RangeError('expected ' + questions.length + ' answers, got ' + answers.length);
    }
    for (var i = 0; i < questions.length; i++) {
      var a = answers[i];
      if (typeof a !== 'number' || Math.floor(a) !== a || a < 0 || a >= questions[i].options.length) {
        throw new RangeError('invalid answer for question "' + questions[i].id + '": ' + String(a));
      }
    }
  }

  /* Level only (used for the "what if" numbers on tips). */
  function levelOf(answers, questions) {
    var earned = 0;
    var possible = 0;
    for (var i = 0; i < questions.length; i++) {
      earned += questions[i].weight * questions[i].options[answers[i]].points;
      possible += questions[i].weight * MAX_POINTS;
    }
    return percent(earned, possible);
  }

  function score(answers) {
    var questions = OPSEC.QUESTIONS;
    validate(answers, questions);

    var level = levelOf(answers, questions);

    var categories = OPSEC.CATEGORIES.map(function (cat) {
      var earned = 0;
      var possible = 0;
      for (var i = 0; i < questions.length; i++) {
        if (questions[i].category !== cat.id) continue;
        earned += questions[i].weight * questions[i].options[answers[i]].points;
        possible += questions[i].weight * MAX_POINTS;
      }
      return { id: cat.id, label: cat.label, percent: percent(earned, possible) };
    });

    var candidates = [];
    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      var points = q.options[answers[i]].points;
      if (points >= MAX_POINTS) continue;
      var improved = answers.slice();
      improved[i] = bestIndex(q);
      candidates.push({
        questionId: q.id,
        order: i,
        category: q.category,
        gain: q.weight * (MAX_POINTS - points),
        newLevel: levelOf(improved, questions),
        text: q.tip
      });
    }
    candidates.sort(function (a, b) {
      return b.gain - a.gain || a.order - b.order;
    });
    var tips = candidates.slice(0, MAX_TIPS).map(function (t) {
      return {
        questionId: t.questionId,
        category: t.category,
        gain: t.gain,
        newLevel: t.newLevel,
        boost: t.newLevel - level,
        text: t.text
      };
    });

    return { level: level, rank: rankFor(level), categories: categories, tips: tips };
  }

  OPSEC.MAX_POINTS = MAX_POINTS;
  OPSEC.MAX_TIPS = MAX_TIPS;
  OPSEC.rankFor = rankFor;
  OPSEC.bestIndex = bestIndex;
  OPSEC.score = score;
})(typeof window !== 'undefined' ? window : this);
