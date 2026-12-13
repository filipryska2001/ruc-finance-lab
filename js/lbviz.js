// Leaderboard pictures: a plant podium for the top 3, and a "race" graph that shows how far
// you are from the player just above you (and how close the one below is).
import { esc } from './core.js';

// Podium columns: each step is a different pot with a different plant.
// 1st: a monstera (the site's main plant) in a glazed ochre pot. 2nd: a snake plant in a woven basket.
// 3rd: a little cactus in a terracotta pot on a saucer. All drawn as inline SVG, same width (120).

// one monstera leaf, pointing up from (0,0), with the typical slits and holes (painted in the panel colour)
function monsteraLeaf(x, y, s, rot, shade = '') {
  const f = (v) => (v * s).toFixed(1);
  const cuts = [-0.25, -0.52, -0.8, -1.04].map((yy, k) => {
    const lift = 0.3 + k * 0.05;
    return `<path d="M${f(-0.32)} ${f(yy)} L${f(-1.35)} ${f(yy - lift)}"/><path d="M${f(0.32)} ${f(yy - 0.06)} L${f(1.35)} ${f(yy - 0.06 - lift)}"/>`;
  }).join('');
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <path class="mo-leaf ${shade}" d="M0 0 C ${f(-0.3)} ${f(0.22)}, ${f(-0.98)} ${f(0.14)}, ${f(-1.02)} ${f(-0.42)} C ${f(-1.06)} ${f(-0.98)}, ${f(-0.55)} ${f(-1.36)}, 0 ${f(-1.3)} C ${f(0.55)} ${f(-1.36)}, ${f(1.06)} ${f(-0.98)}, ${f(1.02)} ${f(-0.42)} C ${f(0.98)} ${f(0.14)}, ${f(0.3)} ${f(0.22)}, 0 0 Z"/>
    <g class="mo-cut" style="stroke-width:${f(0.075)}">${cuts}</g>
    <ellipse class="mo-hole" cx="${f(-0.2)}" cy="${f(-0.66)}" rx="${f(0.045)}" ry="${f(0.08)}"/><ellipse class="mo-hole" cx="${f(0.21)}" cy="${f(-0.4)}" rx="${f(0.045)}" ry="${f(0.08)}"/>
    <path class="mo-rib" d="M0 ${f(0.05)} L0 ${f(-1.22)}"/>
  </g>`;
}

function first() { // monstera, glazed ochre pot
  const H = 240, pot = 92, t = H - pot;
  return `<svg viewBox="0 0 120 ${H}" class="podsvg" aria-hidden="true">
    <g class="mo-stem"><path d="M58 ${t + 4} C 50 ${t - 30}, 34 ${t - 50}, 28 ${t - 66}"/><path d="M62 ${t + 4} C 70 ${t - 34}, 86 ${t - 46}, 94 ${t - 58}"/><path d="M60 ${t + 4} C 60 ${t - 50}, 58 ${t - 80}, 60 ${t - 100}"/><path d="M56 ${t + 4} C 46 ${t - 14}, 30 ${t - 18}, 20 ${t - 22}"/></g>
    ${monsteraLeaf(20, t - 22, 20, -80, 'dark')}
    ${monsteraLeaf(28, t - 64, 27, -40)}
    ${monsteraLeaf(94, t - 56, 26, 42, 'light')}
    ${monsteraLeaf(60, t - 98, 31, 3)}
    <path class="p1-body" d="M16 ${t + 12} L104 ${t + 12} C 103 ${t + 50}, 98 ${H - 12}, 90 ${H} L30 ${H} C 22 ${H - 12}, 17 ${t + 50}, 16 ${t + 12} Z"/>
    <path class="p1-band" d="M17.5 ${t + 32} L102.5 ${t + 32} L101.6 ${t + 40} L18.4 ${t + 40} Z"/>
    <g class="p1-dot">${[30, 45, 60, 75, 90].map((x) => `<circle cx="${x}" cy="${t + 36}" r="1.8"/>`).join('')}</g>
    <rect class="p1-rim" x="11" y="${t}" width="98" height="15" rx="7"/>
    <path class="p1-shine" d="M26 ${t + 46} C 27 ${t + 60}, 29 ${t + 70}, 33 ${t + 80}"/>
    <text x="60" y="${t + 72}" text-anchor="middle" class="pl-num">1</text>
  </svg>`;
}

function second() { // snake plant, woven basket
  const H = 196, pot = 66, t = H - pot;
  const blade = (x, h, lean, w, cls = '') => `<path class="sn-blade ${cls}" d="M${x - w} ${t + 6} C ${x - w} ${t - h * 0.5}, ${x + lean - w * 0.4} ${t - h * 0.9}, ${x + lean} ${t - h} C ${x + lean + w * 0.4} ${t - h * 0.9}, ${x + w} ${t - h * 0.5}, ${x + w} ${t + 6} Z"/>`;
  const bands = (x, h, lean) => [0.25, 0.45, 0.65].map((k) => `<path class="sn-band" d="M${x - 5 + lean * k} ${t - h * k} q5 -3 10 0"/>`).join('');
  let weave = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
    const y = t + 18 + r * 11, x = 22 + c * 10 + (r % 2 ? 5 : 0);
    if (x < 96) weave += `<rect x="${x}" y="${y}" width="6" height="6" rx="2"/>`;
  }
  return `<svg viewBox="0 0 120 ${H}" class="podsvg" aria-hidden="true">
    ${blade(42, 70, -10, 7, 'light')}${blade(80, 64, 12, 7, 'light')}${blade(52, 92, -4, 8)}${blade(68, 84, 6, 8)}${blade(60, 104, 1, 8.5, 'dark')}
    ${bands(52, 92, -4)}${bands(68, 84, 6)}${bands(60, 104, 1)}
    <path class="p2-body" d="M18 ${t + 10} L102 ${t + 10} L95 ${H - 2} Q94 ${H} 92 ${H} L28 ${H} Q26 ${H} 25 ${H - 2} Z"/>
    <g class="p2-weave">${weave}</g>
    <rect class="p2-rim" x="14" y="${t}" width="92" height="12" rx="6"/>
    <path class="p2-rimline" d="M18 ${t + 6} H102"/>
    <text x="60" y="${t + 50}" text-anchor="middle" class="pl-num dark">2</text>
  </svg>`;
}

function third() { // cactus, terracotta pot with a painted zig-zag and a saucer
  const H = 150, pot = 46, t = H - pot;
  const zig = Array.from({ length: 9 }, (_, i) => `${27 + i * 8.25} ${t + 16 + (i % 2 ? 4 : 0)}`).join(' L');
  return `<svg viewBox="0 0 120 ${H}" class="podsvg" aria-hidden="true">
    <path class="ca-body" d="M47 ${t + 4} L47 ${t - 46} C 47 ${t - 62}, 73 ${t - 62}, 73 ${t - 46} L73 ${t + 4} Z"/>
    <path class="ca-arm" d="M70 ${t - 14} H84 V${t - 30}"/>
    <path class="ca-arm" d="M50 ${t - 26} H38 V${t - 42}"/>
    <g class="ca-rib"><path d="M55 ${t + 2} V${t - 48}"/><path d="M60 ${t + 2} V${t - 54}"/><path d="M65 ${t + 2} V${t - 48}"/></g>
    <g class="ca-spine">${[[51, -40], [69, -34], [58, -20], [66, -8], [52, -6], [38, -40], [84, -26]].map(([x, y]) => `<path d="M${x - 2} ${t + y} l4 0 M${x} ${t + y - 2} l0 4"/>`).join('')}</g>
    <g class="ca-bloom"><circle cx="60" cy="${t - 60}" r="4.5"/><circle cx="54.5" cy="${t - 57}" r="4"/><circle cx="65.5" cy="${t - 57}" r="4"/></g>
    <path class="p3-body" d="M24 ${t + 10} L96 ${t + 10} L90 ${H - 8} L30 ${H - 8} Z"/>
    <path class="p3-zig" d="M${zig}"/>
    <rect class="p3-rim" x="20" y="${t}" width="80" height="12" rx="3"/>
    <rect class="p3-saucer" x="18" y="${H - 9}" width="84" height="9" rx="4.5"/>
    <text x="60" y="${t + 36}" text-anchor="middle" class="pl-num small">3</text>
  </svg>`;
}

const plantSVG = (rank) => (rank === 1 ? first() : rank === 2 ? second() : third());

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
