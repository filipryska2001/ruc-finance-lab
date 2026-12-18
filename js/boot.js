// Runs before the page is drawn: sets the saved theme and the "motion off" choice, so nothing flashes.
// It lives in its own file so the page can forbid all inline scripts (a safety rule in index.html).
// Moving to the new address. Saved progress lives per web address, so progress made on the old
// address (filipryska2001.github.io) is not seen on studygreenhouse.me by itself. On the first visit to
// the new address with nothing saved yet, we hop once to the old address's hand-off page (the
// filipryska2001.github.io repo, ruc-finance-lab/index.html). It reads the old saved progress and comes
// straight back with it in the part of the link after #, which is never sent to any server. Runs before
// app.js, so the app starts with the moved progress already in place.
// Marks that JavaScript runs, so the plain text in <main> (for search engines) stays hidden until the app draws the page.
document.documentElement.classList.add('js');
(function () {
  var BRIDGE = 'https://filipryska2001.github.io/ruc-finance-lab/';
  if (location.protocol !== 'https:' || !/(^|\.)studygreenhouse\.me$/.test(location.hostname)) return; // http has its own storage: wait for https
  // Search engines never have saved progress, so they would always be sent to the hand-off page, which says
  // "noindex". Google then dropped the home page from search. Never send robots there.
  if (navigator.webdriver || /bot|crawl|spider|slurp|google|bingpreview|lighthouse|headlesschrome/i.test(navigator.userAgent || '')) return;
  try {
    var has = function () { return ['rfl-progress-v1', 'rfl-state-v1', 'rfl-activity-v1', 'rfl-notes-v1', 'rfl-tests-v1', 'rfl-exam-v1'].some(function (k) { return localStorage.getItem(k); }); };
    var m = /^#move=([A-Za-z0-9_-]*)(?:&to=(.*))?$/.exec(location.hash);
    if (m) {
      localStorage.setItem('rfl-moved-in-v1', 'done');
      if (m[1] && m[1] !== 'none' && !has()) {
        var json = decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))));
        var data = JSON.parse(json);
        Object.keys(data).forEach(function (k) {
          var v = data[k];
          if (/^rfl-[a-z0-9-]+$/.test(k) && typeof v === 'string' && v.length < 5e6) localStorage.setItem(k, v);
        });
        sessionStorage.setItem('rfl-moved-toast', '1');
      }
      var to = m[2] ? decodeURIComponent(m[2]) : '';
      history.replaceState(null, '', location.pathname + location.search + (/^#\/[^#]*$/.test(to) ? to : ''));
    } else if (!localStorage.getItem('rfl-moved-in-v1') && !has()) {
      localStorage.setItem('rfl-moved-in-v1', 'asked'); // only ever once, so a failed hop can never loop
      location.replace(BRIDGE + '?send=1&to=' + encodeURIComponent(location.hash));
    }
  } catch (e) {}
})();
try {
  var t = localStorage.getItem('rfl-theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  if (localStorage.getItem('rfl-motion') === 'off') document.documentElement.classList.add('nomotion');
} catch (e) {}
// The start page loads only what it shows. When the page opens inside the course (a lecture, an exercise, the exam),
// the lecture and spreadsheet files are asked for right away, so they download side by side with the rest.
try {
  if (/^#\/?(l|exam|finance)(\/|$)/.test(location.hash)) {
    ['sheet', 'fin', 'ribbon', 'sheetmenu', 'sheetpics', 'sheetink', 'sheetfind', 'lectures/h', 'lectures/l1', 'lectures/l2', 'lectures/l3', 'lectures/l4', 'lectures/l5', 'lectures/l6', 'lectures/l7', 'lectures/l8', 'lectures/l9'].forEach(function (f) {
      var l = document.createElement('link'); l.rel = 'modulepreload'; l.href = 'js/' + f + '.js'; document.head.appendChild(l);
    });
  }
} catch (e) {}
