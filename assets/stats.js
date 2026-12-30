/* Every number in the Wrapped is worked out here, from data/tasks.js.
   Nothing is stored: change a decision and every count follows. */
(function () {
  'use strict';
  var DAY = 864e5;
  var YEAR_START = Date.UTC(2026, 0, 5); /* Monday of the first week */
  var WEEKS = 51;
  var TOP = 5;       /* developers with a colour and a number on the ranking screen */

  function utc(iso) { var p = iso.split('-'); return Date.UTC(+p[0], p[1] - 1, +p[2]); }
  function weekOf(iso) { return Math.max(0, Math.min(WEEKS - 1, Math.floor((utc(iso) - YEAR_START) / (7 * DAY)))); }
  function monthOf(iso) { return +iso.slice(5, 7) - 1; }
  function unique(list) { return list.filter(function (x, i) { return list.indexOf(x) === i; }); }
  function byNumber(a, b) { return a - b; }
  function weeklyWeeks(rows) {
    return unique(rows.filter(function (a) { return a.kind === 'weekly'; }).map(function (a) { return weekOf(a.date); })).sort(byNumber);
  }

  function decisionFor(review, decisions) {
    return (decisions && decisions.same && decisions.same[review.id]) || review.provisional;
  }

  /* Join the tasks that Rahul (or the provisional call) says are the same. */
  function joinTasks(data, decisions) {
    var root = {}, parts = {};
    function find(id) { while (root[id] !== id) id = root[id]; return id; }
    data.tasks.forEach(function (t) { root[t.id] = t.id; });
    data.reviews.forEach(function (r) {
      if (r.kind !== 'same-task' || decisionFor(r, decisions) !== 'merge') return;
      r.taskIds.slice(1).forEach(function (id) { root[find(id)] = find(r.taskIds[0]); });
    });
    data.tasks.forEach(function (t) { var id = find(t.id); (parts[id] = parts[id] || []).push(t); });
    return Object.keys(parts).map(function (id) { return makeTask(id, parts[id]); });
  }

  function makeTask(id, parts) {
    var named = parts.filter(function (t) { return t.id === id; })[0];
    var rows = [].concat.apply([], parts.map(function (t) { return t.appearances; }))
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var weeks = weeklyWeeks(rows);
    /* The latest part decides whether it got done. A later ask on a list doesn't undo finished work. */
    var real = parts.filter(function (t) { return !t.listOnly; });
    var last = (real.length ? real : parts).reduce(function (a, b) { return b.lastSeen > a.lastSeen ? b : a; });
    if (!weeks.length) weeks = [weekOf(rows[0].date)]; /* only ever on a monthly plan: one block */
    return {
      id: id,
      ids: parts.map(function (t) { return t.id; }),
      title: named.title,
      theme: named.theme,
      done: last.outcome === 'shipped',
      standing: parts.some(function (t) { return t.standing; }),
      prdDueWeeks: Math.max.apply(null, parts.map(function (t) { return t.prdDueWeeks || 0; })),
      people: unique([].concat.apply([], parts.map(function (t) { return t.people; }))),
      rows: rows,
      cells: weeks,
      start: weeks[0],
      end: weeks[weeks.length - 1],
      firstDate: rows[0].date,
      lastDate: rows[rows.length - 1].date,
      month: monthOf(rows[0].date)
    };
  }

  function makePerson(p, tasks) {
    var mine = tasks.filter(function (t) { return t.people.indexOf(p.id) >= 0; });
    var months = [], active = {}, open = [], w;
    for (w = 0; w < WEEKS; w++) open.push(0);
    var together = mine.map(function (t) {
      var rows = t.rows.filter(function (a) { return a.people.indexOf(p.id) >= 0; });
      var weeks = weeklyWeeks(rows);
      rows.forEach(function (a) { var m = monthOf(a.date); months.push(m); (active[m] = active[m] || {})[t.id] = true; });
      weeks.forEach(function (k) { open[k]++; });
      return { task: t, first: rows[0], weeks: weeks };
    });
    together.sort(function (a, b) { return a.first.date < b.first.date ? -1 : a.first.date > b.first.date ? 1 : a.task.start - b.task.start; });
    /* Shared tasks by the month they first had both names on them. */
    var byMonth = [];
    for (var m = 0; m < 12; m++) byMonth.push(together.filter(function (x) { return monthOf(x.first.date) === m; }).map(function (x) { return x.task; }));
    return {
      id: p.id, name: p.name, fullName: p.fullName || p.name, team: p.team, role: p.role,
      openByWeek: open,                      /* shared tasks open in each week */
      byMonth: byMonth,
      tasks: together.map(function (x) { return x.task; }),
      together: together,
      first: together[0],
      activeMonths: unique(months).length,   /* months with something on together */
      done: mine.filter(function (t) { return t.done; }).length,
      firstMonth: Math.min.apply(null, months),
      lastMonth: Math.max.apply(null, months)
    };
  }

  /* Without a cast (the review page), everybody in the data is counted. */
  function compute(data, decisions, cast) {
    var tasks = joinTasks(data, decisions).sort(function (a, b) { return a.start - b.start || b.cells.length - a.cells.length; });
    tasks.forEach(function (t) { t.crowd = t.people.length + 1; }); /* everyone who was on it, Rahul included */
    if (cast) {
      var known = {}, listed = {};
      data.people.forEach(function (p) { known[p.id] = p; });
      cast.people.forEach(function (c) { listed[c.id] = true; });
      tasks.forEach(function (t) { t.people = t.people.filter(function (id) { return listed[id]; }); });
      data = { people: cast.people.filter(function (c) {
        if (!known[c.id]) console.warn('cast.js: nobody in the data has the id ' + c.id);
        return known[c.id];
      }).map(function (c) { return { id: c.id, name: c.name, fullName: known[c.id].name, team: c.team, role: c.team === 'tilicho' ? 'dev' : 'team' }; }) };
    }
    var people = data.people.map(function (p) { return makePerson(p, tasks); })
      .filter(function (p) { return p.tasks.length; })
      .sort(function (a, b) { return b.tasks.length - a.tasks.length || a.name.localeCompare(b.name); });
    var months = [], themes = {}, tabs = {}, rows = 0;
    for (var m = 0; m < 12; m++) months.push([]);
    tasks.forEach(function (t) {
      months[t.month].push(t);
      (themes[t.theme] = themes[t.theme] || []).push(t);
      t.rows.forEach(function (a) { rows++; tabs[a.book + '|' + a.sheet] = true; });
    });
    function role(name) { return people.filter(function (p) { return p.role === name; }); }
    function byName(a, b) { return a.name.localeCompare(b.name); }
    var devs = role('dev'), cut = devs.length > TOP ? devs[TOP - 1].tasks.length : 0;
    return {
      tasks: tasks,
      people: people,
      devs: devs,
      topDevs: devs.filter(function (p) { return p.tasks.length >= cut; }),
      team: role('team').sort(byName),
      colleagues: role('freyr').sort(byName),
      months: months,
      themes: Object.keys(themes).map(function (k) { return { name: k, tasks: themes[k] }; }).sort(function (a, b) { return b.tasks.length - a.tasks.length; }),
      carried: tasks.filter(function (t) { return t.cells.length > 1; }).length,
      done: tasks.filter(function (t) { return t.done; }).length,
      rows: rows,
      tabs: Object.keys(tabs).length
    };
  }

  window.WrappedStats = { compute: compute, decisionFor: decisionFor, monthOf: monthOf, weekOf: weekOf, YEAR_START: YEAR_START };
})();
