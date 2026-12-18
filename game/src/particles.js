// Ambient microscope motes drifting behind the table, plus burst effects.
const canvas = document.getElementById("particles");
const ctx = canvas.getContext("2d");
let motes = [];
let bursts = [];

function resize() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
}
addEventListener("resize", resize);
resize();

for (let i = 0; i < 90; i++) {
  motes.push({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    r: 1 + Math.random() * 3.2, vx: (Math.random() - 0.5) * 0.22,
    vy: -0.08 - Math.random() * 0.3, hue: [170, 45, 200, 130][i % 4],
    a: 0.12 + Math.random() * 0.4,
  });
}

export function burst(x, y, color = "#ffb648", n = 26) {
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 4.2;
    bursts.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1.2,
                  r: 1.6 + Math.random() * 3, life: 1, color });
  }
}

function frame() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const m of motes) {
    m.x += m.vx; m.y += m.vy;
    if (m.y < -8) { m.y = canvas.height + 8; m.x = Math.random() * canvas.width; }
    if (m.x < -8) m.x = canvas.width + 8;
    if (m.x > canvas.width + 8) m.x = -8;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${m.hue},85%,72%,${m.a})`;
    ctx.fill();
  }
  bursts = bursts.filter((p) => p.life > 0);
  for (const p of bursts) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.07; p.life -= 0.022;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
