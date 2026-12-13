// Leaderboard pictures: a plant podium for the top 3, and a "race" graph that shows how far
// you are from the player just above you (and how close the one below is).
import { esc } from './core.js';

// Podium columns: each step is a different pot with a different plant.
// 1st: a monstera (the site's main plant) in a glazed ochre pot. 2nd: a snake plant in a woven basket.
// 3rd: a little cactus in a terracotta pot on a saucer. All drawn as inline SVG, same width (120).

// Drawn from reference photos (Unsplash): a potted Monstera deliciosa, a Sansevieria in a striped seagrass
// basket, and a bunny-ear cactus (Opuntia microdasys) in a plain terracotta pot.
let uid = 0;

// Monstera leaf from its base (0,0), pointing up before rotation (180 = hanging straight down).
// Real leaves are broad hearts, split from the edge almost to the midrib, with a few holes near it.
function monsteraLeaf(x, y, s, rot, shade = '') {
  const f = (v) => (v * s).toFixed(1), id = `mo${++uid}`;
  const slits = [-0.2, -0.42, -0.64, -0.86, -1.06].map((yy, k) => {
    const lift = 0.2 + k * 0.06, w = 0.032 + k * 0.004;
    return [-1, 1].map((d) => `<path d="M${f(d * 0.17)} ${f(yy)} L${f(d * 1.4)} ${f(yy - lift - w)} L${f(d * 1.4)} ${f(yy - lift + w * 1.6)} Z"/>`).join('');
  }).join('');
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <defs><mask id="${id}" maskUnits="userSpaceOnUse" x="${f(-1.6)}" y="${f(-1.7)}" width="${f(3.2)}" height="${f(2.2)}">
      <rect x="${f(-1.6)}" y="${f(-1.7)}" width="${f(3.2)}" height="${f(2.2)}" fill="#fff"/>
      <g fill="#000">${slits}<ellipse cx="${f(-0.27)}" cy="${f(-0.53)}" rx="${f(0.05)}" ry="${f(0.09)}"/><ellipse cx="${f(0.28)}" cy="${f(-0.75)}" rx="${f(0.05)}" ry="${f(0.09)}"/><ellipse cx="${f(-0.25)}" cy="${f(-0.95)}" rx="${f(0.04)}" ry="${f(0.07)}"/></g>
    </mask></defs>
    <path mask="url(#${id})" class="mo-leaf ${shade}" d="M0 0 C ${f(-0.32)} ${f(0.24)}, ${f(-1.02)} ${f(0.16)}, ${f(-1.06)} ${f(-0.42)} C ${f(-1.1)} ${f(-1.0)}, ${f(-0.58)} ${f(-1.4)}, 0 ${f(-1.32)} C ${f(0.58)} ${f(-1.4)}, ${f(1.1)} ${f(-1.0)}, ${f(1.06)} ${f(-0.42)} C ${f(1.02)} ${f(0.16)}, ${f(0.32)} ${f(0.24)}, 0 0 Z"/>
    <path class="mo-rib" d="M0 ${f(0.04)} C ${f(0.04)} ${f(-0.4)}, ${f(0.02)} ${f(-0.9)}, 0 ${f(-1.26)}"/>
  </g>`;
}

function first() { // monstera in a glazed ochre pot: thick stems fan out of the pot, big leaves tilt out and hang down
  const H = 236, pot = 92, t = H - pot, bx = 60, by = t + 8;
  // [leaf base x, y, size, angle (180 = hanging down), shade]
  const L = [
    [60, t - 100, 22, 182, 'back'],
    [18, t - 66, 26, 238, 'dark'], [102, t - 62, 26, 122, 'dark'],
    [36, t - 108, 28, 208, ''], [86, t - 112, 27, 152, 'light'],
    [10, t - 22, 21, 258, 'light'], [110, t - 18, 22, 102, ''],
  ];
  const stem = ([x, y]) => { const sx = bx + (x - bx) * 0.08; return `<path d="M${sx} ${by} C ${sx + (x - bx) * 0.15} ${by - 40}, ${x - (x - bx) * 0.35} ${y - 18}, ${x} ${y}"/>`; };
  const back = L.filter((l) => l[4] === 'back'), front = L.filter((l) => l[4] !== 'back');
  return `<svg viewBox="0 0 120 ${H}" class="podsvg" aria-hidden="true">
    <g class="mo-stem back">${back.map(stem).join('')}</g>
    ${back.map(([x, y, sz, a, sh]) => monsteraLeaf(x, y, sz, a, sh)).join('')}
    <g class="mo-stem">${front.map(stem).join('')}</g>
    ${front.map(([x, y, sz, a, sh]) => monsteraLeaf(x, y, sz, a, sh)).join('')}
    <path class="p1-body" d="M16 ${t + 12} L104 ${t + 12} C 103 ${t + 50}, 98 ${H - 12}, 90 ${H} L30 ${H} C 22 ${H - 12}, 17 ${t + 50}, 16 ${t + 12} Z"/>
    <path class="p1-band" d="M17.5 ${t + 32} L102.5 ${t + 32} L101.6 ${t + 40} L18.4 ${t + 40} Z"/>
    <g class="p1-dot">${[30, 45, 60, 75, 90].map((x) => `<circle cx="${x}" cy="${t + 36}" r="1.8"/>`).join('')}</g>
    <rect class="p1-rim" x="11" y="${t}" width="98" height="15" rx="7"/>
    <path class="p1-shine" d="M26 ${t + 46} C 27 ${t + 60}, 29 ${t + 70}, 33 ${t + 80}"/>
    <text x="60" y="${t + 72}" text-anchor="middle" class="pl-num">1</text>
  </svg>`;
}

function second() { // snake plant: many stiff blades with wavy light cross-bands, in a striped seagrass basket
  const H = 200, pot = 66, t = H - pot;
  // [x, height, lean, half width, shade]
  const B = [[34, 58, -12, 6, 'light'], [86, 54, 13, 6, 'light'], [44, 82, -8, 7, ''], [76, 78, 9, 7, ''], [52, 100, -5, 7.5, 'dark'],
    [68, 94, 5, 7.5, 'dark'], [60, 112, 0, 8, ''], [40, 66, -3, 6, 'dark'], [81, 68, 3, 6, 'dark']];
  const blade = ([x, h, lean, w, sh]) => {
    const tip = [x + lean, t - h];
    let bands = '';
    for (let k = 0.14; k < 0.86; k += 0.13) {
      const cx = x + lean * k * k, cy = t - h * k, ww = w * (1 - k * 0.55);
      bands += `<path d="M${(cx - ww).toFixed(1)} ${(cy + 1.5).toFixed(1)} l${(ww / 2).toFixed(1)} -2.6 l${(ww / 2).toFixed(1)} 2.6 l${(ww / 2).toFixed(1)} -2.6 l${(ww / 2).toFixed(1)} 2.6"/>`;
    }
    return `<path class="sn-blade ${sh}" d="M${x - w} ${t + 8} C ${x - w} ${t - h * 0.45}, ${tip[0] - w * 0.5} ${t - h * 0.85}, ${tip[0]} ${tip[1]} C ${tip[0] + w * 0.5} ${t - h * 0.85}, ${x + w} ${t - h * 0.45}, ${x + w} ${t + 8} Z"/><g class="sn-band">${bands}</g>`;
  };
  const stripes = [[t + 15, 'a'], [t + 20, 'b'], [t + 49, 'a'], [t + 54, 'b']].map(([y, c]) => `<rect class="p2-stripe ${c}" x="10" y="${y}" width="100" height="5"/>`).join('');
  let weave = '';
  for (let y = t + 13; y < H - 3; y += 4.4) weave += `<path d="M14 ${y.toFixed(1)} H106"/>`;
  return `<svg viewBox="0 0 120 ${H}" class="podsvg" aria-hidden="true">
    <defs><clipPath id="bk${++uid}"><path d="M17 ${t + 8} L103 ${t + 8} L97 ${H - 2} Q96 ${H} 93 ${H} L27 ${H} Q24 ${H} 23 ${H - 2} Z"/></clipPath></defs>
    ${B.map(blade).join('')}
    <g clip-path="url(#bk${uid})"><rect class="p2-body" x="10" y="${t + 6}" width="100" height="${pot}"/>${stripes}<g class="p2-weave">${weave}</g></g>
    <rect class="p2-rim" x="14" y="${t}" width="92" height="11" rx="5.5"/>
    <text x="60" y="${t + 41}" text-anchor="middle" class="pl-num dark">2</text>
  </svg>`;
}

function third() { // bunny-ear cactus: flat oval pads stacked on each other, dotted with fuzzy areoles
  const H = 152, pot = 46, t = H - pot;
  const pads = [[60, t - 16, 17, 21, 0, ''], [44, t - 47, 11, 15, -28, 'light'], [64, t - 54, 12, 16, 8, ''], [81, t - 42, 10, 13, 36, 'light']];
  const dots = ([cx, cy, rx, ry, r]) => {
    let d = '';
    for (let a = -0.7; a <= 0.71; a += 0.35) for (let b = -0.7; b <= 0.71; b += 0.35) {
      if (a * a + b * b > 0.6) continue;
      d += `<circle cx="${(cx + a * rx).toFixed(1)}" cy="${(cy + b * ry + (Math.abs(a * 10) % 2)).toFixed(1)}" r="1.1"/>`;
    }
    return `<g class="ca-dot" transform="rotate(${r} ${cx} ${cy})">${d}</g>`;
  };
  return `<svg viewBox="0 0 120 ${H}" class="podsvg" aria-hidden="true">
    ${pads.map(([cx, cy, rx, ry, r, sh]) => `<ellipse class="ca-pad ${sh}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${cx} ${cy})"/>`).join('')}
    ${pads.map(dots).join('')}
    <path class="p3-body" d="M26 ${t + 12} L94 ${t + 12} L88 ${H} L32 ${H} Z"/>
    <path class="p3-shade" d="M82 ${t + 12} L94 ${t + 12} L88 ${H} L78 ${H} Z"/>
    <rect class="p3-rim" x="20" y="${t}" width="80" height="14" rx="3"/>
    <text x="60" y="${t + 38}" text-anchor="middle" class="pl-num small">3</text>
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
