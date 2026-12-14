// "I am human" check with Cloudflare Turnstile, used only when someone joins the leaderboard or sends a
// mistake report. The Cloudflare script is loaded at that moment, never on normal page views.
// Most people see nothing, or a box that ticks itself. Only if Cloudflare is unsure does it ask for a click.
// The server checks the answer (supabase/spam-guard.sql). Returns null when the check is switched off.
import { TURNSTILE } from './config.js';

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading;

const loadScript = () => loading || (loading = new Promise((resolve, reject) => {
  if (window.turnstile) return resolve(window.turnstile);
  const s = document.createElement('script');
  s.src = SRC; s.async = true; s.referrerPolicy = 'no-referrer';
  s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('captcha_load')));
  s.onerror = () => { loading = null; reject(new Error('captcha_load')); };
  document.head.appendChild(s);
}));

export const captchaOn = () => !!TURNSTILE.siteKey;

// host: the element (inside a form) where the small check box may appear.
export async function humanToken(host) {
  if (!captchaOn()) return null;
  let ts;
  try { ts = await loadScript(); } catch (_) { throw Object.assign(new Error('captcha_load'), { code: 'captcha_load' }); }
  host.querySelector('.tsbox')?.remove();
  const box = document.createElement('div');
  box.className = 'tsbox';
  host.appendChild(box);
  return new Promise((resolve, reject) => {
    let id;
    const done = (fn, v) => { clearTimeout(timer); setTimeout(() => { try { ts.remove(id); } catch (_) {} box.remove(); }, 0); fn(v); };
    const timer = setTimeout(() => done(reject, Object.assign(new Error('captcha'), { code: 'captcha' })), 120000);
    id = ts.render(box, {
      sitekey: TURNSTILE.siteKey,
      appearance: 'interaction-only',
      theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'auto',
      callback: (token) => done(resolve, token),
      'error-callback': () => { done(reject, Object.assign(new Error('captcha'), { code: 'captcha' })); return true; },
      'expired-callback': () => done(reject, Object.assign(new Error('captcha'), { code: 'captcha' })),
    });
  });
}
