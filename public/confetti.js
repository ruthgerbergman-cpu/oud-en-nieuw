import { KLEUR } from './hulp.js';

// Twee kanonnen vanuit de onderhoeken, daarna dwarrelt alles naar beneden.
export function confetti(canvas, duur = 4200, rustig = false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = canvas.getContext('2d'), W = canvas.width = innerWidth, H = canvas.height = innerHeight, kleuren = [...KLEUR, '#ffffff'];
  const snippers = Array.from({ length: 320 }, (_, i) => {
    const links = i % 2, hoek = (links ? -1.05 : -2.09) + (Math.random() - .5) * .9, v = H * (.016 + Math.random() * .02);
    return { x: links ? -10 : W + 10, y: H * .92, vx: Math.cos(hoek) * v * 1.5, vy: Math.sin(hoek) * v, na: Math.random() * 350, r: Math.random() * 6.3, dr: (Math.random() - .5) * .35, b: H * (.018 + Math.random() * .02), k: kleuren[i % kleuren.length], w: Math.random() * 6.3 };
  });
  // Rustig beeld: de snippers hangen stil. Dat kan een draadloze verbinding naar de tv veel beter aan.
  if (rustig) {
    for (const s of snippers) {
      c.save(); c.translate(Math.random() * W, Math.random() * H * .8); c.rotate(s.r); c.fillStyle = s.k; c.fillRect(-s.b / 2, -s.b / 3, s.b, s.b * .66); c.restore();
    }
    return void setTimeout(() => canvas.remove(), 2500);
  }
  const begin = performance.now(); let vorige = begin;
  requestAnimationFrame(function stap(t) {
    if (!canvas.isConnected) return;
    const oud = t - begin, d = Math.min(2.5, Math.max(0, t - vorige) / 16.7); vorige = t;
    c.clearRect(0, 0, W, H);
    if (oud > duur) return canvas.remove();
    c.globalAlpha = Math.min(1, (duur - oud) / 700);
    for (const s of snippers) {
      if (oud < s.na) continue;
      s.vx *= .975 ** d; s.vy = Math.min(s.vy * .985 ** d + H * .00042 * d, H * .006); s.w += .09 * d;
      s.x += (s.vx + Math.sin(s.w) * H * .0012) * d; s.y += s.vy * d; s.r += s.dr * d;
      c.save(); c.translate(s.x, s.y); c.rotate(s.r); c.scale(1, Math.cos(s.w * 1.7)); c.fillStyle = s.k; c.fillRect(-s.b / 2, -s.b / 3, s.b, s.b * .66); c.restore();
    }
    requestAnimationFrame(stap);
  });
}
