// Leaderboard pictures: a plant podium for the top 3, and a "race" graph that shows how far
// you are from the player just above you (and how close the one below is).
import { esc } from './core.js';

// One podium column: a terracotta pot (taller for a better rank) with a plant growing out of it.
function plantSVG(rank) {
  const pot = { 1: 92, 2: 66, 3: 46 }[rank];          // pot height = podium step
  const stem = { 1: 92, 2: 72, 3: 56 }[rank];         // plant height
  const pairs = { 1: 4, 2: 3, 3: 2 }[rank];
  const W = 120, H = 210, potTop = H - pot, base = potTop + 2, top = base - stem;
  let leaves = '';
  for (let i = 0; i < pairs; i++) {
    const y = base - 18 - i * ((stem - 26) / Math.max(1, pairs - 1 || 1)), s = 1 - i * 0.12;
    const rx = 17 * s, ry = 7.5 * s;
    leaves += `<ellipse cx="${60 - rx + 2}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(-28 ${60} ${y})" class="pl-leaf ${i % 2 ? 'b' : ''}"/>`;
    leaves += `<ellipse cx="${60 + rx - 2}" cy="${y - 5}" rx="${rx}" ry="${ry}" transform="rotate(28 ${60} ${y - 5})" class="pl-leaf ${i % 2 ? '' : 'b'}"/>`;
  }
  const crown = rank === 1
    ? `<g class="pl-flower"><circle cx="60" cy="${top}" r="6"/><circle cx="60" cy="${top - 8}" r="5"/><circle cx="67.5" cy="${top - 2.5}" r="5"/><circle cx="52.5" cy="${top - 2.5}" r="5"/><circle cx="64.5" cy="${top + 5.5}" r="5"/><circle cx="55.5" cy="${top + 5.5}" r="5"/><circle cx="60" cy="${top}" r="3.6" class="pl-mid"/></g>`
    : `<ellipse cx="60" cy="${top + 4}" rx="7" ry="11" class="pl-leaf"/>`;
  const y0 = Math.floor(top - (rank === 1 ? 18 : 16));
  return `<svg viewBox="0 ${y0} ${W} ${H - y0}" class="podsvg" aria-hidden="true">
    <path d="M60 ${base} C 58 ${base - stem * 0.45}, 62 ${base - stem * 0.7}, 60 ${top + 4}" class="pl-stem"/>
    ${leaves}${crown}
    <path d="M18 ${potTop + 12} L102 ${potTop + 12} L94 ${H} L26 ${H} Z" class="pl-pot"/>
    <rect x="12" y="${potTop}" width="96" height="16" rx="5" class="pl-rim"/>
    <text x="60" y="${potTop + 16 + (pot - 16) / 2 + 9}" text-anchor="middle" class="pl-num">${rank}</text>
  </svg>`;
}

export function podiumHTML(rows) {
  const top = [2, 1, 3].map((r) => rows.find((x) => x.rank === r) || null);
  if (!top[1]) return '';
  return `<div class="podium" role="list" aria-label="Top 3">${top.map((x, i) => {
    const rank = [2, 1, 3][i];
    if (!x) return `<div class="podcol empty"></div>`;
    return `<div class="podcol r${rank} ${x.me ? 'me' : ''}" role="listitem">
      <div class="podname" title="${esc(x.nickname)}">${esc(x.nickname)}${x.me ? ' <span class="youtag">you</span>' : ''}</div>
      <div class="podpts">${x.points} pts</div>
      ${plantSVG(rank)}
    </div>`;
  }).join('')}</div>`;
}

// rows: ranked board (with rivals). joined/nick: the student's own state.
export function raceHTML(rows, { joined, nick }) {
  if (!joined) return `<div class="race off"><p class="muted small">Join the leaderboard to see how many points you need to overtake the next player.</p></div>`;
  let list = rows.slice();
  let i = list.findIndex((x) => x.me);
  if (i < 0) { // no points yet this period: you start at the bottom with 0
    list = list.concat([{ nickname: nick, points: 0, me: true, rank: list.length + 1 }]);
    i = list.length - 1;
  }
  const me = list[i], above = list.slice(0, i).reverse().find((x) => x.points > me.points), below = list.slice(i + 1).find((x) => x.points < me.points);
  const tied = list.filter((x) => x !== me && x.points === me.points);
  const lo = below ? below.points : 0, hi = above ? above.points : Math.max(me.points, 1);
  const span = Math.max(1, hi - lo);
  const pos = (p) => Math.max(0, Math.min(100, ((p - lo) / span) * 100));
  const mark = (x, cls) => `<div class="rmark ${cls}" style="left:${pos(x.points)}%"><span class="rdot"></span><span class="rlbl"><b>${esc(x.nickname)}</b> ${x.points}</span></div>`;
  const need = above ? above.points - me.points + 1 : 0;
  const head = above
    ? `<b>${need}</b> point${need === 1 ? '' : 's'} to overtake <b>${esc(above.nickname)}</b>${tied.length ? ` (you are level with ${esc(tied[0].nickname)})` : ''}`
    : `You are in <b>first place</b>${below ? `, ${me.points - below.points} point${me.points - below.points === 1 ? '' : 's'} ahead of <b>${esc(below.nickname)}</b>` : ''}. Keep going!`;
  const sub = below && above ? `${esc(below.nickname)} is ${me.points - below.points} point${me.points - below.points === 1 ? '' : 's'} behind you.` : !below && above ? 'Every exercise you solve gives 1 point.' : '';
  return `<div class="race">
    <p class="racehead">${head}</p>
    <div class="rtrack" role="img" aria-label="Your points compared with the players next to you">
      <div class="rfill" style="width:${pos(me.points)}%"></div>
      ${below ? mark(below, 'below') : ''}${mark(me, 'me')}${above ? mark(above, 'above') : ''}
    </div>
    ${sub ? `<p class="muted small racesub">${sub}</p>` : ''}
  </div>`;
}

// a small bar for the points column of the table
export const barHTML = (p, max) => `<span class="pbar"><i style="width:${max ? Math.max(3, (100 * p) / max) : 0}%"></i></span>`;
