// Renders the whole public page from content. Runs on the server, and in /admin for the live preview.
import { SHAPES } from './shapes.js';

// Change false to true to show the "Design by" credit at the bottom right of the page.
const SHOW_DESIGN_CREDIT = true;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ICONS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  ticket: '<path d="M4 7h16v3.5a1.8 1.8 0 000 3.500V17H4v-3a1.800 1.800 0 000-3.500zM14 7v10"/>',
  pen: '<path d="M4 20l1-4L16 5l3 3L8 19zM13 8l3 3"/>', pin: '<path d="M12 21s7-6.200 7-11.500A7 7 0 005 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
  phone: '<path d="M6 4h3l1.500 4.500L8.500 10a12 12 0 005.500 5.500l1.500-2L20 15v3a2 2 0 01-2 2A14 14 0 014 6a2 2 0 012-2z"/>',
  sound: '<path d="M5 9.500v5h3.500L13 18V6L8.500 9.500zM16.500 9a4 4 0 010 6"/>', mute: '<path d="M5 9.500v5h3.500L13 18V6L8.500 9.500zM16.500 9.500l4 5M20.500 9.500l-4 5"/>',
  save: '<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>',
  instagram: '<rect x="3.500" y="3.500" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="16.800" cy="7.200" r=".6"/>',
  facebook: '<path fill="currentColor" stroke="none" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/>',
  x: '<path fill="currentColor" stroke="none" transform="translate(2 2) scale(.83)" d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/>',
};
export const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

const smooth = (pts) => {
  let d = `M${pts[0]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, e] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
    d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map((n) => n.toFixed(1))}`;
  }
  return d;
};
const near = (pts, x, y) => {
  let m = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [[ax, ay], [bx, by]] = [pts[i], pts[i + 1]], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    m = Math.min(m, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return m;
};

function holeMap(n) {
  const s = SHAPES[n], lanes = [s.p, s.p2].filter(Boolean), w = s.tight ? 13 : 26;
  let seed = n * 7919, trees = '';
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spots = [];
  for (let i = 0; i < 210 && spots.length < 74; i++) {
    const x = 88 + rnd() * 196, y = 90 + rnd() * 272, d = Math.min(...lanes.map((l) => near(l, x, y)));
    if (d > w * .5 + 7 && d < 62 && !(s.s && near(s.s, x, y) < 8)) spots.push([x, y]);
  }
  if (s.i) for (let i = 0; i < 9; i++) spots.push([s.i[0] + (rnd() - .5) * s.i[2], s.i[1] + (i / 4 - 1) * s.i[3] * .85]);
  spots.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => { trees += `<use href="#t${i % 4 ? 1 : 2}" x="${x.toFixed(0)}" y="${y.toFixed(0)}"/>`; });
  const [tee, next] = s.p, end = s.p.at(-1), turn = Math.atan2(next[0] - tee[0], tee[1] - next[1]) * 57.3;
  const path = (c, wd) => lanes.map((l) => `<path d="${smooth(l)}" class="${c}" stroke-width="${wd}"/>`).join('');
  return `<svg class="map" viewBox="84 86 204 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${path('rough', w + 24)}${path('fair', w)}${s.s ? `<path d="${smooth(s.s)}" class="stream"/>` : ''}${s.r ? `<ellipse cx="${s.r[0]}" cy="${s.r[1]}" rx="8" ry="5" class="rock"/>` : ''}${trees}<rect x="-5" y="-8" width="10" height="16" rx="1.500" class="tee" transform="translate(${tee}) rotate(${turn.toFixed(0)})"/><use href="#bk" x="${end[0]}" y="${end[1]}"/><path d="${smooth(s.p)}" class="line"/></svg>`;
}

const pine = (h, blue) => `<svg${blue ? ` data-h="${h},${blue}" preserveAspectRatio="none"` : ''} viewBox="0 0 40 ${h}" height="${h}" width="40" aria-hidden="true"><path d="M17 ${h - 14}h6v14h-6z" class="trunk"/><path d="M20 0L31 ${h * .36}H26L35 ${h * .64}H29L40 ${h - 10}H0L11 ${h * .64}H5L14 ${h * .36}H9z"/></svg>`;
const treeline = Array.from({ length: 48 }, (_, i) => { const x = i * 31, h = 70 + (i * 53) % 78, y = 236 - h; return `M${x} ${y}l${h * .17} ${h * .4}h-${h * .06}l${h * .13} ${h * .35}h-${h * .07}L${x + h * .28} 260H${x - h * .28}L${x - h * .17} ${y + h * .75}h-${h * .07}l${h * .13}-${h * .35}h-${h * .06}z`; }).join('');
const ext = 'target="_blank" rel="noopener"';

export function render(c, { preview = false } = {}) {
  const { holes } = c.course, tel = 'tel:' + c.contact.phone.replace(/[^+\d]/g, '');
  const blueFeet = (h) => Math.round(h.blueMetres * 3.28084), sum = (f) => holes.reduce((a, h) => a + f(h), 0), big = (n) => n.toLocaleString('en-CA');
  // Holds both tees; the red/blue switch swaps the text.
  const both = (red, blue, tag = 'dd') => `<${tag} data-red="${red}" data-blue="${blue}">${red}</${tag}>`;
  const par = [sum((h) => h.par), sum((h) => h.bluePar)], feet = [big(sum((h) => h.feet)), big(sum(blueFeet))];
  const max = Math.max(...holes.map((h) => Math.max(h.feet, blueFeet(h)))), tall = (f) => Math.round(44 + (f / max) * 150);
  const mail = (subject) => `mailto:${esc(c.contact.email)}?subject=${encodeURIComponent(subject)}`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent('Belfast Disc Golf, ' + c.contact.address)}`;
  const nav = [['course', 'Course'], ['passes', 'Passes'], ['clubhouse', 'Clubhouse'], ['stay', 'Camping'], ['visit', 'Visit']];
  const events = c.events.items.filter((e) => e.title), photos = c.photos.items.filter((p) => p.src);
  const passes = c.passes.items.filter((p) => p.show && p.name), team = c.team.show ? c.team.items.filter((p) => p.name) : [];
  const priced = (kind) => passes.find((p) => p.kind === kind && p.price > 0), dayPass = priced('day'), yearPass = priced('year');
  const li = (a) => a.map((x) => `<li>${esc(x)}</li>`).join('');
  const ld = { '@context': 'https://schema.org', '@type': 'SportsActivityLocation', name: 'Belfast Disc Golf', description: c.hero.text, telephone: c.contact.phone, email: c.contact.email, url: 'https://www.belfastdiscgolf.com/', address: { '@type': 'PostalAddress', streetAddress: c.contact.address.split(',')[0], addressLocality: 'Belfast', addressRegion: 'PE', addressCountry: 'CA' }, geo: { '@type': 'GeoCoordinates', latitude: 46.04462, longitude: -62.83978 }, sameAs: [c.contact.facebook, c.contact.instagram, c.contact.udisc].filter(Boolean) };
  const data = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="en-CA"${preview ? ' class="preview"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Belfast Disc Golf | 18 holes in Belfast, Prince Edward Island</title>
<meta name="description" content="${esc(c.hero.text)}">
<meta name="theme-color" content="#12302f">
<meta property="og:title" content="Belfast Disc Golf">
<meta property="og:description" content="${esc(c.hero.text)}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://www.belfastdiscgolf.com/img/hero.webp">
<link rel="canonical" href="https://www.belfastdiscgolf.com/">
<link rel="icon" href="/img/icon.png">
<link rel="preload" href="/fonts/dela.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${data(ld)}</script>
</head>
<body id="top">
<a class="skip" href="#course">Skip to the course</a>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<g id="t1"><path d="M0-9L5 4H-5z" fill="#173f3a"/></g><g id="t2"><circle r="5.500" cy="-3" fill="#4f8f3d"/><circle r="3" cx="-1.500" cy="-4.500" fill="#6aa94e"/></g>
<g id="bk"><path d="M0 2V-17" stroke="#fff" stroke-width="2"/><path d="M-6-17H6M-7-7H7L5-3H-5z" stroke="#fff" stroke-width="2" fill="#ffc043"/><circle r="2.500" cy="3" fill="#f47b3e"/></g>
</defs></svg>

<header class="hero" data-season="fall">
  <div class="hero-sky"></div>
  <canvas id="scene" aria-hidden="true"></canvas>
  <div class="hero-shade"></div>
  <nav class="bar" aria-label="Main">
    <a class="brand" href="#top"><img src="/img/logo.webp" width="56" height="57" alt="Belfast Disc Golf"></a>
    <a class="status ${esc(c.status.state)}" href="#visit"><i></i>${esc(c.status.label)}</a>
    <div class="links" id="links">${nav.map(([id, l]) => `<a href="#${id}">${l}</a>`).join('')}<a href="${esc(c.contact.waiver)}" ${ext}>Waiver</a></div>
    <button class="round" id="menu" aria-expanded="false" aria-controls="links" aria-label="Menu">${icon('menu')}</button>
  </nav>
  ${c.status.note ? `<p class="notice ${esc(c.status.state)}" role="status">${esc(c.status.note)}</p>` : ''}
  <div class="hero-text">
    <h1><span class="sr">Belfast Disc Golf. </span>${esc(c.hero.title)}</h1>
    <p>${esc(c.hero.text)}</p>
    <div class="row"><a class="btn hot" href="#passes">Buy a pass</a><button class="btn glass" data-play="1" hidden>Throw hole 1</button></div>
    <fieldset class="seasons" hidden><legend class="sr">See the course in</legend>${['Summer', 'Fall', 'Winter'].map((s) => `<label><input type="radio" name="season" value="${s.toLowerCase()}"><span>${s}</span></label>`).join('')}</fieldset>
  </div>
</header>

<section class="game" id="game" role="dialog" aria-modal="true" aria-label="Throw the course" hidden>
  <div class="g-top"><div class="g-hole" id="g-hole"><b id="g-n"></b><div><strong id="g-name"></strong><span id="g-info"></span></div></div>
    <button class="round" id="g-sound" aria-label="Sound" aria-pressed="true">${icon('sound')}${icon('mute')}</button><button class="round" id="g-exit" aria-label="Leave the game">${icon('close')}</button></div>
  <p class="g-msg" id="g-msg" role="status"></p>
  <div class="g-tip" id="g-tip">Pull back anywhere, aim, let go</div>
  <div class="g-pad" id="g-pad">
    <fieldset class="seg"><legend class="sr">Flight</legend>${[['-1', 'Bend left'], ['0', 'Straight'], ['1', 'Bend right']].map(([v, l]) => `<label><input type="radio" name="curve" value="${v}"${v === '0' ? ' checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>
    <div class="g-row"><button class="round" id="g-left" aria-label="Aim left">${icon('left')}</button><button class="throw" id="g-throw"><i></i><span>Hold to throw</span></button><button class="round" id="g-right" aria-label="Aim right">${icon('right')}</button></div>
  </div>
  <div class="g-card" id="g-card" hidden><p id="g-term"></p><h2 id="g-score" tabindex="-1"></h2><p id="g-total"></p><div class="row"><button class="btn hot" id="g-next"></button><button class="btn line" id="g-again">Throw it again</button></div></div>
  <div class="g-round" id="g-round" hidden><h2 id="g-done" tabindex="-1"></h2>
    <canvas id="g-pic" role="img" width="1080" height="1350"></canvas>
    <div class="g-acts"><div class="g-share"><button class="btn ink" id="g-save">${icon('save')}Save<span class="sr"> picture</span></button><button class="round" id="g-ig" aria-label="Post to Instagram">${icon('instagram')}</button><button class="round" id="g-fb" aria-label="Post to Facebook">${icon('facebook')}</button><a class="round" id="g-x" aria-label="Post to X" ${ext}>${icon('x')}</a></div>
    <p class="g-cap" id="g-cap"></p><p class="g-note" id="g-note" role="status"></p>
    <div class="row"><a class="btn hot" id="g-pass" href="#passes">Buy a pass</a><button class="btn line" id="g-replay">Play again</button></div></div></div>
</section>

<main>
<section class="course" id="course">
  <div class="wrap head"><h2>${esc(c.course.title)}</h2><p>${esc(c.course.text)}</p>
    <dl class="facts"><div><dt>Holes</dt><dd>18</dd></div><div><dt>Par</dt>${both(...par)}</div><div><dt>Feet</dt>${both(...feet)}</div></dl>
    <fieldset class="tees"><legend>Play it from</legend>${[['red', 'Red tees'], ['blue', 'Blue tees']].map(([v, l], i) => `<label><input type="radio" name="tee" value="${v}"${i ? '' : ' checked'}><span><i></i>${l}</span></label>`).join('')}<p>Every hole has both. Blue is the hard one.</p></fieldset></div>
  <div class="forest" role="group" aria-label="Choose a hole">${holes.map((h, i) => `<button data-hole="${i + 1}"${i ? '' : ' aria-current="true"'} aria-label="Hole ${i + 1}, ${esc(h.name)}">${pine(tall(h.feet), tall(blueFeet(h)))}<b>${i + 1}</b></button>`).join('')}<button data-hole="19" aria-label="Hole 19, the clubhouse"><svg viewBox="0 0 40 74" width="40" height="74" class="can" aria-hidden="true"><path d="M9 4h22l3 7v53l-3 6H9l-3-6V11z"/><path d="M6 24h28v26H6z" class="lbl"/></svg><b>19</b></button></div>
  <div class="cards" id="cards" tabindex="0" aria-label="Holes">
  ${holes.map((h, i) => `<article class="sign" data-n="${i + 1}"><header><b>${i + 1}</b><h3>${esc(h.name)}</h3></header><dl><div><dt>Par</dt>${both(h.par, h.bluePar)}</div><div><dt>Metres</dt>${both(Math.round(h.feet * .3048), h.blueMetres)}</div><div><dt>Feet</dt>${both(h.feet, blueFeet(h))}</div></dl>${holeMap(i + 1)}<button class="btn hot" data-play="${i + 1}" hidden>Throw this hole</button></article>`).join('')}
  <article class="sign nineteen" data-n="19"><header><b>19</b><h3>One More Round</h3></header><dl><div><dt>Par</dt><dd>6</dd></div><div><dt>mL</dt><dd>355</dd></div></dl><div class="map glassy"><svg viewBox="0 0 40 74" class="can" aria-hidden="true"><path d="M9 4h22l3 7v53l-3 6H9l-3-6V11z"/><path d="M6 24h28v26H6z" class="lbl"/></svg></div><a class="btn hot" href="#clubhouse">See the clubhouse</a></article>
  </div>
  <div class="wrap"><details class="scorecard"><summary>Full scorecard, ${both('red tees', 'blue tees', 'span')}</summary><div class="scroll"><table><thead><tr><th scope="col">Hole</th><th scope="col">Name</th><th scope="col">Feet</th><th scope="col">Par</th><th scope="col">You</th></tr></thead><tbody>${holes.map((h, i) => `<tr><th scope="row">${i + 1}</th><td>${esc(h.name)}</td>${both(h.feet, blueFeet(h), 'td')}${both(h.par, h.bluePar, 'td')}<td data-you="${i + 1}"></td></tr>`).join('')}</tbody><tfoot><tr><th scope="row" colspan="2">Total</th>${both(...feet, 'td')}${both(...par, 'td')}<td data-you="total"></td></tr></tfoot></table></div></details>
  <p class="small">Fairway shapes, names and distances follow the course's tee signs. The hills and trees in the game are made up.</p></div>
</section>

${photos.length ? `<section class="photos" id="photos"><div class="wrap"><h2>${esc(c.photos.title)}</h2></div><div class="strip" tabindex="0" aria-label="Photos">${photos.map((p) => `<img src="${esc(p.src)}" alt="${esc(p.alt)}" loading="lazy">`).join('')}</div></section>` : ''}

${events.length ? `<section class="events" id="events"><div class="wrap"><h2>${esc(c.events.title)}</h2><ul>${events.map((e) => `<li><time>${esc(e.when)}</time><div><h3>${esc(e.title)}</h3><p>${esc(e.text)}</p></div>${e.link ? `<a class="btn ink" href="${esc(e.link)}" ${ext}>Sign up<span class="sr"> for ${esc(e.title)}</span></a>` : ''}</li>`).join('')}</ul></div></section>` : ''}

<section class="passes" id="passes"><div class="wrap">
  <h2>${esc(c.passes.title)}</h2>
  <div class="tickets">${passes.map((p) => `<article class="ticket ${esc(p.kind)}"${p === dayPass ? ' data-pass="day"' : p === yearPass ? ' data-pass="year"' : ''}><header><h3>${esc(p.name)}</h3>${p.price ? `<p class="price">$${big(p.price)}</p>` : '<p class="soon">Price coming soon</p>'}${p.term ? `<p>${esc(p.term)}</p>` : ''}</header><ul>${li(p.perks)}</ul><div>${p.link ? `<a class="btn hot" href="${esc(p.link)}" ${ext}>Buy online<span class="sr">: ${esc(p.name)}</span></a>` : `<p class="small">Not sold online yet.</p><a class="btn line" href="${mail(p.name)}">Email us<span class="sr"> about ${esc(p.name)}</span></a>`}</div></article>`).join('')}</div>
  ${dayPass && yearPass ? `<div class="calc" data-day="${dayPass.price}" data-year="${yearPass.price}"><label for="rounds">How many days a year will you play?</label><div class="calc-row"><input type="range" id="rounds" min="1" max="60" value="8"><output for="rounds" id="rounds-n">8</output></div><p id="verdict" aria-live="polite"></p></div>` : ''}
  <p class="small">${esc(c.passes.finePrint)}</p>
  <div class="group"><div><h3>${esc(c.passes.groupTitle)}</h3><p>${esc(c.passes.groupText)}</p></div><div class="row"><a class="btn ink" href="${mail('Group or tournament')}">Email about a group</a><a class="btn line" href="${tel}">Call</a></div></div>
</div></section>

<section class="know" id="know"><div class="wrap"><div class="know-head"><h2>${esc(c.know.title)}</h2><a class="btn hot" href="${esc(c.contact.waiver)}" ${ext}>Sign the waiver</a></div>
  <dl>${c.know.items.map((k) => `<div><dt>${esc(k.title)}</dt><dd>${esc(k.text)}</dd></div>`).join('')}</dl></div></section>

<section class="story" id="story" data-step="0"><div class="wrap"><h2>${esc(c.story.title)}</h2>
  <div class="grove" aria-hidden="true">${Array.from({ length: 15 }, (_, i) => `<span style="--i:${i};--lean:${[82, 76, 88, 71, 84, 79, 90, 74][i % 8]}deg" class="${i % 4 === 1 ? 'stands' : ''}">${pine(70 + (i * 37) % 80)}</span>`).join('')}<svg class="basket" viewBox="0 0 40 80" width="46" height="92"><path d="M20 78V4M7 8h26v6H7zM4 44h32l-5 12H9zM9 14l8 30M15 14l4 30M31 14l-8 30M25 14l-4 30"/></svg></div>
  <div class="years" role="tablist" aria-label="Years">${c.story.steps.map((s, i) => `<button role="tab" id="y${i}" aria-controls="yp${i}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${esc(s.year)}</button>`).join('')}</div>
  <div class="year-text">${c.story.steps.map((s, i) => `<div role="tabpanel" id="yp${i}" aria-labelledby="y${i}"${i ? ' class="off"' : ''}><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join('')}</div>
</div></section>

${team.length ? `<section class="team" id="team"><div class="wrap"><h2>${esc(c.team.title)}</h2>${c.team.text ? `<p>${esc(c.team.text)}</p>` : ''}</div><ul class="tags wrap">${team.map((p) => `<li><div class="face">${p.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy">` : `<span aria-hidden="true">${esc(p.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join(''))}</span>`}</div><h3>${esc(p.name)}</h3>${p.role ? `<p class="role">${esc(p.role)}</p>` : ''}${p.bio ? `<p>${esc(p.bio)}</p>` : ''}</li>`).join('')}</ul></section>` : ''}

<section class="club" id="clubhouse"><div class="wrap">
  ${c.clubhouse.image ? `<img src="${esc(c.clubhouse.image)}" alt="${esc(c.clubhouse.imageAlt)}" loading="lazy" width="690" height="556">` : ''}
  <div><h2>${esc(c.clubhouse.title)}</h2><p>${esc(c.clubhouse.text)}</p><p class="hours"><strong>${esc(c.contact.hours)}</strong> ${esc(c.contact.hoursNote)}</p><p class="small">${esc(c.clubhouse.finePrint)}</p></div>
</div></section>

<section class="reviews" id="reviews"><div class="wrap"><div class="score"><h2>${esc(c.reviews.title)}</h2><p class="big">${esc(c.reviews.rating)}<span> out of 5</span></p><p>${esc(c.reviews.ratingNote)}</p><ul>${li(c.reviews.ranks)}</ul></div>
  <div class="quotes">${c.reviews.items.map((q) => `<figure><blockquote>${esc(q.quote)}</blockquote><figcaption>@${esc(q.who)}<span>${esc(q.note)}</span></figcaption></figure>`).join('')}</div></div></section>

<section class="stay" id="stay"><svg class="ridge" viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path class="r1" d="${treeline}"/><path class="r2" d="M0 260v-60q360-50 720-10t720-10v80z"/><g class="camper"><path d="M640 150h150q22 0 28 22l8 34H640z"/><path d="M656 164h34v20h-34zM744 164h32q8 0 11 10l3 10h-46z" class="lit"/><path d="M704 164h26v42h-26z" class="door"/><path d="M640 190h184" class="stripe"/><circle cx="674" cy="208" r="13"/><circle cx="786" cy="208" r="13"/></g></svg>
  <div class="wrap"><div><h2>${esc(c.stay.title)}</h2><p>${esc(c.stay.text)}</p><div class="row">${c.stay.link ? `<a class="btn hot" href="${esc(c.stay.link)}" ${ext}>Check Harvest Hosts</a>` : ''}<a class="btn glass" href="${mail('Camping')}">Ask us directly</a></div></div>
  <div class="near"><h3>${esc(c.stay.nearbyTitle)}</h3><ul>${c.stay.nearby.map((p) => `<li><a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(p + ' PEI')}" ${ext}>${esc(p)}</a></li>`).join('')}</ul></div></div></section>
</main>

<footer class="visit" id="visit"><div class="wrap main"><div class="where"><h2>${esc(c.contact.title)}</h2><div class="info"><address>${esc(c.contact.address)}</address><p class="hours"><strong>${esc(c.contact.hours)}</strong> ${esc(c.contact.hoursNote)}</p></div><div class="row"><a class="btn hot" href="${esc(directions)}" ${ext}>Get directions</a><a class="btn glass" href="${tel}">Call ${esc(c.contact.phone)}</a></div></div>
  <div class="side"><img src="/img/logo.webp" alt="" width="300" height="305" loading="lazy"><ul class="foot-links"><li><a href="${mail('Hello')}"><span class="wide">${esc(c.contact.email)}</span><span class="narrow">Email</span></a></li>${[['Waiver', c.contact.waiver], ['UDisc', c.contact.udisc], ['Facebook', c.contact.facebook], ['Instagram', c.contact.instagram]].filter(([, u]) => u).map(([l, u]) => `<li><a href="${esc(u)}" ${ext}>${l}</a></li>`).join('')}</ul></div></div>
  <div class="wrap weather"><h3>The next 7 days at the course</h3><ol id="forecast" aria-busy="true">${'<li></li>'.repeat(7)}</ol><p class="small">Forecast data from <a href="https://www.met.no/en" ${ext}>MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/" ${ext}>CC BY 4.0</a></p></div>
  <div class="legal"><div class="wrap"><p>&copy; ${new Date().getFullYear()} Belfast Disc Golf</p>${SHOW_DESIGN_CREDIT ? '<p>Design by <a href="https://your-site.com" target="_blank" rel="noopener">Ankit Luthra</a></p>' : ''}</div></div></footer>

<nav class="dock" aria-label="Quick actions"><a href="#passes">${icon('ticket')}Passes</a><a href="${esc(c.contact.waiver)}" ${ext}>${icon('pen')}Waiver</a><a href="${esc(directions)}" ${ext}>${icon('pin')}Directions</a><a href="${tel}">${icon('phone')}Call</a></nav>
<script type="application/json" id="holes">${data(holes)}</script>
<script type="module" src="/site.js"></script>
</body>
</html>`;
}
