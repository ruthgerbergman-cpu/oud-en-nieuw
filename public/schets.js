// Het tekenvel van Teken het!, voor de telefoon en de tv. Een lijn is [kleur, x, y, x, y, …] met x en y van 0 tot 1000.
export const KLEUREN = [['Zwart', '#0b1c29'], ['Rood', '#e3142d'], ['Blauw', '#1769d1'], ['Groen', '#1c9a4f'], ['Geel', '#f7b500'], ['Bruin', '#8a4b1f']];
export const GUM = 9;
const PAPIER = '#fffdf6', DIK = 15, GUM_DIK = 75;

export function schets(canvas) {
  const g = canvas.getContext('2d');
  let m = 1; // beeldpunten per eenheid
  const meet = () => {
    const b = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1));
    if (b && canvas.width !== b) canvas.width = canvas.height = b;
    m = canvas.width / 1000;
  };
  // Tekent een lijn vanaf het punt met nummer `vanaf`. Zo hoeft er bij elke beweging maar een klein stukje bij.
  function lijn(l, vanaf = 0) {
    const n = (l.length - 1) / 2, x = i => l[1 + 2 * i] * m, y = i => l[2 + 2 * i] * m, gum = l[0] === GUM;
    g.lineCap = g.lineJoin = 'round'; g.lineWidth = (gum ? GUM_DIK : DIK) * m;
    g.strokeStyle = g.fillStyle = gum ? PAPIER : KLEUREN[l[0]][1];
    if (n === 1) { g.beginPath(); g.arc(x(0), y(0), g.lineWidth / 2, 0, 7); return g.fill(); }
    g.beginPath();
    for (let i = Math.max(1, vanaf); i < n; i++) {
      // Vloeiend: van het midden van het vorige stukje, met een bocht langs het punt, naar het midden van dit stukje.
      if (i === 1) g.moveTo(x(0), y(0)); else { g.moveTo((x(i - 2) + x(i - 1)) / 2, (y(i - 2) + y(i - 1)) / 2); g.quadraticCurveTo(x(i - 1), y(i - 1), (x(i - 1) + x(i)) / 2, (y(i - 1) + y(i)) / 2); }
      if (i === 1 || i === n - 1) g.lineTo(x(i), y(i));
    }
    g.stroke();
  }
  return {
    lijn,
    alles(lijnen) { meet(); g.fillStyle = PAPIER; g.fillRect(0, 0, canvas.width, canvas.height); for (const l of lijnen) lijn(l); },
  };
}
