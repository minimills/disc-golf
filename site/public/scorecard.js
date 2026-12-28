// Draws the finished round as a 1080x1350 picture: shown in the game, saved and shared from there.
const picture = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
export const toPar = (d) => d === 0 ? 'E' : d > 0 ? `+${d}` : `${d}`;

export async function drawScorecard(canvas, { pars, scores, tee, date }) {
  // The card still reads without its picture, logo or fonts, so a failed load is not fatal.
  const load = (p) => p.catch(() => null);
  const [scene, logo] = await Promise.all([picture('/img/hero-tall.webp'), picture('/img/logo.webp'), document.fonts.load('400 10px Dela'), document.fonts.load('600 10px Park'), document.fonts.load('800 10px Park')].map(load));
  canvas.width = 1080; canvas.height = 1350;
  const c = canvas.getContext('2d'), css = getComputedStyle(document.documentElement), color = (n) => css.getPropertyValue(`--${n}`).trim();
  const display = 'Dela,"Arial Black",sans-serif', body = 'Park,system-ui,sans-serif';
  const text = (s, x, y, font, fill, align = 'left') => { c.font = font; c.fillStyle = fill; c.textAlign = align; c.fillText(s, x, y); };
  const sum = (a) => a.reduce((t, v) => t + (v || 0), 0);
  const played = scores.filter(Boolean).length, total = sum(scores), diff = total - sum(pars.filter((_, i) => scores[i]));

  c.fillStyle = color('spruce'); c.fillRect(0, 0, 1080, 1350);
  if (scene) c.drawImage(scene, 0, 270, 800, 340, 0, 0, 1080, 459);
  if (logo) { c.fillStyle = color('white'); c.beginPath(); c.arc(930, 150, 108, 0, 7); c.fill(); c.drawImage(logo, 822, 40, 216, 220); }

  text(toPar(diff), 60, 640, `400 170px ${display}`, color('sun'));
  text(`${total} throws`, 1020, 560, `400 54px ${display}`, color('white'), 'right');
  text(`${tee === 'blue' ? 'Blue' : 'Red'} tees, ${played < 18 ? `${played} of 18 holes` : '18 holes'}`, 1020, 612, `600 36px ${body}`, color('white'), 'right');
  text(date, 1020, 658, `600 36px ${body}`, color('white'), 'right');

  const cell = 82, left = 176, last = 976; // hole columns, then the nine's total
  [0, 9].forEach((from, row) => {
    const y = 700 + row * 278, nine = scores.slice(from, from + 9);
    c.fillStyle = color('white'); c.fillRect(40, y, 1000, 258);
    c.fillStyle = color('teal'); c.fillRect(40, y, 1000, 70);
    const line = (label, values, end, base, font) => {
      text(label, 58, base, `800 32px ${body}`, color('spruce'));
      values.forEach((v, i) => text(v, left + i * cell, base, font, color('spruce'), 'center'));
      text(end, last, base, font, color('spruce'), 'center');
    };
    line('Hole', nine.map((_, i) => from + i + 1), row ? 'In' : 'Out', y + 47, `800 36px ${body}`);
    line('Par', pars.slice(from, from + 9), sum(pars.slice(from, from + 9)), y + 122, `600 38px ${body}`);
    // Usual scorecard marks: circle under par, square over par.
    nine.forEach((v, i) => {
      const d = v - pars[from + i], x = left + i * cell;
      if (!v || !d) return;
      c.beginPath(); if (d < 0) c.arc(x, y + 196, 36, 0, 7); else c.rect(x - 34, y + 162, 68, 68);
      if (d < 0) { c.fillStyle = color('sun'); c.fill(); } else { c.strokeStyle = color('dirt'); c.lineWidth = 4; c.stroke(); }
    });
    line('You', nine.map((v) => v || '-'), sum(nine) || '-', y + 211, `800 42px ${body}`);
  });
  text('@belfastdiscgolfpei', 40, 1312, `800 34px ${body}`, color('white'));
  text('#belfastdiscgolfpei', 1040, 1312, `800 34px ${body}`, color('white'), 'right');
  return new Promise((ok) => canvas.toBlob(ok, 'image/png'));
}
