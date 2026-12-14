// Short, plain-language privacy note (GDPR art. 13 information in simple words).
import { SITE } from './site.js';
import { lbEnabled } from './leaderboard.js';

const REPO = 'https://github.com/filipryska2001/study-greenhouse';

export function renderPrivacy(app, { setTitle }) {
  setTitle('Privacy');
  app.innerHTML = `
    <nav class="crumbs"><a href="#/">Home</a> <span>/</span> Privacy</nav>
    <article class="panel prose privacy">
      <p class="eyebrow">Last updated 14 December 2026</p>
      <h1>Privacy note</h1>
      <p><b>Short version:</b> no account, no cookies, no tracking, no ads. Your progress stays in your own browser. The leaderboard is optional, and if you join, only a nickname, your points and the date you last practised are saved.</p>

      <h2>Who runs this site</h2>
      <p>${SITE.name} is a free, unofficial study tool made by a student. It is not run by Roskilde University. Questions or requests: open an issue on <a href="${REPO}/issues" rel="noopener">GitHub</a>.</p>

      <h2>What stays in your browser</h2>
      <p>Your progress, answers, tests, mock exams, streak, daily goal and theme are saved in your browser's local storage. They never leave your device unless you save a backup file yourself. This storage is needed for the site to work, so there is no cookie banner. To delete it, use <b>Settings → Reset everything</b> or clear your browser's site data.</p>

      <h2>Hosting</h2>
      <p>The site is hosted on GitHub Pages. Like every web host, GitHub receives your IP address when your browser loads the pages, to deliver them and keep the service secure. See <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener">GitHub's privacy statement</a>. The font and all other files are served from this site itself. No requests go to Google or to advertising or tracking services. The only other servers the site talks to are the leaderboard database and, only when you join or send a report, the spam check. Both are described below.</p>

      <h2>The leaderboard (optional)</h2>
      ${lbEnabled() ? '' : '<p><i>The leaderboard is not switched on yet. This section explains how it will work.</i></p>'}
      <p>When you open the Finance home page or the leaderboard page, your browser asks the leaderboard server for the current list. That request carries nothing about you, but like every server it sees your IP address. Nothing about you is saved on the leaderboard unless you choose to join with a nickname. If you join:</p>
      <ul>
        <li><b>What is saved:</b> your nickname, your points per month, the date you joined and when you last earned a point. A random code from your browser is saved in scrambled (hashed) form, so only your browser can add points or remove you. No email, no real name, no login.</li>
        <li><b>Who can see it:</b> anyone visiting the leaderboard sees nicknames, points and the last date practised. So please use a nickname, not your real name.</li>
        <li><b>Where:</b> on a database run by Supabase, in its EU data centre in Frankfurt, Germany. Supabase keeps short technical request logs (which include IP addresses) for security. See <a href="https://supabase.com/privacy" rel="noopener">Supabase's privacy policy</a>.</li>
        <li><b>Why (legal basis):</b> your consent, given by pressing Join (GDPR art. 6(1)(a)). You can take it back at any time.</li>
        <li><b>How long:</b> until you leave. If you earn no points for 12 months, your entry is deleted automatically. The monthly board starts again on the 1st of each month. The all-time board keeps your total until you leave.</li>
        <li><b>Leave at any time:</b> <b>Settings → Remove me from the leaderboard</b> deletes your nickname and all your points from the server straight away. If you have lost access to the browser you joined from, open an issue on GitHub with your nickname.</li>
      </ul>

      <h2>Reporting a mistake (optional)</h2>
      <p>If you press <b>Report a mistake</b> and send the form, the site saves where you were (lecture, exercise or exam problem and the code behind its numbers), the kind of problem you picked and the text you typed. Nothing else: no name, no email, no login. It is stored in the same Supabase database in Frankfurt. A copy is also sent by email to the person who looks after the site, through the email service Resend. It is only read to fix the site. Please do not type personal details in the text. Reports are deleted once the mistake is dealt with.</p>

      <h2>Spam protection (only when you join or send a report)</h2>
      <p>To stop one person from flooding the leaderboard or the reports, two things happen when you press <b>Join</b> or <b>Send report</b>, and only then:</p>
      <ul>
        <li><b>Limit per visitor:</b> the database turns your IP address into a scrambled code that cannot be turned back, counts how often that code joined or reported in the last hour, and deletes the code after one hour. Your IP address itself is not saved.</li>
        <li><b>"I am human" check:</b> a small check from Cloudflare Turnstile loads at that moment. Most people see nothing, or a box that ticks itself. Cloudflare sees your IP address and some details about your browser for this check, and does not use them for ads. See <a href="https://www.cloudflare.com/turnstile-privacy-policy/" rel="noopener">Cloudflare's Turnstile privacy note</a>.</li>
        <li><b>Why (legal basis):</b> the site's legitimate interest in keeping the leaderboard and the reports free of spam (GDPR art. 6(1)(f)).</li>
      </ul>

      <h2>Your rights</h2>
      <p>You can ask to see, correct or delete your data, and you can complain to a data protection authority. In Denmark that is <a href="https://www.datatilsynet.dk" rel="noopener">Datatilsynet</a>.</p>
    </article>`;
}
