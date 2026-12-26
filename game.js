/* Guess the Airport — game logic. Airport data lives in airports.js. */
(function () {
  'use strict';

  var STORE = 'guess-the-airport-v1';
  var ALL = (window.AIRPORTS || []).filter(function (a) { return a.photos && a.photos.length; });
  var TOTAL = ALL.length; // one flight goes through every airport once

  var $ = function (id) { return document.getElementById(id); };
  var save = load();
  var game = null;

  function load() {
    try { return Object.assign({ seen: [], missed: [] }, JSON.parse(localStorage.getItem(STORE)) || {}); }
    catch (e) { return { seen: [], missed: [] }; }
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
    $('btn-start').textContent = remaining().length < TOTAL ? 'Continue flight' : 'Start flight';
    flaps();
    show('start');
  }

  /* Airports he has not done yet, in random order. Progress is saved, so he can stop and come back. */
  function remaining() {
    var codes = ALL.map(function (a) { return a.code; });
    save.seen = save.seen.filter(function (c) { return codes.indexOf(c) >= 0; });
    return shuffle(ALL.filter(function (a) { return save.seen.indexOf(a.code) < 0; }));
  }

  /* 3 wrong answers: two from the same region where possible, so it is not too easy. */
  function pickChoices(answer) {
    var others = shuffle(ALL.filter(function (a) { return a.code !== answer.code; }));
    var near = others.filter(function (a) { return a.region && a.region === answer.region; }).slice(0, 2);
    var rest = others.filter(function (a) { return near.indexOf(a) < 0; });
    return shuffle([answer].concat(near, rest.slice(0, 3 - near.length)));
  }

  function startGame() {
    var list = remaining();
    if (!list.length) { endGame(); return; }
    game = { list: list, i: 0 };
    startRound();
    show('round');
  }

  function startOver() {
    save.seen = [];
    save.missed = [];
    persist();
    startGame();
  }

  function startRound() {
    var a = game.list[game.i];
    // Photos are shown in the order they are listed in airports.js: runway or aerial view, inside the terminal, then the landmark.
    game.round = { airport: a, photos: a.photos.slice(0, 3), shown: 1, view: 0, done: false };
    $('question').hidden = false;
    $('answer').hidden = true;
    $('hud-round').textContent = (save.seen.length + 1) + ' of ' + TOTAL;
    $('try-again').hidden = true;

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
    if (left > 0) {
      hint.disabled = false;
      hint.textContent = 'Show another photo';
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
    var a = r.airport;

    // Wrong guess: cross it out and let him keep guessing.
    if (code !== a.code) {
      btn.disabled = true;
      btn.classList.add('wrong');
      // Remember the miss right away, so it still counts if he leaves and comes back.
      if (save.missed.indexOf(a.code) < 0) { save.missed.push(a.code); persist(); }
      var t = $('try-again');
      t.textContent = '✘ Not ' + code + '. Have another guess.';
      t.hidden = false;
      t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake');
      return;
    }

    r.done = true;
    if (save.seen.indexOf(a.code) < 0) save.seen.push(a.code);
    persist();

    var v = $('verdict');
    v.className = 'verdict good';
    v.textContent = '✔ Correct!';

    $('rev-code').textContent = a.code;
    $('rev-name').textContent = a.name;
    $('rev-city').textContent = a.city;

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

    $('btn-next').textContent = game.i + 1 < game.list.length ? 'Next airport' : 'Finish';
    $('question').hidden = true;
    $('answer').hidden = false;
    $('verdict').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function next() {
    game.i++;
    if (game.i < game.list.length) startRound(); else endGame();
  }

  function endGame() {
    var ul = $('end-list');
    ul.innerHTML = '';
    var first = save.seen.filter(function (c) { return save.missed.indexOf(c) < 0; }).length;
    $('score-num').textContent = first + ' of ' + save.seen.length;
    save.seen.forEach(function (code) {
      var ap = ALL.filter(function (x) { return x.code === code; })[0];
      if (!ap) return;
      var li = document.createElement('li');
      var m = document.createElement('span');
      var hit = save.missed.indexOf(code) < 0;
      m.className = hit ? 'ok' : 'no'; m.textContent = hit ? '✔' : '✘';
      var n = document.createElement('span');
      n.textContent = ap.code + ' · ' + ap.name;
      li.appendChild(m); li.appendChild(n);
      ul.appendChild(li);
    });
    flaps();
    show('end');
  }

  $('btn-start').onclick = startGame;
  $('btn-again').onclick = startOver;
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
