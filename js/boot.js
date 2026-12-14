// Runs before the page is drawn: sets the saved theme and the "motion off" choice, so nothing flashes.
// It lives in its own file so the page can forbid all inline scripts (a safety rule in index.html).
try {
  var t = localStorage.getItem('rfl-theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  if (localStorage.getItem('rfl-motion') === 'off') document.documentElement.classList.add('nomotion');
  if (localStorage.getItem('rfl-pet') === 'on') document.documentElement.classList.add('ghpet');
} catch (e) {}
