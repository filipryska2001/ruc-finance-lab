// The greenhouse behind the page: a glass roof, a path and lots of plants, drawn as one SVG.
// There are 20 layouts (mostly jungle, plus desert, carnivorous plants, a fern grotto, a Mediterranean
// corner and a lily pond). Every page load picks a different one than last time.
// Colours come from CSS variables (--gh-*), so light and dark mode both work.

const LAYOUTS = [
  // 13 jungle houses
  { theme: 'jungle', seed: 11, roof: 'gable', vp: 0.5, hz: 0.44, feature: 'fountain', name: 'Jungle walk' },
  { theme: 'jungle', seed: 23, roof: 'arch', vp: 0.46, hz: 0.46, feature: 'pond', name: 'Palm house' },
  { theme: 'jungle', seed: 37, roof: 'gable', vp: 0.56, hz: 0.42, feature: 'none', name: 'Monstera corner' },
  { theme: 'jungle', seed: 41, roof: 'arch', vp: 0.52, hz: 0.48, feature: 'fountain', name: 'Banana grove' },
  { theme: 'jungle', seed: 53, roof: 'gable', vp: 0.42, hz: 0.45, feature: 'pond', name: 'Rainforest pond' },
  { theme: 'jungle', seed: 67, roof: 'panes', vp: 0.5, hz: 0.43, feature: 'none', name: 'Hanging gardens' },
  { theme: 'jungle', seed: 71, roof: 'arch', vp: 0.58, hz: 0.44, feature: 'none', name: 'Bird of paradise' },
  { theme: 'jungle', seed: 83, roof: 'gable', vp: 0.48, hz: 0.47, feature: 'fountain', name: 'Tropical hall' },
  { theme: 'jungle', seed: 97, roof: 'panes', vp: 0.54, hz: 0.45, feature: 'pond', name: 'Jungle spring' },
  { theme: 'jungle', seed: 101, roof: 'arch', vp: 0.44, hz: 0.42, feature: 'none', name: 'Green tunnel' },
  { theme: 'jungle', seed: 113, roof: 'gable', vp: 0.5, hz: 0.46, feature: 'pond', name: 'Lagoon' },
  { theme: 'jungle', seed: 127, roof: 'panes', vp: 0.47, hz: 0.44, feature: 'fountain', name: 'Botanic court' },
  { theme: 'jungle', seed: 131, roof: 'arch', vp: 0.53, hz: 0.43, feature: 'none', name: 'Deep jungle' },
  // 3 desert houses
  { theme: 'desert', seed: 211, roof: 'gable', vp: 0.5, hz: 0.5, feature: 'none', name: 'Cactus house' },
  { theme: 'desert', seed: 223, roof: 'arch', vp: 0.45, hz: 0.48, feature: 'rocks', name: 'Desert dunes' },
  { theme: 'desert', seed: 239, roof: 'panes', vp: 0.55, hz: 0.5, feature: 'rocks', name: 'Succulent garden' },
  // 2 carnivorous houses
  { theme: 'carnivore', seed: 307, roof: 'gable', vp: 0.5, hz: 0.45, feature: 'pond', name: 'Bog garden' },
  { theme: 'carnivore', seed: 311, roof: 'arch', vp: 0.46, hz: 0.47, feature: 'none', name: 'Pitcher plant house' },
  // fern grotto, Mediterranean, lily pond
  { theme: 'grotto', seed: 401, roof: 'arch', vp: 0.5, hz: 0.44, feature: 'fountain', name: 'Fern grotto' },
  { theme: 'med', seed: 503, roof: 'gable', vp: 0.52, hz: 0.49, feature: 'fountain', name: 'Olive court' },
];
// (20 in total: 13 jungle, 3 desert, 2 carnivorous, 1 grotto, 1 Mediterranean)

const W = 1600, H = 1000;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const f = (n) => Math.round(n * 10) / 10;
const P = (pts) => 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L');

export function makeScene(L) {
  const r = mulberry(L.seed);
  const R = (a, b) => a + r() * (b - a);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const vx = L.vp * W, vy = L.hz * H;
  const out = [];
  const g = (s) => out.push(s);

  // ---------- plant parts (all return SVG text) ----------
  const leafPath = (len, wid) => `M0 0 C${f(len * .25)} ${f(-wid)} ${f(len * .75)} ${f(-wid)} ${f(len)} 0 C${f(len * .75)} ${f(wid)} ${f(len * .25)} ${f(wid)} 0 0Z`;
  // monstera leaf: lobes along a midrib leave the typical gaps
  function monstera(x, y, s, a, c = 'l2') {
    let p = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})">`;
    p += `<path d="M0 0 Q${f(s * .3)} ${f(-s * .05)} ${f(s * .55)} 0" class="gh-stem" stroke-width="${f(s * .025)}"/>`;
    const L0 = s * .55, len = s * .95;
    for (let i = 0; i < 7; i++) {
      const t = (i + .5) / 7, mx = L0 + t * len, span = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), .7) * s * .5;
      for (const side of [-1, 1]) {
        const back = (1 - t) * .5 + .15;
        p += `<path d="M${f(mx)} 0 Q${f(mx + span * .2)} ${f(side * span * .55)} ${f(mx - span * back)} ${f(side * span)} L${f(mx - span * back + s * .12)} ${f(side * span * 1.02)} Q${f(mx + span * .4)} ${f(side * span * .5)} ${f(mx + s * .12)} 0Z" class="gh-${c}"/>`;
      }
    }
    p += `<path d="M${f(L0)} 0 L${f(L0 + len)} 0" class="gh-vein" stroke-width="${f(s * .012)}"/></g>`;
    return p;
  }
  function banana(x, y, s, a, c = 'l3') {
    let p = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 0 L${f(s * .35)} 0" class="gh-stem" stroke-width="${f(s * .03)}"/>`;
    p += `<path transform="translate(${f(s * .33)} 0)" d="${leafPath(s, s * .2)}" class="gh-${c}"/>`;
    for (let k = 0; k < 6; k++) { const t = .2 + k * .12; p += `<path d="M${f(s * (.33 + t))} 0 l${f(s * .06)} ${f((k % 2 ? 1 : -1) * s * .17)}" class="gh-cut" stroke-width="${f(s * .012)}"/>`; }
    p += `<path d="M${f(s * .33)} 0 L${f(s * 1.3)} 0" class="gh-vein" stroke-width="${f(s * .01)}"/></g>`;
    return p;
  }
  function palm(x, y, s, n = 9, c = 'l2') {
    let p = '';
    for (let i = 0; i < n; i++) {
      const a = -180 + (i + .5) * 180 / n + R(-8, 8), rad = a * Math.PI / 180, len = s * R(.75, 1);
      const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push([x + Math.cos(rad) * len * t, y + Math.sin(rad) * len * t + len * .45 * t * t]); }
      p += `<path d="${P(pts)}" class="gh-stem" stroke-width="${f(s * .012)}"/>`;
      for (let k = 2; k < 16; k++) {
        const [px, py] = pts[k], [qx, qy] = pts[k + 1], d = Math.atan2(qy - py, qx - px), ll = s * .2 * (1 - k / 20);
        for (const sd of [-1, 1]) p += `<path d="M${f(px)} ${f(py)} l${f(Math.cos(d + sd * 1.1) * ll)} ${f(Math.sin(d + sd * 1.1) * ll + ll * .35)}" class="gh-frond gh-s${c}" stroke-width="${f(s * .018)}"/>`;
      }
    }
    return p;
  }
  function palmTree(x, y, s) {
    const lean = R(-.25, .25), tx = x + s * lean, ty = y - s;
    let p = `<path d="M${f(x)} ${f(y)} Q${f(x + s * lean * .2)} ${f(y - s * .5)} ${f(tx)} ${f(ty)}" class="gh-trunk" stroke-width="${f(s * .045)}"/>`;
    for (let k = 1; k < 12; k++) { const t = k / 12, px = x + (tx - x) * t * t * .6 + (tx - x) * t * .4, py = y - s * t; p += `<path d="M${f(px - s * .025)} ${f(py)} l${f(s * .05)} ${f(-s * .015)}" class="gh-ring"/>`; }
    return p + palm(tx, ty, s * .55, 11, 'l3');
  }
  function fern(x, y, s, c = 'l1') {
    let p = '';
    for (let i = 0; i < 9; i++) {
      const a = (-170 + i * 20 + R(-6, 6)) * Math.PI / 180, len = s * R(.7, 1), pts = [];
      for (let k = 0; k <= 14; k++) { const t = k / 14; pts.push([x + Math.cos(a) * len * t, y + Math.sin(a) * len * t * .85 + len * .55 * t * t]); }
      p += `<path d="${P(pts)}" class="gh-stem" stroke-width="${f(s * .012)}"/>`;
      for (let k = 1; k < 14; k++) {
        const [px, py] = pts[k], [qx, qy] = pts[k + 1], d = Math.atan2(qy - py, qx - px), ll = s * .13 * (1 - k / 16) + s * .02;
        for (const sd of [-1, 1]) p += `<path d="M${f(px)} ${f(py)} l${f(Math.cos(d + sd * 1.2) * ll)} ${f(Math.sin(d + sd * 1.2) * ll)}" class="gh-frond gh-s${c}" stroke-width="${f(s * .03)}"/>`;
      }
    }
    return p;
  }
  function bird(x, y, s) {
    let p = '';
    for (let i = 0; i < 5; i++) { const a = -90 + (i - 2) * 16 + R(-5, 5); p += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 0 L${f(s * .5)} 0" class="gh-stem" stroke-width="${f(s * .02)}"/><path transform="translate(${f(s * .5)} 0)" d="${leafPath(s * .55, s * .09)}" class="gh-l3"/></g>`; }
    for (let i = 0; i < 2; i++) {
      const fx = x + (i ? s * .18 : -s * .12), fy = y - s * (.75 + i * .12);
      p += `<path d="M${f(fx)} ${f(fy + s * .35)} L${f(fx)} ${f(fy)}" class="gh-stem" stroke-width="${f(s * .015)}"/>`;
      p += `<path d="M${f(fx - s * .12)} ${f(fy)} L${f(fx + s * .1)} ${f(fy - s * .01)} L${f(fx + s * .02)} ${f(fy + s * .04)}Z" class="gh-beak"/>`;
      p += `<path d="M${f(fx - s * .04)} ${f(fy)} L${f(fx - s * .1)} ${f(fy - s * .14)} L${f(fx)} ${f(fy - s * .02)} L${f(fx + s * .02)} ${f(fy - s * .16)} L${f(fx + s * .05)} ${f(fy - s * .01)}Z" class="gh-flower"/>`;
    }
    return p;
  }
  function bromeliad(x, y, s) {
    let p = '';
    for (let i = 0; i < 9; i++) { const a = -170 + i * 20 + R(-6, 6); p += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 ${f(-s * .05)} Q${f(s * .4)} ${f(-s * .08)} ${f(s * .55)} 0 Q${f(s * .4)} ${f(s * .08)} 0 ${f(s * .05)}Z" class="gh-${i % 2 ? 'l2' : 'l1'}"/></g>`; }
    p += `<path d="M${f(x - s * .06)} ${f(y)} L${f(x)} ${f(y - s * .35)} L${f(x + s * .06)} ${f(y)}Z" class="gh-flower"/>`;
    return p;
  }
  function hanging(x, y0, len, s) {
    const y = y0 + len;
    let p = `<path d="M${f(x)} ${f(y0)} L${f(x - s * .4)} ${f(y)} M${f(x)} ${f(y0)} L${f(x + s * .4)} ${f(y)}" class="gh-rope"/>`;
    p += `<path d="M${f(x - s * .45)} ${f(y)} L${f(x + s * .45)} ${f(y)} L${f(x + s * .32)} ${f(y + s * .4)} L${f(x - s * .32)} ${f(y + s * .4)}Z" class="gh-pot"/>`;
    for (let v = 0; v < 5; v++) {
      const vx0 = x + R(-s * .4, s * .4), vl = s * R(1.5, 3.5), pts = [];
      for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([vx0 + Math.sin(t * 5 + v) * s * .1, y + s * .2 + vl * t]); }
      p += `<path d="${P(pts)}" class="gh-stem" stroke-width="1.6"/>`;
      for (let k = 1; k <= 12; k += 1) { const [px, py] = pts[k]; p += `<ellipse cx="${f(px + (k % 2 ? 5 : -5))}" cy="${f(py)}" rx="${f(s * .1)}" ry="${f(s * .07)}" class="gh-${k % 3 ? 'l1' : 'l2'}"/>`; }
    }
    return p;
  }
  function cactus(x, y, s) {
    const w = s * .2;
    let p = `<rect x="${f(x - w / 2)}" y="${f(y - s)}" width="${f(w)}" height="${f(s)}" rx="${f(w / 2)}" class="gh-cactus"/>`;
    if (r() < .8) p += `<path d="M${f(x - w / 2)} ${f(y - s * .45)} H${f(x - w * 1.3)} V${f(y - s * .8)}" class="gh-arm" stroke-width="${f(w * .8)}"/>`;
    if (r() < .7) p += `<path d="M${f(x + w / 2)} ${f(y - s * .3)} H${f(x + w * 1.4)} V${f(y - s * .65)}" class="gh-arm" stroke-width="${f(w * .75)}"/>`;
    for (const dx of [-.2, 0, .2]) p += `<path d="M${f(x + dx * w)} ${f(y - s * .95)} V${f(y)}" class="gh-rib"/>`;
    if (r() < .5) p += `<circle cx="${f(x)}" cy="${f(y - s)}" r="${f(w * .3)}" class="gh-flower"/>`;
    return p;
  }
  function barrel(x, y, s) { let p = `<ellipse cx="${f(x)}" cy="${f(y - s * .4)}" rx="${f(s * .45)}" ry="${f(s * .42)}" class="gh-cactus"/>`; for (const k of [-.25, 0, .25]) p += `<path d="M${f(x + k * s)} ${f(y - s * .8)} Q${f(x + k * s * 1.5)} ${f(y - s * .4)} ${f(x + k * s)} ${f(y)}" class="gh-rib"/>`; return p + `<circle cx="${f(x)}" cy="${f(y - s * .82)}" r="${f(s * .08)}" class="gh-flower"/>`; }
  function pear(x, y, s) { let p = ''; const pads = [[0, -.35, 0], [-.25, -.75, -25], [.22, -.8, 20], [0, -1.15, 5]]; for (const [dx, dy, a] of pads) p += `<ellipse cx="${f(x + dx * s)}" cy="${f(y + dy * s)}" rx="${f(s * .18)}" ry="${f(s * .26)}" transform="rotate(${a} ${f(x + dx * s)} ${f(y + dy * s)})" class="gh-cactus"/>`; return p; }
  function agave(x, y, s) { let p = ''; for (let i = 0; i < 11; i++) { const a = -175 + i * 17 + R(-5, 5); p += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 ${f(-s * .06)} L${f(s * R(.5, .7))} 0 L0 ${f(s * .06)}Z" class="gh-${i % 2 ? 'agave' : 'cactus'}"/></g>`; } return p; }
  function pitcher(x, y, s) {
    let p = `<path d="M${f(x)} ${f(y)} Q${f(x - s * .1)} ${f(y - s * .4)} ${f(x + s * .05)} ${f(y - s * .55)}" class="gh-stem" stroke-width="2"/>`;
    const tx = x + s * .05, ty = y - s * .55;
    p += `<path d="M${f(tx)} ${f(ty)} C${f(tx - s * .22)} ${f(ty)} ${f(tx - s * .16)} ${f(ty - s * .3)} ${f(tx - s * .08)} ${f(ty - s * .55)} L${f(tx + s * .08)} ${f(ty - s * .55)} C${f(tx + s * .16)} ${f(ty - s * .3)} ${f(tx + s * .22)} ${f(ty)} ${f(tx)} ${f(ty)}Z" class="gh-pitcher"/><path d="M${f(tx - s * .06)} ${f(ty - s * .4)} Q${f(tx)} ${f(ty - s * .1)} ${f(tx - s * .02)} ${f(ty - s * .05)}" class="gh-vein" stroke-width="2"/>`;
    p += `<ellipse cx="${f(tx)}" cy="${f(ty - s * .55)}" rx="${f(s * .09)}" ry="${f(s * .03)}" class="gh-beak"/><path d="M${f(tx - s * .02)} ${f(ty - s * .58)} q${f(s * .14)} ${f(-s * .1)} ${f(s * .12)} ${f(-s * .02)}" class="gh-lid"/>`;
    return p;
  }
  function flytrap(x, y, s) {
    let p = '';
    for (let i = 0; i < 4; i++) {
      const a = -150 + i * 40 + R(-8, 8);
      p += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 0 L${f(s * .4)} 0" class="gh-stem" stroke-width="2"/>`;
      p += `<path d="M${f(s * .4)} 0 Q${f(s * .55)} ${f(-s * .2)} ${f(s * .7)} ${f(-s * .02)}Z" class="gh-trap"/><path d="M${f(s * .4)} 0 Q${f(s * .55)} ${f(s * .2)} ${f(s * .7)} ${f(s * .02)}Z" class="gh-trap"/>`;
      for (let k = 0; k < 5; k++) { const tx = s * (.45 + k * .05); p += `<path d="M${f(tx)} ${f(-s * .13)} l${f(s * .02)} ${f(-s * .05)} M${f(tx)} ${f(s * .13)} l${f(s * .02)} ${f(s * .05)}" class="gh-tooth"/>`; }
      p += '</g>';
    }
    return p;
  }
  function sundew(x, y, s) { let p = ''; for (let i = 0; i < 7; i++) { const a = (-150 + i * 20) * Math.PI / 180, ex = x + Math.cos(a) * s * .5, ey = y + Math.sin(a) * s * .6; p += `<path d="M${f(x)} ${f(y)} L${f(ex)} ${f(ey)}" class="gh-sundew"/>`; for (let k = 0; k < 4; k++) p += `<circle cx="${f(ex + R(-4, 4))}" cy="${f(ey + R(-4, 4))}" r="2.2" class="gh-dew"/>`; } return p; }
  function olive(x, y, s) { let p = `<path d="M${f(x)} ${f(y)} Q${f(x - s * .05)} ${f(y - s * .4)} ${f(x + s * .02)} ${f(y - s * .7)}" class="gh-trunk" stroke-width="${f(s * .06)}"/>`; for (let i = 0; i < 22; i++) { const cx = x + R(-s * .4, s * .4), cy = y - s * .75 + R(-s * .25, s * .2); p += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(s * .1)}" ry="${f(s * .035)}" transform="rotate(${f(R(-40, 40))} ${f(cx)} ${f(cy)})" class="gh-olive"/>`; } return p; }
  function lavender(x, y, s) { let p = ''; for (let i = 0; i < 9; i++) { const ex = x + R(-s * .3, s * .3), ey = y - s * R(.5, .8); p += `<path d="M${f(x)} ${f(y)} L${f(ex)} ${f(ey)}" class="gh-stem" stroke-width="1.4"/>`; for (let k = 0; k < 4; k++) p += `<circle cx="${f(ex)}" cy="${f(ey + k * 5)}" r="3" class="gh-lav"/>`; } return p; }
  function pot(x, y, s, cls = 'gh-pot') { return `<path d="M${f(x - s * .5)} ${f(y - s * .6)} L${f(x + s * .5)} ${f(y - s * .6)} L${f(x + s * .38)} ${f(y)} L${f(x - s * .38)} ${f(y)}Z" class="${cls}"/><rect x="${f(x - s * .56)}" y="${f(y - s * .68)}" width="${f(s * 1.12)}" height="${f(s * .14)}" rx="3" class="${cls}"/>`; }
  function orchid(x, y, s) { let p = `<path d="M${f(x)} ${f(y)} Q${f(x + s * .1)} ${f(y - s * .7)} ${f(x + s * .4)} ${f(y - s * .75)}" class="gh-stem" stroke-width="1.6"/>`; for (let k = 0; k < 4; k++) { const t = .45 + k * .17, fx = x + s * .4 * t * t + s * .05, fy = y - s * .75 * Math.sqrt(t); for (let q = 0; q < 5; q++) { const a = q * 72 * Math.PI / 180; p += `<ellipse cx="${f(fx + Math.cos(a) * 6)}" cy="${f(fy + Math.sin(a) * 6)}" rx="6" ry="4" transform="rotate(${q * 72} ${f(fx + Math.cos(a) * 6)} ${f(fy + Math.sin(a) * 6)})" class="gh-orchid"/>`; } } return p; }
  function reeds(x, y, s) { let p = ''; for (let i = 0; i < 9; i++) { const ex = x + R(-s * .25, s * .25); p += `<path d="M${f(x + R(-8, 8))} ${f(y)} Q${f(ex)} ${f(y - s * .6)} ${f(ex + R(-12, 12))} ${f(y - s * R(.7, 1))}" class="gh-frond gh-sl3" stroke-width="3"/>`; } return p; }
  function lily(x, y, s) { return `<path d="M${f(x)} ${f(y)} m${f(s)} 0 a${f(s)} ${f(s * .35)} 0 1 1 ${f(-s * .2)} ${f(-s * .25)} L${f(x)} ${f(y)}Z" class="gh-l1"/>` + (r() < .4 ? `<circle cx="${f(x + s * .3)}" cy="${f(y - s * .1)}" r="${f(s * .22)}" class="gh-lily"/>` : ''); }

  // ---------- species per theme ----------
  const T = L.theme;
  const big = { jungle: [monstera, banana, monstera, banana], desert: [cactus, pear, agave], carnivore: [pitcher, banana, fern], grotto: [fern, fern, monstera], med: [olive, agave, lavender] }[T];
  const mid = { jungle: [palm, fern, bird, bromeliad, monstera], desert: [cactus, barrel, pear, agave], carnivore: [pitcher, flytrap, sundew, fern], grotto: [fern, bromeliad, orchid], med: [olive, lavender, agave] }[T];

  // ---------- sky, glass and frame ----------
  g(`<rect width="${W}" height="${H}" class="gh-air"/>`);
  g(`<rect width="${W}" height="${f(vy + 40)}" fill="url(#ghsky)"/>`);
  const frame = [];
  if (L.roof === 'arch') {
    for (let k = 0; k < 7; k++) {
      const t = k / 7, rx = (W * .75) * (1 - t * .85), ry = (vy + 60) * (1 - t * .8), cy = vy - 10 + t * 10;
      frame.push(`<path d="M${f(vx - rx)} ${f(cy + 60)} A${f(rx)} ${f(ry)} 0 0 1 ${f(vx + rx)} ${f(cy + 60)}" class="gh-frame" stroke-width="${f(5 - t * 3.5)}"/>`);
    }
    for (let k = 1; k < 14; k++) { const a = Math.PI * k / 14; frame.push(`<path d="M${f(vx + Math.cos(a) * W * .12)} ${f(vy + 50 - Math.sin(a) * vy * .2)} L${f(vx + Math.cos(a) * W * .75)} ${f(vy + 60 - Math.sin(a) * (vy + 60))}" class="gh-frame" stroke-width="1.6"/>`); }
  } else {
    // gable / panes: rafters converge on the vanishing point
    const ridgeY = L.roof === 'panes' ? -40 : vy * .15;
    for (let k = -10; k <= 10; k++) { const x = vx + k * W * .09; frame.push(`<path d="M${f(vx + k * 18)} ${f(vy - 30)} L${f(x)} ${f(k ? Math.max(-20, ridgeY + Math.abs(k) * vy * .08) : -20)}" class="gh-frame" stroke-width="${k ? 1.6 : 3}"/>`); }
    for (let k = 1; k < 7; k++) { const t = Math.pow(k / 7, 1.6), y = vy - 30 - (vy + 10) * t, half = 40 + t * W * .9; frame.push(`<path d="M${f(vx - half)} ${f(y + (L.roof === 'gable' ? t * 120 : 0))} L${f(vx)} ${f(y)} L${f(vx + half)} ${f(y + (L.roof === 'gable' ? t * 120 : 0))}" class="gh-frame" stroke-width="${f(1 + t * 2)}"/>`); }
  }
  // far glass wall
  for (let k = -8; k <= 8; k++) frame.push(`<path d="M${f(vx + k * 28)} ${f(vy - 34)} V${f(vy + 14)}" class="gh-frame" stroke-width="1"/>`);
  frame.push(`<path d="M${f(vx - 240)} ${f(vy - 34)} H${f(vx + 240)} M${f(vx - 240)} ${f(vy - 10)} H${f(vx + 240)}" class="gh-frame" stroke-width="1"/>`);
  // side walls
  for (const side of [-1, 1]) for (let k = 0; k < 5; k++) { const x = vx + side * (260 + k * k * 46); frame.push(`<path d="M${f(x)} ${f(vy - 34 - k * k * 14)} V${f(vy + 20 + k * k * 30)}" class="gh-frame" stroke-width="${f(1 + k * .6)}"/>`); }
  g(`<g class="gh-glass">${frame.join('')}</g>`);

  // ---------- floor and path ----------
  const ground = { desert: 'gh-sand', med: 'gh-gravel' }[T] || 'gh-floor';
  g(`<path d="M0 ${f(vy + 10)} L${W} ${f(vy + 10)} L${W} ${H} L0 ${H}Z" class="${ground}"/>`);
  const pw = R(.22, .32) * W, bend = R(-120, 120);
  const pathD = `M${f(vx - 18)} ${f(vy + 12)} Q${f(vx + bend - pw * .3)} ${f(vy + (H - vy) * .55)} ${f(W * .5 - pw)} ${H} L${f(W * .5 + pw)} ${H} Q${f(vx + bend + pw * .3)} ${f(vy + (H - vy) * .55)} ${f(vx + 18)} ${f(vy + 12)}Z`;
  g(`<path d="${pathD}" class="${T === 'desert' ? 'gh-sandpath' : 'gh-path'}"/>`);
  if (T !== 'desert') {
    // stones get bigger towards the viewer
    let st = '';
    for (let k = 0; k < 26; k++) {
      const t = Math.pow((k + 1) / 27, 1.7), y = vy + 14 + (H - vy) * t, half = 18 + (pw - 18) * t, cx = vx + (W * .5 - vx) * t + bend * Math.sin(Math.PI * t) * .5;
      for (let q = 0; q < 3; q++) { const x = cx - half + (q + .5) * (2 * half / 3) + R(-8, 8) * t; const ww = half * .55, hh = 6 + 34 * t; st += `<rect x="${f(x - ww / 2)}" y="${f(y - hh / 2)}" width="${f(ww)}" height="${f(hh * .8)}" rx="${f(3 + 6 * t)}" class="gh-stone"/>`; }
    }
    g(`<g>${st}</g>`);
  }

  // ---------- low plants along both edges of the path ----------
  if (T !== 'desert') {
    let edge = '';
    const low = { jungle: [fern, bromeliad, fern], carnivore: [sundew, flytrap, fern], grotto: [fern, fern, orchid], med: [lavender, lavender, agave] }[T];
    for (let k = 0; k < 22; k++) {
      const t = Math.pow((k % 11 + 1) / 12, 1.4), side = k < 11 ? -1 : 1, y = vy + 20 + (H - vy) * t, half = 18 + (pw - 18) * t;
      const cx = vx + (W * .5 - vx) * t + bend * Math.sin(Math.PI * t) * .5;
      edge += pick(low)(cx + side * (half + 20 + 40 * t), y, 40 + 140 * t, -90);
    }
    g(`<g class="gh-mid">${edge}</g>`);
  }

  // ---------- far plants along the back wall ----------
  let far = '';
  const nFar = { jungle: 54, grotto: 44, carnivore: 40 }[T] || 30;
  for (let k = 0; k < nFar; k++) {
    const side = k % 2 ? 1 : -1, x = vx + side * R(40, 760), y = vy + R(0, 40), s = R(50, 110) * (1 + Math.abs(x - vx) / 900);
    far += pick(mid)(x, y, s, R(-140, -40));
  }
  g(`<g class="gh-far">${far}</g>`);

  // ---------- feature in the middle of the path ----------
  const fx = vx + bend * .45, fy = vy + (H - vy) * .42;
  if (L.feature === 'pond' || T === 'carnivore') {
    g(`<ellipse cx="${f(fx)}" cy="${f(fy + 30)}" rx="${f(pw * .95)}" ry="${f(pw * .22)}" class="gh-water"/>`);
    let pads = ''; for (let k = 0; k < 9; k++) pads += lily(fx + R(-pw * .8, pw * .8), fy + 30 + R(-pw * .15, pw * .15), R(14, 26));
    g(pads);
  } else if (L.feature === 'fountain') {
    g(`<ellipse cx="${f(fx)}" cy="${f(fy + 40)}" rx="${f(pw * .55)}" ry="${f(pw * .13)}" class="gh-stoneb"/><ellipse cx="${f(fx)}" cy="${f(fy + 34)}" rx="${f(pw * .48)}" ry="${f(pw * .1)}" class="gh-water"/>`);
    g(`<rect x="${f(fx - 9)}" y="${f(fy - 50)}" width="18" height="86" class="gh-stoneb"/><ellipse cx="${f(fx)}" cy="${f(fy - 50)}" rx="${f(pw * .22)}" ry="${f(pw * .05)}" class="gh-stoneb"/>`);
    let w = ''; for (const d of [-1, 1]) for (let k = 0; k < 3; k++) w += `<path d="M${f(fx + d * (8 + k * 10))} ${f(fy - 54)} q${f(d * (30 + k * 12))} ${f(-10)} ${f(d * (40 + k * 16))} ${f(80 - k * 6)}" class="gh-spray"/>`;
    g(w);
  } else if (L.feature === 'rocks') {
    let rk = ''; for (let k = 0; k < 6; k++) { const x = fx + R(-pw, pw), y = fy + R(0, 120), s = R(20, 50); rk += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s)}" ry="${f(s * .55)}" class="gh-rock"/>`; }
    g(rk);
  }

  // ---------- hanging baskets (jungle, grotto) ----------
  if (T === 'jungle' || T === 'grotto') {
    let hb = ''; const n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) { const side = k % 2 ? 1 : -1, x = vx + side * R(260, 650); hb += hanging(x, -10, R(80, 200), R(36, 56)); }
    g(`<g class="gh-mid">${hb}</g>`);
  }

  // ---------- tall palms reaching into the roof (jungle) ----------
  if (T === 'jungle' || T === 'med') {
    let tp = '';
    const n = T === 'jungle' ? 4 + Math.floor(r() * 3) : 2;
    for (let k = 0; k < n; k++) { const side = k % 2 ? 1 : -1; tp += T === 'med' ? olive(vx + side * R(320, 700), vy + R(40, 140), R(260, 360)) : palmTree(vx + side * R(260, 720), vy + R(30, 160), R(380, 560)); }
    g(`<g class="gh-mid">${tp}</g>`);
  }

  // ---------- middle plants on both sides ----------
  let md = '';
  const nMid = { jungle: 34, grotto: 28, carnivore: 26 }[T] || 18;
  for (let k = 0; k < nMid; k++) {
    const side = k % 2 ? 1 : -1, t = r(), y = vy + 60 + (H - vy) * .55 * t, x = W * .5 + side * (pw * .6 + R(120, 650) + t * 120), s = R(130, 230) * (.7 + t * .6);
    const fn = pick(mid);
    if (T === 'med' && r() < .4) md += pot(x, y + 10, s * .35);
    md += fn(x, y, s, side < 0 ? R(-120, -60) : R(-120, -60));
  }
  if (T === 'carnivore') for (let k = 0; k < 8; k++) md += sundew(vx + R(-500, 500), vy + R(60, 260), R(40, 80));
  g(`<g class="gh-mid">${md}</g>`);

  // ---------- big leaves in front, from the bottom corners and sides ----------
  let fg = '';
  for (const side of [-1, 1]) {
    const bx = side < 0 ? R(-40, 60) : W - R(-40, 60);
    for (let k = 0; k < (T === 'jungle' ? 9 : 6); k++) {
      const fn = pick(big), s = R(260, 440);
      const y = H - R(0, 380), x = bx + side * -R(0, 160);
      const a = side < 0 ? R(-80, -20) : R(-160, -100);
      if (fn === monstera || fn === banana) fg += fn(x, y, s, a, pick(['l2', 'l3', 'l4']));
      else fg += fn(x, y, s * .8, a);
    }
    if (T === 'jungle') fg += bird(side < 0 ? R(160, 320) : W - R(160, 320), H - R(20, 120), R(200, 280));
    if (T === 'carnivore') { fg += pitcher(side < 0 ? 200 : W - 200, H - 30, 300); fg += flytrap(side < 0 ? 380 : W - 380, H - 20, 160); }
    if (T === 'desert') fg += cactus(side < 0 ? R(140, 260) : W - R(140, 260), H - 10, R(380, 520));
  }
  g(`<g class="gh-front">${fg}</g>`);

  const sky = `<defs><linearGradient id="ghsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--gh-sky1)"/><stop offset="1" style="stop-color:var(--gh-sky2)"/></linearGradient></defs>`;
  return `<svg class="gh-scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${sky}${out.join('')}</svg>`;
}

// Pick a layout that differs from the last one, draw it behind the page.
export function mountGreenhouse(host, forced) {
  if (!host) return null;
  let last = -1; try { last = +localStorage.getItem('rfl-scene-v1'); } catch (_) {}
  let i = Number.isInteger(forced) ? forced : Math.floor(Math.random() * LAYOUTS.length);
  if (!Number.isInteger(forced) && i === last) i = (i + 1 + Math.floor(Math.random() * (LAYOUTS.length - 1))) % LAYOUTS.length;
  try { localStorage.setItem('rfl-scene-v1', String(i)); } catch (_) {}
  const L = LAYOUTS[i];
  document.documentElement.dataset.scene = L.theme;
  host.innerHTML = makeScene(L);
  host.dataset.layout = String(i);
  host.title = '';
  return { index: i, ...L };
}
export const LAYOUT_COUNT = LAYOUTS.length;
export const layoutName = (i) => LAYOUTS[i]?.name;
