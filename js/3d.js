(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.querySelector('.invite__content');
  const cv = document.body.appendChild(document.createElement('canvas'));
  cv.id = 'depth';
  cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d');
  let w, h, px = 0, py = 0;
  const size = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; };
  size(); addEventListener('resize', size);
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; // di HP, efek geser dimatikan agar lancar
    px = e.clientX / w - .5; py = e.clientY / h - .5;
    document.documentElement.style.setProperty('--px', px * 2);
    document.documentElement.style.setProperty('--py', py * 2);
    box.style.setProperty('--ry', px * 14 + 'deg');
    box.style.setProperty('--rx', -py * 10 + 'deg');
  });
  // kelopak dengan kedalaman (z): yang dekat lebih besar dan lebih cepat
  const petals = Array.from({ length: 7 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7, a: Math.random() * 6 }));
  let last = 0;
  (function draw(t = 0) {
    requestAnimationFrame(draw);
    if (document.hidden || t - last < 33) return; // cukup 30 fps
    last = t;
    g.clearRect(0, 0, w, h);
    for (const p of petals) {
      p.y += .0012 + p.z * .0024; p.a += .024;
      if (p.y > 1.05) { p.y = -.05; p.x = Math.random(); }
      g.save();
      g.translate(p.x * w + Math.sin(p.a) * 25 * p.z - px * 60 * p.z, p.y * h - py * 40 * p.z);
      g.rotate(p.a);
      g.scale(1, .35 + Math.abs(Math.cos(p.a * 1.7)) * .65); // efek berputar 3D
      g.globalAlpha = .25 + p.z * .45;
      g.fillStyle = p.z > .65 ? '#496e9a' : '#8faac8';
      g.beginPath();
      g.ellipse(0, 0, 4 + p.z * 5, 8 + p.z * 9, 0, 0, 7);
      g.fill(); g.restore();
    }
  })();
})();
