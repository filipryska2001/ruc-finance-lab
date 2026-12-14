// "Report a mistake": a small form on every exercise, test question and exam problem.
// The report goes to the site's Supabase project (see supabase/reports.sql): only where it came from
// (lecture, exercise, seed), the kind of problem and the student's own words. No name, no email.
// If that does not work, the student can open a prefilled GitHub issue instead.
import { LEADERBOARD } from './config.js';
import { esc } from './core.js';
import { humanToken } from './captcha.js';

const REPO = 'https://github.com/filipryska2001/study-greenhouse';
const KINDS = [
  ['wrong_answer', 'The answer or solution looks wrong'],
  ['unclear', 'The question or a hint is hard to understand'],
  ['broken', 'Something does not work (button, spreadsheet, page)'],
  ['other', 'Something else'],
];

const issueUrl = (place, seed, kind, text) => {
  const k = (KINDS.find((x) => x[0] === kind) || KINDS[3])[1];
  const body = `**Where:** ${place}\n**Seed:** ${seed ?? '-'}\n**Problem:** ${k}\n\n${text || '(describe what looks wrong)'}\n\nPage: ${location.href}`;
  return `${REPO}/issues/new?title=${encodeURIComponent(`Mistake: ${place}`)}&body=${encodeURIComponent(body)}`;
};

async function send(place, seed, kind, text, host) {
  if (!LEADERBOARD.url || !LEADERBOARD.key) throw new Error('off');
  const captcha = await humanToken(host);
  const headers = { 'Content-Type': 'application/json', apikey: LEADERBOARD.key };
  if (LEADERBOARD.key.startsWith('eyJ')) headers.Authorization = `Bearer ${LEADERBOARD.key}`;
  const res = await fetch(`${LEADERBOARD.url.replace(/\/$/, '')}/rest/v1/rpc/rfl_report`, {
    method: 'POST', headers, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
    body: JSON.stringify({ p_place: place, p_seed: Number.isFinite(seed) ? seed : null, p_kind: kind, p_message: text, p_page: location.hash.slice(0, 200), ...(captcha ? { p_captcha: captcha } : {}) }),
  });
  if (!res.ok) { const b = await res.json().catch(() => null); throw Object.assign(new Error('send'), { code: b && b.message }); }
}

// place: e.g. "Lecture 3 · Bond price (bond-price)"; seed: the random seed behind the numbers
export function openReport(place, seed) {
  document.getElementById('reportDlg')?.remove();
  const d = document.createElement('dialog');
  d.id = 'reportDlg'; d.className = 'smalldlg';
  d.innerHTML = `<div class="dlghead"><b>Report a mistake</b><button class="btn small ghost" type="button" data-x>Close</button></div>
    <form class="reportform" method="dialog">
      <p class="muted small">Thank you! This goes to the person who made the site, together with the exact numbers you see (<b>${esc(place)}</b>). Your name and email are not sent.</p>
      <fieldset><legend>What is wrong?</legend>${KINDS.map(([v, t], i) => `<label class="rkind"><input type="radio" name="kind" value="${v}"${i ? '' : ' checked'}> ${t}</label>`).join('')}</fieldset>
      <label class="rlabel" for="reportText">Tell us a little more (optional)</label>
      <textarea id="reportText" maxlength="1000" rows="4" placeholder="For example: I think the answer to part (b) should be 1,234.56, because …"></textarea>
      <p class="rstatus small" role="status" aria-live="polite"></p>
      <div class="rbtns"><a class="small" target="_blank" rel="noopener" data-gh>Or report it on GitHub</a><button class="btn primary" type="submit">Send report</button></div>
    </form>`;
  document.body.appendChild(d);
  const form = d.querySelector('form'), status = d.querySelector('.rstatus'), gh = d.querySelector('[data-gh]');
  const kind = () => form.querySelector('input[name=kind]:checked').value;
  const text = () => d.querySelector('textarea').value.trim();
  const upd = () => { gh.href = issueUrl(place, seed, kind(), text()); };
  form.addEventListener('input', upd); upd();
  d.querySelector('[data-x]').onclick = () => d.close();
  // leaving the page (link, Back button, shortcut) closes the form
  const onNav = () => d.close();
  window.addEventListener('hashchange', onNav);
  d.addEventListener('close', () => { window.removeEventListener('hashchange', onNav); d.remove(); });
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; status.textContent = 'Sending…';
    try {
      await send(place, seed, kind(), text(), form);
      form.innerHTML = '<p><b>Sent. Thank you!</b> The mistake will be checked and fixed.</p><div class="rbtns"><span></span><button class="btn primary" type="button" data-x>Close</button></div>';
      form.querySelector('[data-x]').onclick = () => d.close();
    } catch (e) {
      btn.disabled = false;
      status.innerHTML = ({
        slow_down: 'You have sent a lot of reports in the last hour. Thank you! Please wait a while, or use <b>Or report it on GitHub</b> below.',
        captcha: 'The "I am human" check did not work. Please try again.',
        captcha_load: 'The "I am human" check could not load. Turn off a blocker for this site and try again, or use <b>Or report it on GitHub</b> below.',
      })[e.code] || 'Could not send the report right now. You can try again, or use <b>Or report it on GitHub</b> below.';
    }
  });
  d.showModal();
}

export const reportButton = (id = 'reportBtn') => `<button class="linkbtn reportlink" id="${id}" type="button" title="Tell us about a wrong answer or a confusing question">⚑ Report a mistake</button>`;
