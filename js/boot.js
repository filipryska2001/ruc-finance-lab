// Runs before the page is drawn: sets the saved theme and the "motion off" choice, so nothing flashes.
// It lives in its own file so the page can forbid all inline scripts (a safety rule in index.html).
try {
  var t = localStorage.getItem('rfl-theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  if (localStorage.getItem('rfl-motion') === 'off') document.documentElement.classList.add('nomotion');
} catch (e) {}
// The start page loads only what it shows. When the page opens inside the course (a lecture, an exercise, the exam),
// the lecture and spreadsheet files are asked for right away, so they download side by side with the rest.
try {
  if (/^#\/?(l|exam|finance)(\/|$)/.test(location.hash)) {
    ['sheet', 'fin', 'ribbon', 'sheetmenu', 'sheetpics', 'lectures/h', 'lectures/l1', 'lectures/l2', 'lectures/l3', 'lectures/l4', 'lectures/l5', 'lectures/l6', 'lectures/l7', 'lectures/l8', 'lectures/l9'].forEach(function (f) {
      var l = document.createElement('link'); l.rel = 'modulepreload'; l.href = 'js/' + f + '.js'; document.head.appendChild(l);
    });
  }
} catch (e) {}
