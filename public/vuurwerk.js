import { KLEUR } from './hulp.js';
import { geluid } from './geluid.js';

export function vuurwerk(canvas) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const c = canvas.getContext('2d');
  let bezig = true, volgende = 0, vorige = performance.now(), pijlen = [], vonken = [];
  const maat = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  maat(); addEventListener('resize', maat);
  const H = () => canvas.height, W = () => canvas.width;
  requestAnimationFrame(function stap(t) {
    if (!bezig || !canvas.isConnected) { removeEventListener('resize', maat); return; }
    const d = Math.min(2.5, (t - vorige) / 16.7); vorige = t;
    if (t > volgende) { pijlen.push({ x: W() * (.12 + Math.random() * .76), y: H(), doel: H() * (.12 + Math.random() * .4), k: KLEUR[Math.random() * KLEUR.length | 0] }); volgende = t + 250 + Math.random() * 600; }
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = `rgba(0,0,0,${.12 * d})`; c.fillRect(0, 0, W(), H());
    c.globalCompositeOperation = 'source-over';
    pijlen = pijlen.filter(p => {
      p.y -= H() * .014 * d; c.fillStyle = p.k; c.fillRect(p.x - 2, p.y, 4, 14);
      if (p.y > p.doel) return true;
      geluid.knal();
      for (let i = 0; i < 80; i++) { const a = Math.random() * 6.283, v = H() * .009 * Math.sqrt(Math.random()); vonken.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, k: p.k }); }
      return false;
    });
    vonken = vonken.filter(v => {
      v.vx *= .97 ** d; v.vy = v.vy * .97 ** d + H() * .00006 * d; v.x += v.vx * d; v.y += v.vy * d; v.l -= .014 * d;
      if (v.l <= 0) return false;
      c.globalAlpha = v.l; c.fillStyle = v.k; const r = H() * .0045; c.fillRect(v.x - r / 2, v.y - r / 2, r, r); return true;
    });
    c.globalAlpha = 1; requestAnimationFrame(stap);
  });
  return () => { bezig = false; };
}
