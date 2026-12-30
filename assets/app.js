/* The Wrapped: moments for everyone, then a name, then moments made for that person.
   Every task is a ball. The picture on each screen is the same balls, sorted in another way: see EVERYONE, QUESTIONS and PERSONAL.
   Words come from content/copy.js, numbers from stats.js, and colours and sizes from tokens.css. */
(function () {
  'use strict';

  var COPY = window.WRAPPED_COPY, SAY = COPY.settings;
  if (!window.WRAPPED_DATA) { document.getElementById('cards').textContent = SAY.noData; return; }

  var S = window.WrappedStats.compute(window.WRAPPED_DATA, window.WRAPPED_DECISIONS, window.WRAPPED_CAST);
  var DAY = 864e5;
  var FEW = 6;             /* up to this many shared tasks, a person sees every one as its own row */
  var DULL = /\b(fix|fixes|bug|bugs|issue|issues|error|failure|script)\b/i; /* the year in short leaves these out where it can */
  var SHORT = /^(po|tc|bom|ltv|dpr|nbfc|qb|won|crm|fep|sm|smh|api|pan|ql|jsm|cron|msme|dcr|pc|le|tfr|nss|ocr|cc)$/; /* words written in capitals */
  var SHY = 10;            /* below this many shared tasks, no screen says the number */
  var LABEL = 0.25;        /* desktop: share of the width that row labels take, left of the picture */
  var people = {};
  S.people.forEach(function (p) { people[p.id] = p; });

  /* ================= Small helpers ================= */
  function $(id) { return document.getElementById(id); }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function button(text, act, cls) { var b = el('button', text, cls); b.type = 'button'; b.onclick = act; return b; }
  function count(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function tasks(n) { return count(n, SAY.task, SAY.tasks); }
  function wide() { return innerWidth >= 900; }
  function token(name) { return getComputedStyle(document.body).getPropertyValue(name).trim(); }
  function px(name) { return parseFloat(token(name)); }
  function rem(n) { return n * parseFloat(getComputedStyle(document.documentElement).fontSize); }
  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); }
  function mix(a, b, k) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(',') + ')'; }
  function sum(list) { return list.reduce(function (a, b) { return a + b; }, 0); }
  function most(list) { return Math.max.apply(null, list); }
  function has(t, id) { return t.people.indexOf(id) >= 0; }

  /* Put the numbers into a sentence. A misspelt {placeholder} is reported, never shown. */
  function fill(text, values) {
    return (text || '').replace(/\{(\w+)\}/g, function (all, key) {
      if (values[key] != null) return values[key];
      console.warn('copy.js: unknown placeholder ' + all + ' in "' + text + '"');
      return '';
    }).replace(/\s+([.,?])/g, '$1').trim();
  }
  function nameOf(p) { return p.name; }
  function join(list) { return list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' ' + SAY.and + ' ' + list[list.length - 1]; }
  function names(t, except) {
    var n = t.people.filter(function (id) { return id !== except; }).map(function (id) { return people[id].name; });
    if (n.length > 4) n = n.slice(0, 3).concat(count(n.length - 3, SAY.other, SAY.others));
    return join(n);
  }
  function monthRange(p) {
    return SAY.months[p.firstMonth] + (p.lastMonth > p.firstMonth ? ' ' + SAY.to + ' ' + SAY.months[p.lastMonth] : '') + ' 2026';
  }
  function weekName(w) {
    /* The plans start on a Tuesday, so a week is named after its Tuesday. */
    var d = new Date(window.WrappedStats.YEAR_START + (w * 7 + 1) * DAY);
    return d.getUTCDate() + ' ' + SAY.months[d.getUTCMonth()];
  }
  function monthOf(x) { return SAY.months[window.WrappedStats.monthOf(x.first.date)]; }

  /* The same shuffle every time for the same person and question. */
  function shuffle(list, seed) {
    var h = 2166136261, a = list.slice();
    seed.split('').forEach(function (c) { h = Math.imul(h ^ c.charCodeAt(0), 16777619); });
    for (var i = a.length - 1; i > 0; i--) {
      h = Math.imul(h ^ (h >>> 15), 2246822507) + i;
      var j = (h >>> 0) % (i + 1), keep = a[i];
      a[i] = a[j]; a[j] = keep;
    }
    return a;
  }

  function none() { return false; }
  function all() { return true; }

  /* ================= The picture =================
     Every task is a ball. Its size is the number of people who were on it, its colour is the developer.
     A layout takes the empty box on its screen and returns { key: { task, x, y, r, lit, colour } }.
     A key is "taskId", or "taskId@developerId" when a task is drawn once per developer. */
  var palette = {};                       /* person's id -> name of a colour in tokens.css */
  S.topDevs.forEach(function (d, i) { palette[d.id] = '--ball-' + (i % 5 + 1); });
  S.team.forEach(function (d, i) { palette[d.id] = i % 2 ? '--ball-7' : '--ball-6'; });
  /* The colour of a person's own screens. */
  function colourFor(p) { return palette[p.id] || (p.role === 'dev' ? '--ball-own' : null); }
  function colourOf(t) {
    var known = t.people.filter(function (id) { return palette[id]; }).sort(function (a, b) { return (people[a].role === 'team') - (people[b].role === 'team'); })[0]; /* the developer's colour comes first */
    return known ? palette[known] : '--ball-other';
  }

  /* How wide a ball is, next to the others. */
  function sizeOf(t) { return t.crowd; }

  /* Drop balls into a w by h box and let them settle. sizes: relative radii. Always the same for the same input. */
  var settled = {};
  function drop(sizes, w, h, biggest) {
    var key = [sizes.join(), Math.round(w), Math.round(h), biggest].join('|');
    if (settled[key]) return settled[key];
    var area = sum(sizes.map(function (r) { return r * r * Math.PI; })), top = most(sizes), spots;
    var k = Math.min(Math.sqrt(w * h * 0.74 / area), biggest / top, w * 0.48 / top);
    for (var tries = 0; tries < 20; tries++, k *= 0.95) {
      spots = settle(sizes.map(function (r) { return r * k; }), w);
      if (most(spots.map(function (s) { return s.y + s.r; })) <= h && !squashed(spots)) break;
    }
    return (settled[key] = spots);
  }
  function squashed(spots) {
    return spots.length < 40 && spots.some(function (a, i) {
      return spots.slice(i + 1).some(function (b) { return Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.985; });
    });
  }
  /* y counts up from the floor. */
  function settle(radii, w) {
    var big = most(radii), cell = big * 2, x = 0, y = big, row = 0, i, step;
    var balls = radii.map(function (r, n) {
      if (x + r * 2 > w) { x = 0; y += row * 2; row = 0; }
      var b = { n: n, r: r, x: Math.min(w - r, x + r + ((n * 37) % 11) / 11 * r * 0.4), y: y };
      x += r * 2.1; row = Math.max(row, r);
      return b;
    });
    for (step = 0; step < 300; step++) {
      var pull = Math.max(0.6, big * 0.16) * Math.max(0, 1 - step / 225), grid; /* the pull fades, so nothing ends up squashed */
      balls.forEach(function (b) { b.y -= pull; });
      for (var pass = 0; pass < (step < 225 ? 3 : 6); pass++) {
        grid = {};
        balls.forEach(function (b) {
          var gx = Math.floor(b.x / cell), gy = Math.floor(b.y / cell), at = gx + ',' + gy;
          for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
            var near = grid[(gx + dx) + ',' + (gy + dy)];
            for (i = 0; near && i < near.length; i++) {
              var o = near[i], ax = b.x - o.x, ay = b.y - o.y, d = Math.sqrt(ax * ax + ay * ay) || 0.01, over = b.r + o.r - d;
              if (over > 0) {
                var share = o.r * o.r / (b.r * b.r + o.r * o.r), ux = ax / d, uy = ay / d;
                b.x += ux * over * share; b.y += uy * over * share;
                o.x -= ux * over * (1 - share); o.y -= uy * over * (1 - share);
              }
            }
          }
          (grid[at] = grid[at] || []).push(b);
        });
        balls.forEach(function (b) { b.x = Math.max(b.r, Math.min(w - b.r, b.x)); b.y = Math.max(b.r, b.y); });
      }
    }
    return balls;
  }

  /* A heap on the floor of the box. items: [{ task, size, lit, colour, label }] */
  function heap(items, limit) {
    return function (box) {
      if (box.h < 60) return {};
      var mixed = shuffle(items, 'heap'), out = {}, spare;
      var spots = drop(mixed.map(function (it) { return it.size || sizeOf(it.task); }), box.w, box.h, limit || Math.min(box.w, box.h) * 0.42);
      spare = Math.max(0, box.w - most(spots.map(function (b) { return b.x + b.r; }))) / 2; /* a few balls don't fill the floor: centre them */
      spots.forEach(function (b, i) {
        var it = mixed[i];
        out[it.task.id] = { task: it.task, x: box.x + spare + b.x, y: box.y + box.h - b.y, r: b.r, lit: it.lit === false ? 0 : 1, colour: it.colour, label: it.label };
      });
      return out;
    };
  }
  /* Every task. who: whose colour the lit ones take, where a task had several developers. */
  function everything(lit, who) {
    return heap(S.tasks.map(function (t) { var on = lit ? lit(t) : true; return { task: t, lit: on, colour: on && who ? colourFor(who) : null }; }));
  }
  /* Only what this person was on. who: as above. */
  function oursOnly(p, lit, who) {
    return heap(p.together.map(function (x) {
      var on = lit ? lit(x) : true;
      return { task: x.task, lit: on, colour: (on && who && palette[who.id]) || colourFor(p) };
    }));
  }

  /* What this person did, with some of it as large balls that say what they were.
     lit(x): which balls are lit. told: tasks to spell out, best first; as many as there is room for. */
  function telling(p, lit, told) {
    return function (box) {
      if (box.h < 60) return {};
      var hidden = told.length === 1 ? [] : secret(p);
      told = told.filter(function (t) { return hidden.indexOf(t) < 0; });
      var mine = p.together.slice(), one = told.length === 1, area = box.w * box.h, extra;
      told.forEach(function (t) { if (!has(t, p.id)) mine.push({ task: t, first: { date: t.firstDate } }); }); /* the odd one out */
      var r = one ? Math.min(box.h * 0.48, box.w * 0.34, Math.sqrt(area * 0.4 / Math.PI)) : Math.min(wide() ? 80 : 50, box.h * 0.3);
      var room = one ? 1 : Math.max(1, Math.floor(area * 0.46 / (Math.PI * r * r)));
      var big = (one ? told : told.filter(function (t) { return fit(ctx, { top: 'September', title: t.title }, r * 0.94).length; })).slice(0, room);
      if (!one && big.length < room) r = Math.min(r * 1.35, box.h * 0.36, Math.sqrt(area * 0.42 / Math.PI / big.length));
      var small = mine.filter(function (x) { return big.indexOf(x.task) < 0; });
      extra = sum(small.map(function (x) { return x.task.crowd * x.task.crowd; })) || 1;
      var k = Math.min(Math.sqrt((area * 0.72 / Math.PI - big.length * r * r) / extra), r * 0.42 / most(mine.map(function (x) { return x.task.crowd; })));
      return heap(mine.map(function (x) {
        var on = big.indexOf(x.task) >= 0;
        return { task: x.task, size: on ? r / k : x.task.crowd, lit: on || lit(x), colour: has(x.task, p.id) ? colourFor(p) : colourOf(x.task),
          label: on && { top: monthOf(x), title: x.task.title, foot: one ? x.task.theme : '' } };
      }), r)(box);
    };
  }
  /* Tasks that this person still gets asked about. Until then, nothing on the way shows their titles. */
  function secret(p) {
    var said = flow.filter(function (f) { return f.quiz && f.quiz.task && answers[f.id] != null; }).map(function (f) { return f.quiz.task; });
    return asked(p).filter(function (t) { return said.indexOf(t) < 0; });
  }
  function asked(p) {
    var ids = COPY.people[p.id].questions.map(function (q) { return q.task; });
    return S.tasks.filter(function (t) { return t.ids.some(function (id) { return ids.indexOf(id) >= 0; }); });
  }
  /* The best ones to spell out: short, plain titles first, and not all from the same month. */
  function tellable(list) {
    var seen = {};
    return list.map(function (x) { var m = x.first.date.slice(0, 7); seen[m] = (seen[m] || 0) + 1; return { t: x.task, n: seen[m] + dullness(x.task) * 4 }; })
      .sort(function (a, b) { return a.n - b.n; }).map(function (x) { return x.t; });
  }
  function dullness(t) { return (DULL.test(t.title) ? 2 : 0) + (t.title.length > 34 ? 1 : 0) + (t.standing ? 3 : 0); }

  /* Same-size balls resting on each other, like oranges in a crate: every second line sits in the gaps of the one before. */
  var NEST = 0.88;
  function nested(i, across) {
    var pair = across * 2 - 1, k = i % pair, second = across > 1 && k >= across;
    if (across === 1) return { x: 0.5, line: i };
    return { x: second ? k - across + 1 : k + 0.5, line: Math.floor(i / pair) * 2 + (second ? 1 : 0) };
  }
  function linesOf(n, across) { return n ? nested(n - 1, across).line + 1 : 0; }

  /* Stacked by month. groups: twelve lists of tasks. The tallest one is lit; with all, everything is. */
  function monthStacks(groups, colour, all) {
    return function (box) {
      var top = most(groups.map(function (g) { return g.length; })), slot = box.w / 12, high = box.h - rem(1.9), across = 1, size = 0, out = {};
      for (var a = 1; a < 9; a++) {
        var s = Math.min(slot * 0.86 / a, high / (1 + (linesOf(top, a) - 1) * (a > 1 ? NEST : 1)));
        if (s > size) { size = s; across = a; }
      }
      size = Math.min(size, 44);
      groups.forEach(function (g, m) {
        var left = box.x + m * slot, label = section().querySelectorAll('.month-counts span')[m], step = size * (across > 1 ? NEST : 1);
        g.forEach(function (t, i) {
          var at = nested(i, across);
          out[t.id] = { task: t, x: left + at.x * size, y: box.y + box.h - size / 2 - at.line * step, r: size * 0.46, lit: all || g.length === top ? 1 : 0, colour: colour };
        });
        label.style.left = (m * slot) + 'px';
        label.style.top = (box.h - size - (linesOf(g.length, across) - 1) * step - 4) + 'px';
      });
      return out;
    };
  }

  /* Balls that carry a word or a name instead of a task. items: [{ label, count, colour }] */
  function bubbles(items) {
    var top = Math.sqrt(most(items.map(function (it) { return it.count; })));
    return heap(items.map(function (it, i) {
      return { task: { id: '~' + it.label, people: [], start: i }, size: Math.max(Math.sqrt(it.count), top * 0.6), colour: it.colour, label: it.label };
    }));
  }

  /* One ball in front of each <li> of a .grid. items: [{ task, colour }] */
  function gridBalls(items) {
    return function () {
      var out = {}, li = section().querySelectorAll('.grid > li'), r = (parseFloat(getComputedStyle(li[0]).paddingLeft) - 12) / 2;
      items.forEach(function (it, i) {
        var at = li[i].getBoundingClientRect();
        out[it.task.id] = { task: it.task, x: at.left + r, y: at.top + r + 2, r: r, lit: 1, colour: it.colour };
      });
      return out;
    };
  }

  /* Letters and digits made of balls, five wide and seven high. */
  var DOTS = {
    0: '01110 10001 10001 10001 10001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111',
    3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
    6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
    9: '01110 10001 10001 01111 00001 00001 01110',
    A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111',
    D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
    G: '01111 10000 10000 10011 10001 10001 01110', H: '10001 10001 10001 11111 10001 10001 10001', I: '111 010 010 010 010 010 111',
    J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
    M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
    P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
    S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
    V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 01010 00100 00100 00100 01010 10001',
    Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111', ' ': '00 00 00 00 00 00 00'
  };
  /* The balls in the shape of a heart: tries grids, and takes the one with exactly enough places and the sharpest tip. */
  function heart(items) {
    var best = null;
    return function (box) {
      var size = Math.min(box.w, box.h * 1.1), out = {};
      if (size < 60) return {};
      if (!best) for (var step = 0.3; step > 0.06; step -= 0.0005) {
        for (var shift = 0; shift < 1; shift += 0.125) {
          var at = [];
          for (var row = 0, y = -1.1 + shift * step; y < 1.35; y += step * NEST, row++) {
            for (var n = -20; n <= 20; n++) {
              var x = (n + (row % 2) / 2) * step, a = x * x + y * y - 1;
              if (a * a * a - x * x * y * y * y < 0) at.push([x, y]);
            }
          }
          var spare = at.length - items.length, tip = at.filter(function (o) { return o[1] === at[0][1]; }).length;
          var rows = {}, bumps = 0, last = 0;
          at.forEach(function (o) { rows[o[1]] = Math.max(rows[o[1]] || 0, o[0]); });
          Object.keys(rows).map(Number).sort(function (a, b) { return a - b; }).forEach(function (v) { if (v < 0.4 && rows[v] < last - 0.01) bumps++; last = rows[v]; }); /* from the tip up, each line should be wider */
          var score = spare * 10 + tip + bumps * 5;
          if (spare >= 0 && spare < 40 && (!best || score < best.score)) best = { at: at, step: step, score: score };
        }
      }
      var xs = best.at.map(function (o) { return o[0]; }), ys = best.at.map(function (o) { return o[1]; }), low = -most(ys.map(function (v) { return -v; }));
      var wide1 = 2 * most(xs) + best.step, tall = most(ys) - low + best.step, k = Math.min(box.w / wide1, box.h / tall);
      items.forEach(function (it, i) {
        var o = best.at[i];
        out[it.task.id] = { task: it.task, x: box.x + box.w / 2 + o[0] * k, y: box.y + (box.h - tall * k) / 2 + (most(ys) - o[1] + best.step / 2) * k, r: best.step * k * 0.46, lit: 1, colour: it.colour };
      });
      return out;
    };
  }

  /* text: shown on one line on a wide screen, and on a phone it breaks at each |. rest: let the unused balls lie on the floor. */
  function spell(text, rest) {
    return function (box) {
      if (box.h < 40) return {};
      var lines = wide() ? [text.replace('|', '')] : text.split('|'), spots = [], cols = 0;
      lines.forEach(function (line, n) {
        var x = 0;
        line.trim().toUpperCase().split('').forEach(function (ch) {
          var rows = (DOTS[ch] || DOTS[' ']).split(' ');
          rows.forEach(function (row, y) { row.split('').forEach(function (on, k) { if (on === '1') spots.push([x + k, y + n * 8.5]); }); });
          x += rows[0].length + 1;
        });
        cols = Math.max(cols, x - 1);
      });
      var deep = 7 + (lines.length - 1) * 8.5, cell = Math.min(box.w / cols, box.h * (rest ? 0.62 : 1) / deep, 46), out = {}, used = {};
      var top = box.y + (rest ? 0 : (box.h - deep * cell) / 2);
      var fine = spots.length * 4 <= S.tasks.length ? 2 : 1, order = shuffle(S.tasks, text);
      spots.forEach(function (at, i) {
        for (var k = 0; k < fine * fine; k++) {
          var t = order[i * fine * fine + k];
          if (!t) return;
          used[t.id] = true;
          out[t.id] = { task: t, x: box.x + (at[0] + (k % fine + 0.5) / fine) * cell, y: top + (at[1] + (Math.floor(k / fine) + 0.5) / fine) * cell, r: cell / fine * 0.46, lit: 1 };
        }
      });
      var left = order.filter(function (t) { return !used[t.id]; }), high = box.h - deep * cell - 28;
      if (rest && left.length && high > 40) Object.assign(out, heap(left.map(function (t) { return { task: t }; }), 26)({ x: box.x, y: box.y + box.h - high, w: box.w, h: high }));
      return out;
    };
  }

  /* One line of same-size balls per row label. groups: [{ tasks, id, colour }]; lit(task) says which are lit. */
  function rowsOfBalls(groups, lit) {
    return function (box) {
      var li = section().querySelectorAll('.labels > li'), big = wide(), out = {};
      var left = big ? box.w * LABEL : 0, w = box.w - left, line = li[0].firstChild.offsetHeight, size = 44;
      function tall(g) { return size + (linesOf(g.tasks.length, Math.floor(w / size)) - 1) * size * NEST; }
      function bands() { return groups.map(function (g) { return big ? Math.max(tall(g), line) : tall(g) + line; }); }
      while (size > 5 && sum(bands()) + (groups.length - 1) * (big ? 9 : 8) > box.h) size -= 0.25;
      var b = bands(), air = Math.min(big ? 26 : 20, (box.h - sum(b)) / (groups.length - 1 || 1)), y = box.y, across = Math.floor(w / size);
      groups.forEach(function (g, i) {
        var drop = big ? Math.max(0, (line - size) / 2) : line, nudge = big ? Math.max(0, (size - line) / 2) : 0;
        li[i].style.top = (y - box.y + nudge) + 'px';
        g.tasks.forEach(function (t, k) {
          var at = nested(k, across);
          out[t.id + (g.id ? '@' + g.id : '')] = { task: t, x: box.x + left + at.x * size, y: y + drop + size / 2 + at.line * size * NEST,
            r: size * 0.45, lit: !lit || lit(t) ? 1 : 0, colour: g.colour };
        });
        y += b[i] + air;
      });
      return out;
    };
  }

  /* Titled balls side by side, standing on one line, with the words underneath. For wide screens. */
  function ballsAcross(items, box) {
    var li = section().querySelectorAll('.rows > li'), slot = box.w / items.length, out = {};
    var words = most(Array.prototype.map.call(li, function (l) { return l.firstChild.offsetHeight; })) + 24;
    var scale = Math.min(slot * 0.88, box.h - words) / 2 / most(items.map(function (it) { return it.size; }));
    var floor = Math.min(box.h - words, scale * 2 * most(items.map(function (it) { return it.size; })) + (box.h - words) * 0.12);
    items.forEach(function (it, i) {
      var r = scale * it.size;
      li[i].style.left = i * slot + 'px';
      li[i].style.width = slot * 0.88 + 'px';
      li[i].style.top = floor + 20 + 'px';
      out[it.task.id] = { task: it.task, x: box.x + i * slot + r, y: box.y + floor - r, r: r, lit: 1, colour: it.colour };
    });
    return out;
  }

  /* Titled rows, each with its ball in front. items: [{ task, size, colour }], in the order of the <li>s in .rows */
  function ballRows(items) {
    return function (box) {
      if (section().querySelector('.rows.is-across') && wide()) return ballsAcross(items, box);
      var li = section().querySelectorAll('.rows > li'), big = section().querySelector('.rows.is-big'), row = Math.min(box.h / items.length, big ? 260 : wide() ? 96 : 84), out = {};
      var col = parseFloat(getComputedStyle(li[0]).paddingLeft) - 12, scale = Math.min(col, row - 6) / 2 / most(items.map(function (it) { return it.size; }));
      items.forEach(function (it, i) {
        li[i].style.left = li[i].style.width = '';
        li[i].style.top = i * row + 'px';
        li[i].style.height = row + 'px';
        out[it.task.id] = { task: it.task, x: box.x + col / 2, y: box.y + (i + 0.5) * row, r: scale * it.size, lit: 1, colour: it.colour };
      });
      return out;
    };
  }

  var canvas = $('picture'), ctx = canvas.getContext('2d');
  var balls = {};          /* key -> { task, colour, from, to, now } */
  var focus = null;        /* the task being read, if any */
  var glow = null;         /* on the name screen: the person being pointed at */
  var clock = 0, moving = false, colours = {}, clip;
  var FIELDS = ['x', 'y', 'r', 'lit'];
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function readTokens() {
    ['--ball-1', '--ball-2', '--ball-3', '--ball-4', '--ball-5', '--ball-other', '--ball-own', '--ball-6', '--ball-7', '--unlit', '--text'].forEach(function (n) { colours[n] = rgb(token(n)); });
  }

  function resize() {
    var d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * d; canvas.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }

  /* Send every ball to its new place. New ones fall in from above; ones that aren't needed fall out below. */
  function arrange(targets, instant) {
    var last = {}, next = {};
    Object.keys(balls).forEach(function (k) { var b = balls[k]; if (!b.leaving) last[b.task.id] = last[b.task.id] || b.now; });
    Object.keys(targets).forEach(function (k) {
      var to = targets[k], old = balls[k] && !balls[k].leaving ? balls[k].now : last[to.task.id];
      var from = Object.assign({}, old || { x: to.x, y: -to.r * 2 - (innerHeight - to.y) * 0.6, r: to.r, lit: to.lit });
      next[k] = { task: to.task, colour: to.colour || colourOf(to.task), label: to.label, from: from, to: to, now: Object.assign({}, from) };
    });
    Object.keys(balls).forEach(function (k) {
      var b = balls[k];
      if (next[k] || b.now.y - b.now.r > innerHeight) return;
      next[k] = { task: b.task, colour: b.colour, label: b.label, from: Object.assign({}, b.now), to: Object.assign({}, b.now, { y: innerHeight + b.now.r * 2 + 40 }), now: b.now, leaving: true };
    });
    balls = next;
    clock = performance.now();
    if (instant || reduced.matches) { clock -= 1e5; frame(performance.now()); return; }
    if (!moving) { moving = true; requestAnimationFrame(frame); }
  }

  /* Falls like a ball: speeds up, lands, one small bounce. Sideways moves just ease. */
  function landing(k) {
    if (k < 0.62) return Math.pow(k / 0.62, 2);
    var b = (k - 0.62) / 0.38;
    return 1 - 0.07 * 4 * b * (1 - b);
  }
  function frame(t) {
    var busy = false, time = px('--time-move'), spread = px('--time-spread');
    Object.keys(balls).forEach(function (k) {
      var b = balls[k], wait = (b.to.x / innerWidth * 0.6 + (b.task.start * 13 % 17) / 17 * 0.4) * spread;
      var k01 = Math.max(0, Math.min(1, (t - clock - wait) / time)), ease = 1 - Math.pow(1 - k01, 3);
      if (k01 < 1) busy = true;
      FIELDS.forEach(function (f) { b.now[f] = b.from[f] + (b.to[f] - b.from[f]) * (f === 'y' && b.to.y > b.from.y ? landing(k01) : ease); });
      if (b.leaving && k01 === 1) delete balls[k];
    });
    draw();
    moving = busy;
    if (busy) requestAnimationFrame(frame);
  }

  function draw() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, state.scrolled ? clip.top : 0, innerWidth, innerHeight); ctx.clip();
    /* Lit balls last, so that nothing covers them. */
    Object.keys(balls).sort(function (a, b) { return balls[a].to.lit - balls[b].to.lit; }).forEach(function (k) {
      var b = balls[k], p = b.now, on = glow ? (b.task.who ? b.task.who === glow : has(b.task, glow)) : true;
      ctx.fillStyle = mix(colours['--unlit'], colours[glow && on ? palette[glow] : b.colour], on || b.task.who ? p.lit : 0);
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, p.r - Math.min(1, p.r * 0.08)), 0, 7); ctx.fill();
      if (b.label) (b.label.title ? tell : write)(ctx, b.label, p, b.to.r);
      if (b.task === focus) { ctx.lineWidth = 3; ctx.strokeStyle = mix(colours['--text'], colours['--text'], 1); ctx.stroke(); }
    });
    ctx.restore();
  }

  /* A month, a title and an area inside a ball, wrapped to its round shape. */
  var fitted = {};
  function fit(on, label, r) {
    var key = [label.top, label.title, label.foot, Math.round(r)].join('|'), words = label.title.split(' ');
    if (key in fitted) return fitted[key];
    for (var size = Math.min(r * 0.32, 44); size >= 10.5; size -= 0.5) {
      var small = Math.max(10.5, size * 0.62), step = size * 1.04;
      for (var n = 1; n < 7; n++) {
        var foot = label.foot ? small * 1.5 : 0, tall = small * 1.35 + n * step + foot, y = -tall / 2, lines = [], left = words.slice(), ok = true;
        function room(from, to) { var far = Math.max(Math.abs(from), Math.abs(to)); return far < r * 0.94 ? 2 * Math.sqrt(r * r * 0.86 - far * far) || 0 : 0; }
        on.font = '420 ' + small + 'px "Anek Latin"';
        if (on.measureText(label.top).width > room(y, y + small) || (foot && on.measureText(label.foot).width > room(tall / 2 - small, tall / 2))) continue;
        lines.push({ text: label.top, y: y + small / 2, size: small, weight: 420 });
        y += small * 1.35;
        on.font = '640 ' + size + 'px "Anek Latin"';
        for (var i = 0; i < n && ok; i++, y += step) {
          var line = '', w = room(y, y + step);
          while (left.length && on.measureText((line + ' ' + left[0]).trim()).width <= w) line = (line + ' ' + left.shift()).trim();
          if (!line) ok = false;
          lines.push({ text: line, y: y + step / 2, size: size, weight: 640 });
        }
        if (!ok || left.length) continue;
        if (foot) lines.push({ text: label.foot, y: tall / 2 - small / 2, size: small, weight: 420 });
        return (fitted[key] = lines);
      }
    }
    return (fitted[key] = label.foot ? fit(on, { top: label.top, title: label.title }, r) : []); /* too much to say: leave the area out */
  }
  function tell(on, label, p, r) {
    var k = p.r / r;
    on.fillStyle = token('--ball-text'); on.textAlign = 'center'; on.textBaseline = 'middle';
    fit(on, label, r).forEach(function (l) {
      on.font = l.weight + ' ' + l.size * k + 'px "Anek Latin"';
      on.fillText(l.text, p.x, p.y + (l.y + l.size * 0.06) * k);
    });
  }

  /* A word as large as it fits inside its ball. */
  function write(on, word, p) {
    on.font = '640 100px "Anek Latin"';
    var size = Math.min(p.r * 0.62, p.r * 1.72 / on.measureText(word).width * 100);
    on.font = '640 ' + size + 'px "Anek Latin"';
    on.fillStyle = token('--ball-text'); on.textAlign = 'center'; on.textBaseline = 'middle';
    on.fillText(word, p.x, p.y + size * 0.06);
  }

  /* The task nearest to a finger or pointer, within reach px. */
  function taskAt(x, y, reach) {
    var best = null, hidden = flow.indexOf(screen()) < flow.findIndex(function (f) { return f.id === 'timeline'; }) ? secret(people[state.who]) : [];
    Object.keys(balls).forEach(function (k) {
      var b = balls[k], d = Math.max(0, Math.hypot(b.to.x - x, b.to.y - y) - b.to.r);
      if (!b.leaving && b.to.lit && hidden.indexOf(b.task) < 0 && d < reach) { reach = d; best = b.task; }
    });
    return best;
  }

  /* ================= Questions =================
     Each maker returns null when the work we shared can't make a fair question, or
     { values, options: [{ label, right, detail }], layout } where layout is the picture that gives the answer. */
  function numberOptions(n, seed, unit) {
    var near = shuffle([0.78, 0.89, 1.12, 1.24], seed).slice(0, 3), used = {}, list = [n];
    used[n] = true;
    near.forEach(function (k, i) {
      var v = Math.max(1, Math.round(n * k));
      while (used[v]) v += i + 1;
      used[v] = true; list.push(v);
    });
    return list.sort(function (a, b) { return a - b; }).map(function (v) { return { label: unit(v), right: v === n }; });
  }

  var QUESTIONS = {
    count: function (p) {
      return p.tasks.length >= SHY && {
        values: { tasks: p.tasks.length, monthRange: monthRange(p) },
        options: numberOptions(p.tasks.length, p.id + 'count', tasks),
        layout: telling(p, all, tellable(p.together))
      };
    },
    first: function (p) {
      var ask = asked(p), later = p.together.filter(function (x) { return x.first.date > p.first.first.date && ask.indexOf(x.task) < 0; });
      if (p.tasks.length < SHY || later.length < 2 || p.together[1].first.date === p.first.first.date) return null;
      return {
        values: { firstMonth: monthOf(p.first) },
        options: shuffle([p.first].concat(shuffle(later.slice(0, 7), p.id + 'later').slice(0, 3)), p.id + 'first').map(function (x) {
          return { label: x.task.title, right: x === p.first, detail: monthOf(x) };
        }),
        layout: telling(p, none, [p.first.task])
      };
    },
    month: function (p) {
      var list = p.byMonth.map(function (g, m) { return { m: m, n: g.length }; }).sort(function (a, b) { return b.n - a.n; });
      if (p.tasks.length < SHY || list[0].n < 3 || list[0].n === list[1].n) return null;
      function inMonth(x) { return p.byMonth[list[0].m].indexOf(x.task) >= 0; }
      return {
        values: { busyMonth: SAY.months[list[0].m], monthTasks: list[0].n },
        options: list.slice(0, 4).sort(function (a, b) { return a.m - b.m; }).map(function (x) { return { label: SAY.months[x.m], right: x === list[0], detail: tasks(x.n) }; }),
        layout: telling(p, inMonth, tellable(p.together.filter(inMonth)))
      };
    },
    theme: function (p) {
      var list = themesOf(p);
      if (p.tasks.length < SHY || list.length < 4 || list[0].n < 4 || list[0].n === list[1].n) return null;
      function inTheme(x) { return x.task.theme === list[0].name; }
      return {
        values: { theme: list[0].name, themeTasks: list[0].n },
        options: shuffle(list.slice(0, 4), p.id + 'theme').map(function (g) { return { label: g.name, right: g === list[0], detail: tasks(g.n) }; }),
        layout: telling(p, inTheme, tellable(p.together.filter(inTheme)))
      };
    },
    /* Months with something going on together. */
    months: function (p) {
      var n = p.activeMonths, from = Math.min(9, n - 1 - p.id.length % 3);
      return p.tasks.length >= SHY && n > 5 && {
        values: { activeMonths: n },
        options: [0, 1, 2, 3].map(function (k) { return { label: String(from + k), right: from + k === n }; }),
        layout: telling(p, all, tellable(p.together))
      };
    },
    /* Three of ours and one that this person was not on, all from the same area. */
    odd: function (p) {
      var ask = asked(p);
      var pick = themesOf(p).map(function (g) {
        function plain(t) { return ask.indexOf(t) < 0 && !t.standing && !DULL.test(t.title) && t.title.length < 44 && !/phase|part/i.test(t.title); }
        function near(t) { var a = t.title.split(' ').slice(0, 2).join(' '); return p.tasks.some(function (o) { return o.title.indexOf(a) === 0; }); } /* too close to one of ours to be fair */
        var others = S.themes.filter(function (o) { return o.name === g.name; })[0].tasks.filter(function (t) { return plain(t) && !near(t) && !has(t, p.id) && t.people.some(function (id) { return people[id].role === 'dev'; }); });
        return { ours: g.tasks.filter(plain), others: others };
      }).filter(function (g) { return g.ours.length > 2 && g.others.length; })[1];
      if (p.tasks.length < SHY || !pick) return null;
      var odd = shuffle(pick.others, p.id + 'odd')[0];
      return {
        values: { others: names(odd) },
        options: shuffle([odd].concat(shuffle(pick.ours, p.id + 'ours').slice(0, 3)), p.id + 'odds').map(function (t) {
          return { label: t.title, right: t === odd, detail: SAY.months[t.month] };
        }),
        layout: telling(p, none, [odd])
      };
    },
    /* For Rahul's own team: the developer who was on most of what we did. */
    partner: function (p) {
      if (p.role === 'dev') return null;
      var list = S.devs.map(function (d) { return { d: d, n: p.tasks.filter(function (t) { return has(t, d.id); }).length }; }).sort(function (a, b) { return b.n - a.n; });
      if (list.length < 4 || list[0].n === list[1].n) return null;
      function withThem(x) { return has(x.task, list[0].d.id); }
      return {
        values: { partner: list[0].d.name, partnerTasks: list[0].n },
        options: shuffle(list.slice(0, 4), p.id + 'partner').map(function (o) { return { label: o.d.name, right: o === list[0], detail: tasks(o.n) }; }),
        layout: telling(p, withThem, tellable(p.together.filter(withThem)))
      };
    },
    /* A question typed out in full in copy.js, about one task. Numbers are listed in order, other answers are mixed. */
    fixed: function (p, c) {
      var t = S.tasks.filter(function (o) { return o.ids.indexOf(c.task) >= 0; })[0];
      if (!t) { console.warn('copy.js: unknown task id ' + c.task); return null; }
      if (c.options.indexOf(c.right) < 0) console.warn('copy.js: "' + c.right + '" is not one of its options');
      var numbers = c.options.every(function (o) { return /^\D?\d/.test(o); });
      return {
        values: {}, task: t,
        options: (numbers ? c.options : shuffle(c.options, p.id + c.task)).map(function (label) { return { label: label, right: label === c.right }; }),
        layout: telling(p, none, [t])
      };
    }
  };

  /* The areas we shared, biggest first. */
  function themesOf(p) {
    return S.themes.map(function (g) {
      var ours = g.tasks.filter(function (t) { return has(t, p.id); });
      return { name: g.name, n: ours.length, share: ours.length / g.tasks.length, tasks: ours };
    }).filter(function (g) { return g.n; }).sort(function (a, b) { return b.n - a.n; });
  }
  /* Their place in the band: the area where they were on an unusually large part of the work, not just the biggest one. */
  function roleOf(p) {
    var g = themesOf(p).filter(function (g) { return g.n / p.tasks.length >= 0.12; }).sort(function (a, b) { return b.share - a.share; })[0];
    return Object.assign({ theme: g.name, n: g.n, all: S.themes.filter(function (o) { return o.name === g.name; })[0].tasks.length }, COPY.band[g.name]);
  }
  /* ================= Screens =================
     A screen is { id, ground, build(section), layout(box), readable }.
     To add one: add its words to copy.js and an entry here with the same id. */
  function quizScreen(c, p) {
    var q = QUESTIONS[c.task ? 'fixed' : c.id](p, c);
    if (!q) return null;
    var values = Object.assign({ name: p && p.name }, q.values);
    return {
      id: c.id, quiz: q, readable: true,
      build: function (s) {
        var ol = el('ol', null, 'options'), said = el('p', null, 'verdict');
        setWords(s, fill(c.ask, values));
        said.setAttribute('aria-live', 'polite');
        q.options.forEach(function (o, i) {
          var li = el('li'), b = button(null, function () { answer(c.id, i); });
          b.append(el('span', o.label));
          li.append(b); ol.append(li);
        });
        if (q.options.some(function (o) { return o.label.length > 18; })) ol.classList.add('is-long');
        s.querySelector('.words').after(ol, said);
      },
      layout: function (box) { return answers[c.id] == null ? oursOnly(p, none)(box) : q.layout(box); },
      /* Marks the options and says the answer. Also used when someone comes back to a question. */
      reveal: function (s) {
        var picked = answers[c.id];
        s.classList.add('is-answered');
        s.querySelectorAll('.options button').forEach(function (b, i) {
          var o = q.options[i];
          b.disabled = true;
          b.classList.toggle('is-right', o.right);
          b.classList.toggle('is-picked', i === picked);
          var side = [i === picked && !o.right ? SAY.yourPick : '', o.detail || ''].filter(Boolean).join(', ');
          if (side) b.append(el('span', side, 'side'));
        });
        var said = s.querySelector('.verdict');
        said.append(el('b', q.options[picked].right ? COPY.verdict.right : COPY.verdict.wrong), el('span', fill(q.say || c.answer, values)));
      }
    };
  }

  var PERSONAL = {
    /* Their name, as large as it fits, and everything the two of us did. */
    hello: function (c, p) {
      return {
        id: c.id, name: true, readable: true,
        build: function (s) { setWords(s, p.name, p.tasks.length < SHY ? c.body : c.body + ' ' + c.balls, 'name'); },
        layout: p.tasks.length < SHY ? everything() : oursOnly(p)
      };
    },
    busiest: function (c, p) {
      var n = most(p.openByWeek), w = p.openByWeek.indexOf(n);
      function thatWeek(x) { return x.weeks.indexOf(w) >= 0; }
      return p.tasks.length >= SHY && n > 7 && {
        id: c.id, readable: true,
        build: function (s) { setWords(s, fill(c.headline, { busyTasks: n }), fill(c.body, { busyWeek: weekName(w) })); },
        layout: telling(p, thatWeek, tellable(p.together.filter(thatWeek)))
      };
    },
    /* The year as twelve stacks. */
    year: function (c, p) {
      return p.tasks.length >= SHY && {
        id: c.id, readable: true, axis: true,
        build: function (s) { setWords(s, c.headline, c.body); s.querySelector('.plot').append(monthCounts(p.byMonth)); },
        layout: monthStacks(p.byMonth, colourFor(p), true)
      };
    },
    genres: function (c, p) {
      var shown = themesOf(p).filter(function (g) { return g.n > 3; }).slice(0, 5);
      return p.tasks.length >= SHY && shown.length > 2 && {
        id: c.id, readable: true,
        build: function (s) {
          setWords(s, c.headline, c.body);
          setLabels(s, shown.map(function (g) { return { name: g.name, count: g.n }; }), 'labels-themes');
        },
        layout: rowsOfBalls(shown.map(function (g) { return { tasks: g.tasks, colour: colourFor(p) }; }))
      };
    },
    /* The words in the titles of our work. */
    words: function (c, p) {
      var seen = {}, skip = c.skip.split(' ');
      p.tasks.forEach(function (t) {
        var once = {};
        (t.title.match(/[A-Za-z]{2,}/g) || []).forEach(function (w) {
          var key = w.toLowerCase().replace(/(ies)$/, 'y').replace(/xes$/, 'x').replace(/([^su])s$/, '$1');
          if (skip.indexOf(key) >= 0 || once[key]) return;
          once[key] = true; seen[key] = (seen[key] || 0) + 1;
        });
      });
      var list = Object.keys(seen).filter(function (w) { return seen[w] > 1; }).sort(function (a, b) { return seen[b] - seen[a]; }).slice(0, 12);
      return list.length > 6 && {
        id: c.id,
        build: function (s) { setWords(s, c.headline, c.body); setSpoken(s, list); },
        layout: bubbles(list.map(function (w, i) { return { label: SHORT.test(w) ? w.toUpperCase() : w, count: seen[w], colour: '--ball-' + (i % 5 + 1) }; }))
      };
    },
    /* From each month, the thing the most people were on. */
    timeline: function (c, p) {
      var list = p.byMonth.map(function (g, m) {
        var t = g.filter(function (t) { return !t.standing; }).sort(function (a, b) { return dullness(a) - dullness(b) || b.crowd - a.crowd || a.title.length - b.title.length; })[0];
        return t && { task: t, month: m };
      }).filter(Boolean);
      return p.tasks.length > FEW && list.length > 3 && {
        id: c.id,
        build: function (s) { setWords(s, c.headline, c.body); setGrid(s, list.map(function (x) { return { label: x.task.title, text: SAY.months[x.month] }; })); },
        layout: gridBalls(list.map(function (x) { return { task: x.task, colour: colourFor(p) }; }))
      };
    },
    /* The top five with their numbers, for the people in it. */
    devs: function (c, p) {
      return S.topDevs.indexOf(p) >= 0 && {
        id: c.id, readable: true,
        build: function (s) {
          setWords(s, p === S.topDevs[0] ? c.topDev : c.headline, c.body);
          setLabels(s, S.topDevs.map(function (d) { return { name: d.name, count: d.tasks.length }; }), 'labels-ranking');
        },
        layout: rowsOfBalls(S.topDevs.map(function (d) { return { id: d.id, tasks: d.tasks, colour: palette[d.id] }; }))
      };
    },
    /* For people with only a few shared tasks: every one of them by name. */
    few: function (c, p) {
      return p.tasks.length > 1 && p.tasks.length <= FEW && {
        id: c.id,
        build: function (s) {
          setWords(s, c.headline, c.body);
          setRows(s, p.together.map(function (x) { return { label: x.task.title, text: monthOf(x) }; }));
        },
        layout: ballRows(p.together.map(function (x) { return { task: x.task, size: 1, colour: colourFor(p) }; }))
      };
    },
    band: function (c, p) {
      var role = roleOf(p), share = role.n >= 5 && fill(c.share, { roleTasks: role.n, allTasks: role.all });
      function inRole(x) { return x.task.theme === role.theme; }
      return {
        id: c.id, name: true, readable: true,
        build: function (s) {
          setWords(s, fill(c.headline, { role: role.role }), share || role.why, 'name');
          s.querySelector('.words').prepend(el('p', c.above, 'lead'));
        },
        layout: p.tasks.length < SHY ? everything(function (t) { return t.theme === role.theme; }) : telling(p, inRole, tellable(p.together.filter(inRole)))
      };
    },
    /* A thank you to someone from Rahul's own team, with everything we did in the shape of a heart. */
    thanks: function (c, p) {
      var own = COPY.people[p.id];
      return own && own.thanks && {
        id: c.id, name: true, readable: true,
        build: function (s) { setWords(s, fill(c.headline, { name: p.name }), fill(own.thanks, { name: p.name, tasks: p.tasks.length }), 'name'); },
        layout: heart(p.tasks.map(function (t) { return { task: t, colour: colourFor(p) }; }))
      };
    },
    list: function (c, p) {
      return p.tasks.length > FEW && {
        id: c.id,
        build: function (s) { setWords(s, c.headline, c.body); s.append(listOf(p)); },
        layout: function () { return {}; } /* the list draws its own balls, because it scrolls */
      };
    },
    /* A picture of their year to keep. */
    card: function (c, p) {
      return {
        id: c.id,
        build: function (s) {
          var pic = el('canvas', null, 'keepsake');
          setWords(s, c.headline, c.body);
          pic.width = 1080; pic.height = 1350;
          pic.setAttribute('role', 'img');
          pic.setAttribute('aria-label', drawCard(pic, p, c));
          s.querySelector('.plot').append(pic);
          s.append(button(c.save, function () {
            pic.toBlob(function (blob) {
              var a = el('a');
              a.href = URL.createObjectURL(blob);
              a.download = fill(c.file, { name: p.name }) + '.png';
              document.body.append(a); a.click(); a.remove();
              setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
            });
          }, 'pill'));
        },
        layout: function () { return {}; }
      };
    }
  };

  /* Draws the picture and returns the same thing as a sentence. */
  function drawCard(pic, p, c) {
    var on = pic.getContext('2d'), n = p.tasks.length, role = roleOf(p), M = 84, W = 1080, facts = [];
    function ink(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
    function put(words, size, x, y, colour) { on.font = '640 ' + size + 'px "Anek Latin"'; on.fillStyle = ink(colour); on.fillText(words, x, y); return on.measureText(words).width; }
    on.fillStyle = ink('--own'); on.fillRect(0, 0, W, 1350);
    on.textBaseline = 'alphabetic';
    put(c.title, 40, M, 126, '--own-ink-2');
    var size = 230;
    on.font = '640 100px "Anek Latin"';
    size = Math.min(size, (W - 2 * M) / on.measureText(p.name).width * 100);
    put(p.name, size, M - size * 0.03, 150 + size * 0.86, '--ink');
    var genre = themesOf(p), month = p.byMonth.map(function (g) { return g.length; }), top = most(month);
    facts.push([c.band, role.role]);
    if (n >= SHY) facts.push([c.together, tasks(n)]);
    if (n >= SHY && genre[0].n !== genre[1].n) facts.push([c.genre, genre[0].name]);
    if (n >= SHY && month.indexOf(top) === month.lastIndexOf(top)) facts.push([c.month, SAY.months[month.indexOf(top)]]);
    if (n < SHY) facts.push([c.since, monthRange(p)]);
    var line = 84, foot = 1350 - 70 - (facts.length - 1) * line, box = { x: M, y: 190 + size, w: W - 2 * M };
    box.h = foot - 84 - box.y;
    var spots = (n < SHY ? everything() : oursOnly(p))(box); /* a short list borrows the whole year */
    Object.keys(spots).forEach(function (k) {
      var b = spots[k];
      on.fillStyle = ink(b.colour || colourOf(b.task));
      on.beginPath(); on.arc(b.x, b.y, b.r * 0.97, 0, 7); on.fill();
    });
    facts.forEach(function (f, i) {
      put(f[0], 36, M, foot + i * line, '--own-ink-2');
      on.font = '640 48px "Anek Latin"';
      put(f[1], Math.min(48, 560 / on.measureText(f[1]).width * 48), M + 330, foot + i * line, '--ink');
    });
    return p.name + '. ' + facts.map(function (f) { return f[0] + ': ' + f[1]; }).join('. ');
  }

  var EVERYONE = {
    cover: function (c) {
      return { id: c.id, build: function (s) { setWords(s, c.headline, c.body); s.append(el('p', c.note, 'legend')); }, layout: spell(c.dots, true) };
    }
  };

  /* A large ball for each person, resting among everything they did. Pointing at one shows which were theirs. */
  function nameScreen() {
    var c = COPY.name, who = S.devs.concat(S.team).sort(function (a, b) { return a.name.localeCompare(b.name); }), nodes = {};
    var theirs = S.tasks.filter(function (t) { return t.people.length; });
    return {
      id: 'name',
      build: function (s) {
        var ul = el('ul', null, 'who');
        setWords(s, matchMedia('(pointer: coarse)').matches ? c.tap : c.click, c.body);
        who.forEach(function (p) {
          var li = el('li'), b = button(p.name, function () { start(p.id); });
          function on() { glow = p.id; if (!moving) draw(); }
          function off() { glow = null; if (!moving) draw(); }
          b.onpointerenter = b.onfocus = on; b.onpointerleave = b.onblur = off;
          nodes[p.id] = b;
          li.append(b); ul.append(li);
        });
        s.querySelector('.plot').append(ul);
      },
      layout: function (box) {
        var area = box.w * box.h, r = Math.min(box.w * 0.24, box.h * 0.29, Math.sqrt(area * 0.5 / Math.PI / who.length));
        var k = Math.sqrt((area * 0.76 / Math.PI - who.length * r * r) / sum(theirs.map(function (t) { return t.crowd * t.crowd; })));
        var spots = heap(theirs.map(function (t) { return { task: t }; }).concat(who.map(function (p) {
          return { task: { id: 'who-' + p.id, who: p.id, start: 0, people: [p.id], crowd: 1 }, size: r / k, colour: palette[p.id], label: p.name };
        })), r)(box);
        who.forEach(function (p) {
          var at = spots['who-' + p.id], b = nodes[p.id];
          if (!at) return;
          b.style.left = at.x - box.x - at.r + 'px'; b.style.top = at.y - box.y - at.r + 'px';
          b.style.width = b.style.height = at.r * 2 + 'px';
        });
        return spots;
      }
    };
  }

  function closingScreen(p) {
    var c = COPY.closing, note = p && COPY.people[p.id] && COPY.people[p.id].note;
    return {
      id: 'closing', ground: 'own',
      build: function (s) {
        var ul = el('ul', null, 'links'), all;
        setWords(s, c.headline, note || c.body + ' ' + fill(p.role === 'team' ? c.team : c.you, { name: p.name }));
        c.links.forEach(function (l, i) {
          var li = el('li');
          li.append(link(l.label, l.url));
          li.firstChild.style.background = 'var(--ball-' + (i % 5 + 1) + ')';
          ul.append(li);
        });
        all = link(c.all.label, c.all.url, 'pill');
        var box = el('div', null, 'touch');
        box.append(el('p', c.above), ul, all);
        s.append(box);
      },
      layout: spell(c.dots)
    };
  }
  function link(label, url, cls) {
    var a = el('a', label, cls);
    a.href = url; a.rel = 'noopener';
    if (/^https:/.test(url)) a.target = '_blank';
    return a;
  }

  /* Everything one person will see, in order. Before a name is given, it stops at the name. */
  function flowFor(who) {
    var list = [], p = people[who], own = p && COPY.people[p.id] ? COPY.people[p.id].questions.slice() : [], asked = 0;
    function put(screen, ground) { if (screen) { screen.ground = ground; list.push(screen); } }
    function add(c, makers, ground) {
      if (!c.on) return;
      if (c.id === 'own') return own.splice(0, c.take).forEach(function (q) { put(quizScreen(Object.assign({ id: 'own' + (++asked) }, q), p), ground); });
      var maker = (c.quiz ? QUESTIONS : makers)[c.id];
      if (!maker) return console.warn('copy.js: there is no screen called "' + c.id + '"');
      put(c.quiz ? quizScreen(c, p) : maker(c, p), ground);
    }
    COPY.everyone.forEach(function (c) { add(c, EVERYONE, 'shared'); });
    list.push(nameScreen());
    if (p) {
      add(COPY.hello, PERSONAL, 'own');
      COPY.personal.forEach(function (c) {
        add(c, PERSONAL, 'own');
      });
      if (COPY.closing.on) list.push(closingScreen(p));
    }
    return list;
  }

  /* ================= Building a screen ================= */
  /* Every screen is: words, then a .plot that the picture fills, then sometimes a .reader line. */
  function makeSection(f) {
    var s = el('section', null, 'card card-' + f.id + (f.quiz ? ' card-quiz' : ''));
    s.dataset.card = f.id; s.dataset.ground = f.ground || 'shared';
    s.append(el('div', null, 'words'), el('div', null, 'plot'));
    if (f.axis) s.children[1].append(axis());
    s.addEventListener('scroll', function () { if (state.card === f.id) layOut(true); });
    $('cards').append(s);
    f.build(s);
  }
  function setWords(s, headline, body, cls) {
    var w = s.querySelector('.words'), h = el('h2', headline, cls);
    h.tabIndex = -1;
    w.append(h);
    if (body) w.append(el('p', body, 'lead'));
  }
  function axis() {
    var a = el('div', null, 'axis');
    SAY.months.forEach(function (m, i) { var s = el('span', m.slice(0, 3)); s.style.left = i / 12 * 100 + '%'; a.append(s); });
    return a;
  }
  function monthCounts(groups) {
    var box = el('div', null, 'month-counts');
    var top = most(groups.map(function (g) { return g.length; }));
    groups.forEach(function (g) { box.append(el('span', g.length || '', g.length === top ? 'is-top' : null)); });
    return box;
  }
  /* rows: [{ label, text }], each with room for a ball in front */
  function setGrid(s, rows, cls) {
    var ul = el('ul', null, 'grid ' + (cls || ''));
    rows.forEach(function (r) { var li = el('li'); li.append(el('span', r.text), el('b', r.label)); ul.append(li); });
    s.querySelector('.plot').append(ul);
  }
  /* The words inside the balls, for people who listen to the page. */
  function setSpoken(s, words) { s.querySelector('.plot').append(el('p', words.join(', '), 'spoken')); }
  /* rows: [{ label, text }] as titles that ballRows() places beside their balls */
  function setRows(s, rows, cls) {
    var ul = el('ul', null, 'rows ' + (cls || ''));
    rows.forEach(function (r) {
      var li = el('li'), line = el('p');
      line.append(el('b', r.label), ' ', el('span', r.text));
      li.append(line); ul.append(li);
    });
    s.querySelector('.plot').append(ul);
  }
  /* rows: [{ name, count }] beside or above the bands of a picture */
  function setLabels(s, rows, cls) {
    var ol = el('ol', null, 'labels ' + cls);
    rows.forEach(function (r) {
      var li = el('li'), line = el('p');
      line.append(el('b', r.name), el('span', r.count, 'count'));
      li.append(line); ol.append(li);
    });
    s.querySelector('.plot').append(ol);
  }
  /* A person's tasks as plain text, each with its ball. */
  function listOf(p) {
    var ul = el('ul', null, 'list'), top = most(p.tasks.map(sizeOf));
    p.together.forEach(function (x) {
      var li = el('li'), dot = el('i', null, 'dot');
      dot.style.setProperty('--size', sizeOf(x.task) / top);
      dot.style.background = 'var(' + (colourFor(p) || colourOf(x.task)) + ')';
      li.append(dot, el('span', x.task.title), el('span', monthOf(x), 'side'));
      ul.append(li);
    });
    return ul;
  }

  /* A name takes the largest size that fits its line. */
  function fitName() {
    var h = section().querySelector('h2'), size = rem(px('--size-name-max')), room;
    h.style.fontSize = size + 'px';
    room = wide() ? innerWidth * 0.56 : h.parentNode.clientWidth;
    if (h.scrollWidth > room) h.style.fontSize = Math.floor(size * room / h.scrollWidth) + 'px';
  }

  /* ================= The note beside a ball =================
     Point at a lit ball, or touch it, and it says what it was. */
  function read(t) {
    var tip = $('tip'), p = people[state.who], at, r;
    if (t === focus) return;
    focus = t;
    tip.hidden = !t;
    if (t) {
      var x = p.together.filter(function (o) { return o.task === t; })[0], also = names(t, x ? p.id : null);
      tip.textContent = '';
      tip.append(el('b', t.title), el('span', [x ? monthOf(x) : SAY.months[t.month], t.theme].join(', ')));
      if (also) tip.append(el('span', (x ? SAY.alsoWith : SAY.withWord) + ' ' + also));
      Object.keys(balls).forEach(function (k) { if (balls[k].task === t && !balls[k].leaving) at = balls[k].to; });
      r = tip.getBoundingClientRect();
      tip.style.left = Math.max(12, Math.min(innerWidth - r.width - 12, at.x - r.width / 2)) + 'px';
      tip.style.top = (at.y - at.r - r.height - 10 > 8 ? at.y - at.r - r.height - 10 : Math.min(innerHeight - r.height - 8, at.y + at.r + 10)) + 'px';
    }
    if (!moving) draw();
  }

  /* ================= Moving between screens ================= */
  var state = { who: null, card: null, scrolled: false };  /* who: a person's id, or null before someone is picked */
  var flow = [], answers = {};            /* answers: question id -> the option picked */

  function screen() { return flow.filter(function (f) { return f.id === state.card; })[0]; }
  function section() { return document.querySelector('[data-card="' + state.card + '"]'); }
  function open() { return screen().quiz && answers[state.card] == null; } /* a question still waiting for an answer */

  function layOut(instant) {
    read(null);
    var s = section(), needs = 0;
    /* Titled rows and labels need this much room; on a very small screen the card scrolls instead of squeezing them. */
    s.querySelectorAll('.rows > li > p').forEach(function (p) { needs += p.offsetHeight + 8; });
    if (!wide()) s.querySelectorAll('.labels b').forEach(function (b) { needs += b.offsetHeight + 16; });
    s.querySelectorAll('.grid').forEach(function (g) { g.style.height = 'auto'; needs = g.offsetHeight; g.style.height = ''; });
    s.querySelector('.plot').style.minHeight = needs ? needs + 'px' : '';
    var plot = s.querySelector('.plot').getBoundingClientRect();
    clip = s.getBoundingClientRect();
    state.scrolled = s.scrollTop > 0;
    arrange(screen().layout({ x: plot.left, y: plot.top, w: plot.width, h: plot.height }), instant);
    s.classList.toggle('is-scrolly', s.scrollHeight > s.clientHeight + 1);
  }

  function setFlow(who) {
    state.who = who;
    flow = flowFor(who);
    answers = {}; /* a new person starts afresh */
    $('cards').textContent = '';
    flow.forEach(function (f) { makeSection(f); if (answers[f.id] != null) f.reveal(document.querySelector('[data-card="' + f.id + '"]')); });
    $('progress').textContent = '';
    flow.forEach(function (f) {
      var b = button(null, function () { go(f.id); });
      b.setAttribute('aria-label', headingOf(f.id));
      $('progress').append(b);
    });
  }
  function headingOf(id) { return document.querySelector('[data-card="' + id + '"] h2').textContent; }

  function start(who) {
    setFlow(who);
    go(flow[flow.findIndex(function (f) { return f.id === 'name'; }) + 1].id);
  }
  function go(id) {
    var hash = '#' + (state.who || 'start') + '/' + id;
    if (location.hash === hash) show(); else location.hash = hash;
  }

  function show() {
    var parts = location.hash.slice(1).split('/'), who = people[parts[0]] ? parts[0] : null, first = state.card === null;
    if (!flow.length || state.who !== who) setFlow(who);
    state.card = flow.some(function (f) { return f.id === parts[1]; }) ? parts[1] : flow[0].id;
    var s = section(), f = screen();
    read(null); glow = null;
    document.querySelectorAll('.card').forEach(function (c) { c.classList.toggle('is-on', c === s); });
    document.body.dataset.ground = s.dataset.ground;
    document.querySelector('meta[name="theme-color"]').content = token('--ground');
    readTokens();
    if (f.name) fitName();
    bar();
    layOut();
    if (!first) s.querySelector('h2').focus({ preventScroll: true });
  }

  function bar() {
    var at = flow.indexOf(screen()), naming = state.card === 'name', end = state.who && at === flow.length - 1;
    var told = flow.findIndex(function (f) { return f.id === 'timeline' || f.id === 'few'; });
    var part = section().dataset.ground;
    Array.prototype.forEach.call($('progress').children, function (b, i) {
      b.hidden = (flow[i].ground || 'shared') !== part; /* the shared part and their own part each have their own row of dots */
      b.classList.toggle('is-done', i <= at);
      if (i === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    $('back').hidden = at === 0;
    $('change').hidden = naming || end || !state.who;
    $('list').hidden = !people[state.who] || people[state.who].tasks.length < 3 || told < 0 || at < told || state.card === 'list'; /* the list would give the answers away */
    $('next').hidden = naming;
    $('next').textContent = end ? SAY.restart : at === 0 ? SAY.start : open() ? SAY.skip : SAY.next;
    $('next').classList.toggle('is-quiet', !!(open() || end));
  }

  function answer(id, i) {
    if (answers[id] != null) return;
    answers[id] = i;
    read(null);
    screen().reveal(section());
    bar();
    layOut();
    $('next').focus({ preventScroll: true });
  }

  function step(n) {
    if (n > 0 && !state.who && state.card === flow[0].id) music.start();
    var at = flow.indexOf(screen()) + n;
    if (at >= 0 && at < flow.length && !(n > 0 && state.card === 'name')) go(flow[at].id);
  }

  /* ================= The side sheet: a person's tasks as plain text ================= */
  function openList() {
    var p = people[state.who];
    $('sheet-title').textContent = SAY.ourTasks;
    $('sheet-rows').replaceWith(Object.assign(listOf(p), { id: 'sheet-rows' }));
    $('sheet').showModal();
    $('sheet').scrollTop = 0;
  }

  /* ================= Music =================
     Starts with the first Play. To change the tune, replace assets/music.mp3. */
  var music = (function () {
    var tune = $('tune'), wanted = true, ramp;
    tune.volume = 0;
    function show() {
      $('music').classList.toggle('is-on', !tune.paused);
      $('music').setAttribute('aria-label', tune.paused ? SAY.musicOff : SAY.musicOn);
      $('music').title = tune.paused ? SAY.musicOff : SAY.musicOn;
    }
    function fade(to, done) {
      clearInterval(ramp);
      ramp = setInterval(function () {
        var v = tune.volume + (to > tune.volume ? 0.02 : -0.06), there = to > tune.volume ? v >= to : v <= to;
        tune.volume = there ? to : v;
        /* Phones that don't let a page set the volume would never get there. */
        if (there || tune.volume !== (there ? to : v) && Math.abs(tune.volume - v) > 0.01) { clearInterval(ramp); if (done) done(); }
      }, 40);
    }
    function play() { tune.play().then(function () { fade(SAY.musicVolume); }, function () { /* no sound allowed: carry on in silence */ }); }
    tune.onplay = tune.onpause = show;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (!tune.paused) { tune.pause(); tune.waiting = true; } }
      else if (tune.waiting) { tune.waiting = false; play(); }
    });
    return {
      show: show,
      start: function () { if (wanted && tune.paused) play(); },
      toggle: function () { wanted = tune.paused; if (wanted) play(); else fade(0, function () { tune.pause(); }); }
    };
  })();

  /* ================= Input ================= */
  function bindInput() {
    $('back').textContent = SAY.back;
    $('music').onclick = music.toggle;
    $('change').textContent = SAY.changeName;
    $('list').textContent = SAY.ourTasks;
    $('sheet-close').textContent = SAY.close;
    $('back').onclick = function () { step(-1); };
    $('next').onclick = function () { if (state.who && flow.indexOf(screen()) === flow.length - 1) restart(); else step(1); };
    $('change').onclick = function () { go('name'); };
    $('list').onclick = openList;
    $('sheet-close').onclick = function () { $('sheet').close(); };
    $('sheet').onclick = function (e) { if (e.target === $('sheet')) $('sheet').close(); };
    function restart() { answers = {}; flow = []; location.hash = ''; }

    addEventListener('keydown', function (e) {
      if ($('sheet').open || e.altKey || e.ctrlKey || e.metaKey ) return;
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Escape') read(null);
      else if (open() && screen().quiz.options[e.key - 1]) answer(state.card, e.key - 1);
    });

    /* On the picture, a finger or pointer reads tasks. Anywhere else a tap moves on
       (left third: back), and a sideways swipe does the same. A question waits for its answer. */
    var down = null, cards = $('cards');
    function onPicture(e) {
      if (!screen().readable || open()) return false;
      var r = section().querySelector('.plot').getBoundingClientRect();
      return e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top && e.clientY <= r.bottom + 8;
    }
    cards.addEventListener('pointerdown', function (e) {
      down = { x: e.clientX, y: e.clientY, reading: onPicture(e) };
      if (down.reading && e.pointerType !== 'mouse') read(taskAt(e.clientX, e.clientY, 80));
    });
    cards.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') { if (screen().readable) read(!moving && onPicture(e) ? taskAt(e.clientX, e.clientY, 10) : null); }
      else if (down && down.reading) read(taskAt(e.clientX, e.clientY, 80) || focus);
    });
    cards.addEventListener('pointercancel', function () { down = null; });
    cards.addEventListener('pointerup', function (e) {
      var d = down; down = null;
      if (!d || d.reading || state.card === 'name' || e.target.closest('button, a, .list')) return;
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5 && e.pointerType !== 'mouse') return step(dx < 0 ? 1 : -1);
      if (!open() && Math.hypot(dx, dy) < 10 && !String(getSelection())) step(e.clientX < innerWidth / 3 ? -1 : 1);
    });

    addEventListener('hashchange', show);
    addEventListener('resize', function () {
      resize();
      if (!state.card) return;
      readTokens();
      if (screen().name) fitName();
      layOut(true);
    });
  }

  document.title = SAY.pageTitle;
  bindInput();
  music.show();
  resize();
  document.fonts.ready.then(show);
})();
