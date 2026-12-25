/* Guess the Airport — game logic. Airport data lives in airports.js. */
(function () {
  'use strict';

  var ROUNDS = 5;
  var POINTS = [3, 2, 1]; // points for answering with 1, 2 or 3 photos shown
  var STORE = 'guess-the-airport-v1';
  var ALL = (window.AIRPORTS || []).filter(function (a) { return a.photos && a.photos.length; });

  var $ = function (id) { return document.getElementById(id); };
  var save = load();
  var game = null;

  function load() {
    try { return Object.assign({ best: 0, bestStreak: 0, streak: 0, games: 0, seen: [] }, JSON.parse(localStorage.getItem(STORE)) || {}); }
    catch (e) { return { best: 0, bestStreak: 0, streak: 0, games: 0, seen: [] }; }
  }
  function persist() { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch (e) {} }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function show(name) {
    ['start', 'round', 'end'].forEach(function (s) { $('screen-' + s).hidden = s !== name; });
    window.scrollTo(0, 0);
  }

  function flaps() {
    document.querySelectorAll('.flaps').forEach(function (el) {
      el.innerHTML = '';
      el.dataset.text.split('').forEach(function (ch, i) {
        var t = document.createElement('i');
        if (ch === ' ') t.className = 'sp'; else t.textContent = ch;
        t.style.animationDelay = (i * 60) + 'ms';
        el.appendChild(t);
      });
    });
  }

  function renderStart() {
    $('best-score').textContent = save.games ? save.best + '/15' : '–';
    $('best-streak').textContent = save.games ? save.bestStreak : '–';
    $('games-played').textContent = save.games;
    flaps();
    show('start');
  }

  /* Pick 5 airports, preferring ones he has not seen lately. */
  function pickAirports() {
    var codes = ALL.map(function (a) { return a.code; });
    save.seen = save.seen.filter(function (c) { return codes.indexOf(c) >= 0; });
    var fresh = shuffle(ALL.filter(function (a) { return save.seen.indexOf(a.code) < 0; }));
    if (fresh.length < ROUNDS) {
      save.seen = [];
      var have = fresh.map(function (a) { return a.code; });
      fresh = fresh.concat(shuffle(ALL.filter(function (a) { return have.indexOf(a.code) < 0; })));
    }
    return fresh.slice(0, ROUNDS);
  }

  /* 3 wrong answers: two from the same region where possible, so it is not too easy. */
  function pickChoices(answer) {
    var others = shuffle(ALL.filter(function (a) { return a.code !== answer.code; }));
    var near = others.filter(function (a) { return a.region && a.region === answer.region; }).slice(0, 2);
    var rest = others.filter(function (a) { return near.indexOf(a) < 0; });
    return shuffle([answer].concat(near, rest.slice(0, 3 - near.length)));
  }

  function startGame() {
    game = { list: pickAirports(), i: 0, score: 0, correct: 0, log: [] };
    startRound();
    show('round');
  }

  function startRound() {
    var a = game.list[game.i];
    // Photos are shown in the order they are listed in airports.js: runway or aerial view, inside the terminal, then the landmark.
    game.round = { airport: a, photos: a.photos.slice(0, 3), shown: 1, view: 0, done: false };
    $('question').hidden = false;
    $('answer').hidden = true;
    $('hud-round').textContent = (game.i + 1) + '/' + ROUNDS;
    $('hud-score').textContent = game.score;
    $('hud-streak').textContent = save.streak;

    var box = $('choices');
    box.innerHTML = '';
    pickChoices(a).forEach(function (c) {
      var b = document.createElement('button');
      b.className = 'btn choice';
      b.dataset.code = c.code;
      b.innerHTML = '<span class="cc"></span><span><span class="cn"></span><span class="ct"></span></span>';
      b.querySelector('.cc').textContent = c.code;
      b.querySelector('.cn').textContent = c.name;
      b.querySelector('.ct').textContent = c.city;
      b.onclick = function () { answer(c.code, b); };
      box.appendChild(b);
    });
    renderPhotos();
    window.scrollTo(0, 0);
  }

  function renderPhotos() {
    var r = game.round;
    var p = r.photos[r.view];
    $('photo').src = p.file;
    $('photo-kind').textContent = p.kind || 'Photo';
    $('photo-count').textContent = 'Photo ' + (r.view + 1) + ' of ' + r.shown;

    var th = $('thumbs');
    th.innerHTML = '';
    if (r.shown > 1) {
      r.photos.slice(0, r.shown).forEach(function (ph, i) {
        var b = document.createElement('button');
        b.className = i === r.view ? 'on' : '';
        b.setAttribute('aria-label', 'Show photo ' + (i + 1));
        var im = document.createElement('img');
        im.src = ph.file; im.alt = '';
        b.appendChild(im);
        b.onclick = function () { r.view = i; renderPhotos(); };
        th.appendChild(b);
      });
    }

    var left = r.photos.length - r.shown;
    var hint = $('btn-hint');
    var worth = POINTS[r.shown - 1];
    $('worth').textContent = worth;
    $('worth-word').textContent = worth === 1 ? 'point' : 'points';
    if (left > 0) {
      var next = POINTS[r.shown];
      hint.disabled = false;
      hint.textContent = 'Show another photo (worth ' + next + ')';
    } else {
      hint.disabled = true;
      hint.textContent = 'No more photos';
    }
  }

  function hint() {
    var r = game.round;
    if (r.done || r.shown >= r.photos.length) return;
    r.shown++;
    r.view = r.shown - 1;
    renderPhotos();
  }

  function answer(code, btn) {
    var r = game.round;
    if (r.done) return;
    r.done = true;
    var a = r.airport;
    var right = code === a.code;
    var pts = right ? POINTS[r.shown - 1] : 0;

    game.score += pts;
    if (right) { game.correct++; save.streak++; } else { save.streak = 0; }
    if (save.streak > save.bestStreak) save.bestStreak = save.streak;
    if (save.seen.indexOf(a.code) < 0) save.seen.push(a.code);
    persist();
    game.log.push({ airport: a, right: right, pts: pts });

    document.querySelectorAll('.choice').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.code === a.code) b.classList.add('right');
    });
    if (!right) btn.classList.add('wrong');

    $('hud-score').textContent = game.score;
    $('hud-streak').textContent = save.streak;
    if (right) bump($('hud-score'));

    var v = $('verdict');
    v.className = 'verdict ' + (right ? 'good' : 'bad');
    v.textContent = right ? '✔ Correct! +' + pts + (pts === 1 ? ' point' : ' points') : '✘ Not ' + code + ' this time';

    $('rev-code').textContent = a.code;
    $('rev-name').textContent = a.name;
    $('rev-city').textContent = a.city;
    $('rev-fact').textContent = a.fact;

    // Show every photo of this airport now, with credits.
    r.shown = r.photos.length;
    renderPhotos();
    var ol = $('rev-credits');
    ol.innerHTML = '';
    r.photos.forEach(function (p) {
      var li = document.createElement('li');
      li.appendChild(document.createTextNode((p.kind ? p.kind + ': ' : '') + (p.credit || 'Unknown') + (p.license ? ', ' + p.license : '')));
      if (p.source) {
        li.appendChild(document.createTextNode(' — '));
        var l = document.createElement('a');
        l.href = p.source; l.target = '_blank'; l.rel = 'noopener'; l.textContent = 'source';
        li.appendChild(l);
      }
      ol.appendChild(li);
    });

    $('btn-next').textContent = game.i + 1 < ROUNDS ? 'Next round' : 'See my score';
    $('question').hidden = true;
    $('answer').hidden = false;
    $('verdict').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  function next() {
    game.i++;
    if (game.i < ROUNDS) startRound(); else endGame();
  }

  function endGame() {
    save.games++;
    if (game.score > save.best) save.best = game.score;
    persist();
    var max = ROUNDS * POINTS[0];
    $('end-score').textContent = game.score;
    $('end-correct').textContent = game.correct + '/' + ROUNDS;
    $('end-streak').textContent = save.streak;
    $('end-best').textContent = save.best + '/' + max;
    var s = game.score;
    $('end-msg').textContent =
      s === max ? 'Perfect flight, Captain! Greased every landing.' :
      s >= 12 ? 'Smooth landing. You know your airports.' :
      s >= 8 ? 'On time and on course. Nice flying.' :
      s >= 4 ? 'A few bumps, but you made it to the gate.' :
      'Bit of a go-around. Ready for another try?';
    var ul = $('end-list');
    ul.innerHTML = '';
    game.log.forEach(function (g) {
      var li = document.createElement('li');
      var m = document.createElement('span');
      m.className = g.right ? 'ok' : 'no';
      m.textContent = g.right ? '✔' : '✘';
      var n = document.createElement('span');
      n.textContent = g.airport.code + ' · ' + g.airport.name;
      var p = document.createElement('span');
      p.className = 'pts'; p.textContent = '+' + g.pts;
      li.appendChild(m); li.appendChild(n); li.appendChild(p);
      ul.appendChild(li);
    });
    flaps();
    show('end');
  }

  $('btn-start').onclick = startGame;
  $('btn-again').onclick = startGame;
  $('btn-hint').onclick = hint;
  $('btn-next').onclick = next;
  $('photo').onclick = function () { $('zoom-img').src = $('photo').src; $('zoom').hidden = false; };
  $('zoom').onclick = function () { $('zoom').hidden = true; };

  renderStart();

  // Home-screen / offline support.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    // When an updated version takes over, reload once so game files and photos match.
    var hadWorker = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadWorker && !reloaded) { reloaded = true; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js').then(function () {
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      var files = [];
      ALL.forEach(function (a) { a.photos.forEach(function (p) { files.push(p.file); }); });
      if (reg.active) reg.active.postMessage({ cachePhotos: files });
    }).catch(function () {});
  }
})();
