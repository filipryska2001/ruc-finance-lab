// Built-in rivals on the leaderboard, so there is always someone to catch up with.
// They live only in the site (not in the database), so the monthly reset never removes them,
// and they show the same points on the monthly and the all-time board.
// `ago` = how many days ago they "last practised" (keeps the dates fresh).
export const RIVALS = [
  { nickname: 'the cheater', points: 124, ago: 0 },
  { nickname: 'kvantekat', points: 47, ago: 1 },
  { nickname: 'Lotte_88', points: 41, ago: 0 },
  { nickname: 'NoodleFox', points: 36, ago: 2 },
  { nickname: 'bluebird7', points: 29, ago: 1 },
  { nickname: 'Sigrid P', points: 23, ago: 3 },
  { nickname: 'zeta.waves', points: 17, ago: 2 },
  { nickname: 'hyggeHamster', points: 11, ago: 4 },
  { nickname: 'Jonas B', points: 6, ago: 5 },
];

export const isRivalName = (nick) => RIVALS.some((r) => r.nickname.toLowerCase() === String(nick).trim().toLowerCase());

const dayStr = (ago) => { const d = new Date(); d.setDate(d.getDate() - ago); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// Merge the real rows from the server with the rivals and rank them again (ties share a rank).
export function withRivals(rows) {
  const all = (rows || []).filter((x) => !isRivalName(x.nickname))
    .concat(RIVALS.map((r) => ({ nickname: r.nickname, points: r.points, last: dayStr(r.ago), me: false })))
    .sort((a, b) => b.points - a.points || (b.last || '').localeCompare(a.last || '') || a.nickname.localeCompare(b.nickname));
  all.forEach((x, i) => { x.rank = i && x.points === all[i - 1].points ? all[i - 1].rank : i + 1; });
  return all;
}

// Fun nickname ideas for the nickname box (plants + finance)
export const NICK_IDEAS = ['Monstera Margin', 'Cactus Capital', 'Fern Forward', 'Bonsai Bond', 'Aloe Arbitrage', 'Ficus Futures',
  'Sprout Sharpe', 'Tulip Mania', 'Basil Beta', 'Orchid Options', 'Mint Dividend', 'Peony Payback', 'Ivy IRR', 'Lavender Leverage',
  'Succulent Swap', 'Rosemary Return', 'Palm Portfolio', 'Clover Coupon', 'Seedling Yield', 'Daisy Discount'];
export const nickIdea = () => NICK_IDEAS[Math.floor(Math.random() * NICK_IDEAS.length)];
