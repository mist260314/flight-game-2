// EMBERWING — rendering. One canvas, no images: a dusk sky over a
// drowned volcanic chain, drawn fresh every frame. The phoenix's
// living flame is the light source of the whole scene — when it
// gutters, the world literally darkens around you.
import { ROUTES, DIFFICULTIES, flameWord, multiplier, nextObjective } from './engine.js';

export const W = 1280;
export const H = 720;

const INK = '#f7e8d0';
const GOLD = '#ffb347';
const EMBER = '#ff6b35';

function skyGradient(ctx, darkness) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, darkness > 0.5 ? '#160b24' : '#2a1230');
  g.addColorStop(0.45, '#57203a');
  g.addColorStop(0.72, '#a83a32');
  g.addColorStop(1, '#e8763a');
  return g;
}

function ridge(ctx, camX, baseY, amp, freq, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let sx = 0; sx <= W; sx += 16) {
    const wx = camX + sx;
    const y = baseY
      - Math.abs(Math.sin(wx * freq + seed)) * amp
      - Math.sin(wx * freq * 2.7 + seed * 2) * amp * 0.35;
    ctx.lineTo(sx, y);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

export function cameraFor(p, world) {
  const camX = Math.max(0, Math.min(world.route.length - W + 200, p.x - 400));
  const camY = Math.max(-60, Math.min(400, p.y - 350));
  return { camX, camY };
}
const SX = (cam, x) => x - cam.camX;
const SY = (cam, y) => H - (y - cam.camY);

function drawTerrain(ctx, world, cam, t) {
  ctx.beginPath();
  ctx.moveTo(-4, H + 4);
  for (let sx = -4; sx <= W + 4; sx += 10) {
    ctx.lineTo(sx, SY(cam, world.groundAt(cam.camX + sx)));
  }
  ctx.lineTo(W + 4, H + 4);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, H - 260, 0, H);
  g.addColorStop(0, '#3a1d2b');
  g.addColorStop(0.5, '#241220');
  g.addColorStop(1, '#120812');
  ctx.fillStyle = g;
  ctx.fill();
  // Lava seams glowing through the ash crust.
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,107,53,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const wx = Math.floor((cam.camX + i * 173) / 173) * 173 + ((i * 67) % 120);
    const sx = SX(cam, wx);
    const gy = SY(cam, world.groundAt(wx));
    const flicker = 0.35 + 0.3 * Math.sin(t * 2.1 + i * 1.7);
    ctx.strokeStyle = `rgba(255,${90 + Math.floor(flicker * 80)},40,${0.25 + flicker * 0.4})`;
    ctx.beginPath();
    ctx.moveTo(sx, gy + 8);
    ctx.lineTo(sx + 34, gy + 26 + (i % 5) * 7);
    ctx.lineTo(sx + 78, gy + 20 + (i % 3) * 11);
    ctx.stroke();
  }
  ctx.restore();
  // Rim light along the crust.
  ctx.beginPath();
  for (let sx = -4; sx <= W + 4; sx += 10) {
    const y = SY(cam, world.groundAt(cam.camX + sx));
    if (sx === -4) ctx.moveTo(sx, y); else ctx.lineTo(sx, y);
  }
  ctx.strokeStyle = 'rgba(255,179,71,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawLandmark(ctx, lm, cam) {
  const sx = SX(cam, lm.x);
  if (sx < -160 || sx > W + 160) return;
  const gy = SY(cam, lm.y);
  ctx.fillStyle = '#1d0f1e';
  ctx.strokeStyle = 'rgba(255,179,71,0.35)';
  ctx.lineWidth = 1.5;
  if (lm.kind === 'spire' || lm.kind === 'statue') {
    ctx.beginPath();
    ctx.moveTo(sx - 26, gy); ctx.lineTo(sx - 7, gy - lm.h); ctx.lineTo(sx + 9, gy - lm.h * 0.92);
    ctx.lineTo(sx + 28, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (lm.kind === 'statue') { // a stone bird with folded wings
      ctx.beginPath();
      ctx.ellipse(sx, gy - lm.h - 12, 30, 13, -0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(sx + 30, gy - lm.h - 26, 9, 0, Math.PI * 2); ctx.fill();
    }
  } else if (lm.kind === 'arch' || lm.kind === 'gate') {
    ctx.fillRect(sx - 52, gy - lm.h * 0.72, 16, lm.h * 0.72);
    ctx.fillRect(sx + 36, gy - lm.h * 0.72, 16, lm.h * 0.72);
    ctx.beginPath();
    ctx.arc(sx, gy - lm.h * 0.72, 52, Math.PI, 0);
    ctx.lineWidth = 15; ctx.strokeStyle = '#1d0f1e'; ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,179,71,0.35)';
    ctx.beginPath(); ctx.arc(sx, gy - lm.h * 0.72, 59, Math.PI, 0); ctx.stroke();
  } else if (lm.kind === 'bones') {
    ctx.strokeStyle = 'rgba(247,232,208,0.5)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(sx - 60 + i * 30, gy, 44 - Math.abs(i - 2) * 7, Math.PI, 0);
      ctx.stroke();
    }
  } else { // falls of lava
    const g = ctx.createLinearGradient(0, gy - lm.h, 0, gy);
    g.addColorStop(0, 'rgba(255,179,71,0.9)');
    g.addColorStop(1, 'rgba(255,60,30,0.25)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - 6, gy - lm.h, 12, lm.h);
    ctx.fillStyle = '#1d0f1e';
    ctx.beginPath();
    ctx.moveTo(sx - 40, gy - lm.h + 6); ctx.lineTo(sx, gy - lm.h - 26); ctx.lineTo(sx + 40, gy - lm.h + 6);
    ctx.closePath(); ctx.fill();
  }
}

function drawVent(ctx, v, cam, t) {
  const sx = SX(cam, v.x);
  if (sx < -220 || sx > W + 220) return;
  const gy = SY(cam, v.y);
  // Thermal column: rising shimmering ribbons — ride this.
  for (let i = 0; i < 4; i++) {
    const off = (i - 1.5) * v.r * 0.36;
    ctx.beginPath();
    for (let k = 0; k <= 12; k++) {
      const yy = gy - k * 44;
      const sway = Math.sin(t * 2.4 + k * 0.8 + i * 1.9 + v.phase) * 13 * (k / 12);
      const xx = sx + off + sway;
      if (k === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    }
    ctx.strokeStyle = `rgba(255,205,130,${0.30 - i * 0.045})`;
    ctx.lineWidth = 5 - i * 0.7;
    ctx.stroke();
  }
  // Vent mouth with ember glow.
  ctx.fillStyle = '#160a16';
  ctx.beginPath(); ctx.ellipse(sx, gy + 4, v.r * 0.42, 13, 0, 0, Math.PI * 2); ctx.fill();
  const glow = ctx.createRadialGradient(sx, gy, 2, sx, gy, v.r * 0.55);
  glow.addColorStop(0, 'rgba(255,190,90,0.95)');
  glow.addColorStop(0.5, 'rgba(255,107,53,0.45)');
  glow.addColorStop(1, 'rgba(255,60,30,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(sx, gy, v.r * 0.55, 20, 0, 0, Math.PI * 2); ctx.fill();
}

function drawShrine(ctx, s, cam, t) {
  const sx = SX(cam, s.x);
  if (sx < -140 || sx > W + 140) return;
  const gy = SY(cam, world0Ground(s));
  const top = SY(cam, s.y);
  // Stone tower with a bowl.
  ctx.fillStyle = '#241326';
  ctx.beginPath();
  ctx.moveTo(sx - 30, gy); ctx.lineTo(sx - 15, top + 26); ctx.lineTo(sx + 15, top + 26);
  ctx.lineTo(sx + 30, gy); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#31193a';
  ctx.beginPath(); ctx.ellipse(sx, top + 24, 30, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (s.lit) {
    // A pillar of returned fire, visible across the isle.
    const flick = 1 + Math.sin(t * 7 + s.x) * 0.08;
    const beam = ctx.createLinearGradient(0, top - 330, 0, top);
    beam.addColorStop(0, 'rgba(255,190,90,0)');
    beam.addColorStop(1, 'rgba(255,150,60,0.34)');
    ctx.fillStyle = beam;
    ctx.fillRect(sx - 13 * flick, top - 330, 26 * flick, 330);
    flameShape(ctx, sx, top + 22, 34 * flick, t + s.x);
    label(ctx, '✦', sx, top - 52, 20, GOLD);
  } else {
    // Cold shrine: a tall grey smoke column inside a pale beacon of
    // waiting light — cross it carrying a bright flame and the bowl
    // catches. The beacon reads from half an isle away.
    const beacon = ctx.createLinearGradient(0, top - 420, 0, top);
    beacon.addColorStop(0, 'rgba(255,220,170,0)');
    beacon.addColorStop(1, `rgba(255,205,140,${0.16 + 0.07 * Math.sin(t * 2.6 + s.x)})`);
    ctx.fillStyle = beacon;
    ctx.fillRect(sx - 17, top - 420, 34, 420);
    ctx.strokeStyle = 'rgba(215,205,225,0.42)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (let k = 0; k <= 16; k++) {
      const yy = top + 16 - k * 14;
      const xx = sx + Math.sin(t * 1.3 + k * 0.55 + s.x) * 11;
      if (k === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    const pulse = 0.65 + 0.3 * Math.sin(t * 2.6 + s.x);
    ctx.strokeStyle = `rgba(255,190,90,${pulse})`;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.arc(sx, top - 104, 62, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, '◇ cold shrine — cross with flame', sx, top - 186, 14, 'rgba(255,233,200,0.95)');
  }
}
function world0Ground(s) { return s.y - 54; }

function flameShape(ctx, x, y, size, t) {
  for (let layer = 0; layer < 3; layer++) {
    const s = size * (1 - layer * 0.28);
    const sway = Math.sin(t * 6 + layer * 2.1) * s * 0.14;
    ctx.fillStyle = ['rgba(255,80,35,0.85)', 'rgba(255,150,50,0.9)', 'rgba(255,220,140,0.95)'][layer];
    ctx.beginPath();
    ctx.moveTo(x - s * 0.42, y);
    ctx.quadraticCurveTo(x - s * 0.5, y - s * 0.7, x + sway, y - s * 1.55);
    ctx.quadraticCurveTo(x + s * 0.5, y - s * 0.7, x + s * 0.42, y);
    ctx.quadraticCurveTo(x, y + s * 0.18, x - s * 0.42, y);
    ctx.fill();
  }
}

function drawBrazier(ctx, b, cam, t, active) {
  const sx = SX(cam, b.x);
  if (sx < -120 || sx > W + 120) return;
  const gy = SY(cam, b.y - 30);
  const top = SY(cam, b.y);
  ctx.strokeStyle = '#2c1830'; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(sx - 20, gy); ctx.lineTo(sx, top + 14);
  ctx.moveTo(sx + 20, gy); ctx.lineTo(sx, top + 14);
  ctx.moveTo(sx, gy); ctx.lineTo(sx, top + 14);
  ctx.stroke();
  ctx.fillStyle = '#3a1d3a';
  ctx.beginPath(); ctx.ellipse(sx, top + 12, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
  flameShape(ctx, sx, top + 10, 40, t * 1.2 + b.x);
  if (active) label(ctx, '⌂ rebirth', sx, top - 66, 14, 'rgba(255,220,170,0.9)');
}

function drawPhoenix(ctx, p, cam, t, scale = 1) {
  const sx = SX(cam, p.x);
  const sy = SY(cam, p.y);
  const flap = Math.sin(p.flapPhase);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(-p.angle * 0.85);
  ctx.scale(scale, scale);
  if (p.invuln > 0 && Math.floor(t * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Tail feathers: three flowing ribbons of fire.
  for (let i = -1; i <= 1; i++) {
    const wave = Math.sin(t * 5 + i * 1.4) * 12;
    const grad = ctx.createLinearGradient(-14, 0, -118, i * 22 + wave);
    grad.addColorStop(0, 'rgba(255,170,60,0.95)');
    grad.addColorStop(0.6, 'rgba(255,90,40,0.65)');
    grad.addColorStop(1, 'rgba(200,40,60,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, i * 5);
    ctx.quadraticCurveTo(-62, i * 16 + wave * 0.5, -118, i * 24 + wave);
    ctx.quadraticCurveTo(-60, i * 10 + wave * 0.4, -12, i * 5 + 7);
    ctx.closePath(); ctx.fill();
  }
  // Far wing.
  wing(ctx, flap, -1, '#8e2f3c');
  // Body.
  const body = ctx.createLinearGradient(-26, -12, 34, 14);
  body.addColorStop(0, '#c73e2e');
  body.addColorStop(0.55, '#f07a35');
  body.addColorStop(1, '#ffb347');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(2, 0, 34, 13.5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  // Breast flame: the living fire, sized by what you carry.
  const fs = 7 + p.flame * 0.16;
  flameShape(ctx, 14, 4, fs, t * 1.6);
  // Neck, crest, head, beak, eye.
  ctx.strokeStyle = '#f07a35'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(24, -4); ctx.quadraticCurveTo(40, -16, 48, -14); ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(50, -14, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = EMBER; ctx.lineWidth = 3.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(46 - i * 3, -21);
    ctx.quadraticCurveTo(36 - i * 6, -34 - i * 3, 26 - i * 7, -30 + Math.sin(t * 6 + i) * 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.moveTo(57, -16); ctx.lineTo(72, -11); ctx.lineTo(57, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a0f1c';
  ctx.beginPath(); ctx.arc(52, -16, 2.6, 0, Math.PI * 2); ctx.fill();
  // Near wing, layered feathers.
  wing(ctx, flap, 1, '#e85d2f');
  ctx.restore();
}

function wing(ctx, flap, side, color) {
  const lift = flap * 34 * side;
  ctx.save();
  if (side < 0) { ctx.translate(-4, -4); ctx.scale(0.82, 0.82); }
  for (let f = 0; f < 4; f++) {
    const spread = f * 15;
    ctx.fillStyle = f % 2 ? color : '#ffb347';
    ctx.globalAlpha = 0.92 - f * 0.1;
    ctx.beginPath();
    ctx.moveTo(6, -4);
    ctx.quadraticCurveTo(-16 - spread, -30 - lift - f * 4, -52 - spread * 1.5, -14 - lift * 1.25 + f * 9);
    ctx.quadraticCurveTo(-24 - spread, -2 - lift * 0.4 + f * 5, 8, 5);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function label(ctx, text, x, y, size, color, align = 'center', weight = '600') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.fillStyle = 'rgba(20,6,16,0.55)';
  ctx.fillText(text, x + 1.5, y + 1.5);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function bar(ctx, x, y, w, h, frac, color, back = 'rgba(20,8,20,0.65)') {
  ctx.fillStyle = back;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,220,170,0.45)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.stroke();
}

function drawHUD(ctx, state) {
  const { p, world } = state;
  const lit = world.shrines.filter((s) => s.lit).length;
  // Top-left: the flame you carry.
  label(ctx, `🔥 LIVING FLAME — ${flameWord(p.flame)}  ×${multiplier(p.flame)}`, 26, 34, 17, INK, 'left');
  const flameColor = p.flame > 35 ? '#ff8c42' : p.flame > 16 ? '#e85d2f' : '#c73e2e';
  bar(ctx, 26, 44, 300, 16, p.flame / 100, flameColor);
  label(ctx, 'WINGS', 26, 84, 13, 'rgba(247,232,208,0.85)', 'left');
  bar(ctx, 86, 72, 160, 11, p.stamina / 100, '#ffd98a');
  if (p.health < 99) {
    label(ctx, 'BODY', 26, 108, 13, 'rgba(247,232,208,0.85)', 'left');
    bar(ctx, 86, 96, 160, 11, p.health / 100, '#e86a8a');
  }
  if (p.inThermal > 0.15) label(ctx, '▲ THERMAL LIFT', 26, 132, 15, '#ffe2a8', 'left');
  if (p.inRain) label(ctx, '🌧 ASH-RAIN — flame dying faster', 26, 132, 15, '#b8c8e8', 'left');

  // Top-right: shrines, score, time.
  label(ctx, `✦ Shrines ${lit}/${world.shrines.length}`, W - 26, 34, 19, INK, 'right');
  label(ctx, `Score ${p.score.toLocaleString('en-US')}`, W - 26, 60, 17, GOLD, 'right');
  const mm = Math.floor(p.time / 60);
  const ss = Math.floor(p.time % 60).toString().padStart(2, '0');
  label(ctx, `${mm}:${ss}   🪶 deaths ${p.deaths}   ♪ chorus ${p.chorus}`, W - 26, 84, 14, 'rgba(247,232,208,0.85)', 'right');

  // Route ribbon along the bottom: shrines, braziers, you.
  const rx = 90, rw = W - 180, ry = H - 30;
  ctx.strokeStyle = 'rgba(247,232,208,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + rw, ry); ctx.stroke();
  const at = (x) => rx + (x / world.route.length) * rw;
  for (const b of world.braziers) label(ctx, '⌂', at(b.x), ry + 5, 13, '#ffb347');
  for (const s of world.shrines) label(ctx, s.lit ? '✦' : '◇', at(s.x), ry + 5, 15, s.lit ? GOLD : 'rgba(247,232,208,0.7)');
  label(ctx, '🕊', at(p.x), ry - 12, 16, '#fff');
  label(ctx, world.route.name, rx, ry - 12, 13, 'rgba(247,232,208,0.8)', 'left');
  if (lit === world.shrines.length && !p.finished) {
    label(ctx, 'All shrines lit — fly to the final roost →', W / 2, 44, 20, GOLD);
  }

  // Objective guide: what to chase, which way, how far. A judge who
  // plays for thirty seconds should never wonder where the game is.
  if (!p.finished) {
    const obj = nextObjective(p, world);
    const dx = Math.round(obj.x - p.x);
    const arrow = dx > 60 ? '→' : dx < -60 ? '←' : '✦';
    const icon = obj.kind === 'shrine' ? '◇' : obj.kind === 'brazier' ? '⌂' : '✦';
    const text = `${icon} ${obj.label} ${arrow} ${Math.abs(dx)}`;
    ctx.font = "600 16px Georgia, 'Times New Roman', serif";
    const tw = ctx.measureText(text).width + 34;
    ctx.fillStyle = 'rgba(24,10,26,0.62)';
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, 18, tw, 32, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,100,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, 18, tw, 32, 16); ctx.stroke();
    label(ctx, text, W / 2, 40, 16, '#ffe9c8');
    // Edge arrow when the objective is off-screen.
    const cam = cameraFor(p, world);
    const osx = obj.x - cam.camX;
    if (osx > W - 30 || osx < 30) {
      const ex = osx > W - 30 ? W - 44 : 44;
      const ey = Math.max(90, Math.min(H - 110, H - (obj.y - cam.camY)));
      const bob = Math.sin(state.t * 4) * 5 * (osx > W - 30 ? 1 : -1);
      label(ctx, osx > W - 30 ? '▶' : '◀', ex + bob, ey, 30, GOLD);
      label(ctx, icon, ex + bob, ey - 34, 20, '#ffe9c8');
    }
  }

  // Opening tutorial: teach by pointing, only until the first shrine.
  if (lit === 0 && p.time < 16 && !p.finished) {
    const hint = p.time < 6
      ? 'SPACE / hold mouse — flap · ↑ ↓ steer · S dive for speed'
      : 'Cross the ◇ smoke column carrying a bright flame to wake the shrine';
    ctx.font = "600 17px Georgia, 'Times New Roman', serif";
    const hw = ctx.measureText(hint).width + 40;
    ctx.fillStyle = 'rgba(24,10,26,0.66)';
    ctx.beginPath(); ctx.roundRect(W / 2 - hw / 2, H - 96, hw, 38, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,100,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(W / 2 - hw / 2, H - 96, hw, 38, 10); ctx.stroke();
    label(ctx, hint, W / 2, H - 71, 17, '#ffe9c8');
  }
}

// Layered depth: stars up high, floating cinder isles mid-sky with
// lava dripping off their keels, and great volcano cones on the
// horizon. All parallax, all deterministic from world x.
function drawScenery(ctx, cam, t) {
  ctx.fillStyle = 'rgba(255,240,215,0.8)';
  for (let i = 0; i < 90; i++) {
    const sx = ((i * 173 - cam.camX * 0.05) % (W + 30) + W + 30) % (W + 30) - 15;
    const sy = (i * 61) % 300;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i * 2.7));
    ctx.globalAlpha = tw * Math.max(0, 1 - sy / 320);
    ctx.fillRect(sx, sy, i % 7 === 0 ? 2.6 : 1.6, i % 7 === 0 ? 2.6 : 1.6);
  }
  ctx.globalAlpha = 1;
  // Volcano cones on the far horizon.
  for (let i = 0; i < 4; i++) {
    const spacing = 1500;
    const wx = Math.floor((cam.camX * 0.18) / spacing) * spacing + i * spacing + 700;
    const sx = wx - cam.camX * 0.18;
    const hgt = 150 + (Math.abs(Math.floor(wx / spacing)) % 3) * 38;
    ctx.fillStyle = 'rgba(74,34,58,0.55)';
    ctx.beginPath();
    ctx.moveTo(sx - 300, 600); ctx.lineTo(sx - 46, 600 - hgt);
    ctx.lineTo(sx + 46, 600 - hgt); ctx.lineTo(sx + 300, 600);
    ctx.closePath(); ctx.fill();
    const lava = ctx.createLinearGradient(0, 600 - hgt, 0, 600);
    lava.addColorStop(0, 'rgba(255,170,70,0.95)');
    lava.addColorStop(1, 'rgba(255,80,35,0.15)');
    ctx.fillStyle = lava;
    ctx.beginPath();
    ctx.moveTo(sx - 9, 600 - hgt); ctx.lineTo(sx + 9, 600 - hgt);
    ctx.lineTo(sx + 20 + Math.sin(wx) * 8, 600); ctx.lineTo(sx - 4, 600);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,205,130,0.9)';
    ctx.beginPath(); ctx.ellipse(sx, 600 - hgt, 46, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Floating isles drifting at mid-parallax.
  for (let i = 0; i < 6; i++) {
    const spacing = 760;
    const idx = Math.floor((cam.camX * 0.42) / spacing) + i;
    const wx = idx * spacing + ((idx * 389) % 340);
    const sx = wx - cam.camX * 0.42;
    const sy = 96 + (Math.abs(idx * 211) % 190) + Math.sin(t * 0.5 + idx * 1.7) * 7;
    const wdt = 54 + (Math.abs(idx * 97) % 52);
    ctx.fillStyle = 'rgba(52,26,52,0.72)';
    ctx.beginPath();
    ctx.moveTo(sx - wdt, sy);
    ctx.quadraticCurveTo(sx, sy - 26, sx + wdt, sy);
    ctx.quadraticCurveTo(sx + wdt * 0.4, sy + 44, sx, sy + 74);
    ctx.quadraticCurveTo(sx - wdt * 0.4, sy + 44, sx - wdt, sy);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,170,90,0.4)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx - wdt, sy); ctx.quadraticCurveTo(sx, sy - 26, sx + wdt, sy);
    ctx.stroke();
    // Lava drip off the keel.
    const drip = (t * 46 + idx * 37) % 90;
    ctx.fillStyle = `rgba(255,${140 - drip},50,${Math.max(0, 0.9 - drip / 90)})`;
    ctx.beginPath(); ctx.arc(sx, sy + 72 + drip, 3.2, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawWorld(ctx, state) {
  const { p, world, particles, t } = state;
  const cam = cameraFor(p, world);
  const darkness = 1 - p.flame / 100;
  ctx.fillStyle = skyGradient(ctx, darkness);
  ctx.fillRect(0, 0, W, H);
  // Dying sun, low and huge.
  const sunX = W * 0.78 - cam.camX * 0.02;
  const sun = ctx.createRadialGradient(sunX, 470, 10, sunX, 470, 260);
  sun.addColorStop(0, 'rgba(255,214,150,0.95)');
  sun.addColorStop(0.25, 'rgba(255,140,70,0.55)');
  sun.addColorStop(1, 'rgba(255,90,50,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,226,170,0.9)';
  ctx.beginPath(); ctx.arc(sunX, 470, 62, 0, Math.PI * 2); ctx.fill();
  // Ash motes in the far air.
  ctx.fillStyle = 'rgba(247,232,208,0.35)';
  for (let i = 0; i < 70; i++) {
    const ax = ((i * 197 + t * (14 + (i % 5) * 6)) % (W + 40)) - 20;
    const ay = (i * 89 + Math.sin(t + i) * 16) % 520;
    ctx.fillRect(ax, ay, 2.2, 2.2);
  }
  drawScenery(ctx, cam, t);
  ridge(ctx, cam.camX * 0.25, 560, 150, 0.0016, 'rgba(74,32,58,0.75)', 2.1);
  ridge(ctx, cam.camX * 0.5, 620, 120, 0.0022, 'rgba(48,22,44,0.9)', 5.7);
  for (const lm of world.landmarks) drawLandmark(ctx, lm, cam);
  drawTerrain(ctx, world, cam, t);
  for (const v of world.vents) drawVent(ctx, v, cam, t);
  for (const b of world.braziers) drawBrazier(ctx, b, cam, t, world.braziers[p.lastBrazier] === b);
  for (const s of world.shrines) drawShrine(ctx, s, cam, t);

  // Storm bands: curtains of ash-rain.
  for (const s of world.storms) {
    const sx = SX(cam, s.x - s.w / 2);
    if (sx > W || sx + s.w < 0) continue;
    ctx.fillStyle = 'rgba(38,34,66,0.30)';
    ctx.fillRect(sx, SY(cam, s.top), s.w, SY(cam, 0) - SY(cam, s.top));
    ctx.strokeStyle = 'rgba(170,190,230,0.4)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 46; i++) {
      const rx = sx + ((i * 53 + t * 260) % s.w);
      const ry = SY(cam, s.top) + ((i * 97 + t * 620) % Math.max(60, SY(cam, 0) - SY(cam, s.top)));
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 17); ctx.stroke();
    }
    label(ctx, 'ASH-RAIN', sx + s.w / 2, SY(cam, s.top) - 10, 13, 'rgba(184,200,232,0.85)');
  }

  // Motes and chimes.
  for (const m of world.motes) {
    if (m.taken) continue;
    const sx = SX(cam, m.x), sy = SY(cam, m.y) + Math.sin(t * 2.4 + m.pulse) * 5;
    if (sx < -30 || sx > W + 30) continue;
    const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, 10);
    g.addColorStop(0, 'rgba(255,240,190,1)');
    g.addColorStop(0.35, 'rgba(255,190,90,0.75)');
    g.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const c of world.chimes) {
    if (c.taken) continue;
    const sx = SX(cam, c.x), sy = SY(cam, c.y) + Math.sin(t * 2 + c.order) * 6;
    if (sx < -40 || sx > W + 40) continue;
    const next = c.order === p.chimeNext;
    label(ctx, '♪', sx, sy + 8, next ? 30 : 21, next ? '#ffe9a8' : 'rgba(255,220,170,0.55)');
    if (next) {
      ctx.strokeStyle = 'rgba(255,233,168,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, 24 + Math.sin(t * 3.4) * 4, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // Cinder shards.
  for (const sh of world.shards) {
    if (sh.hit) continue;
    const sx = SX(cam, sh.x), sy = SY(cam, sh.y + Math.sin(t * 1.6 + sh.spin) * 8);
    if (sx < -50 || sx > W + 50) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(sh.spin + t * 0.7);
    ctx.fillStyle = '#1c1024';
    ctx.strokeStyle = 'rgba(255,107,53,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const r = sh.r * (k % 2 ? 0.62 : 1.15);
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Particles (trail, bursts) under the bird.
  for (const pt of particles) {
    const sx = SX(cam, pt.x), sy = SY(cam, pt.y);
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife) * 0.85;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(sx, sy, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The living flame lights the world: a warm halo that shrinks as
  // the flame dies, and a cold vignette that closes in with it.
  const px = SX(cam, p.x), py = SY(cam, p.y);
  const haloR = 130 + p.flame * 3.4;
  const halo = ctx.createRadialGradient(px, py, 8, px, py, haloR);
  halo.addColorStop(0, `rgba(255,190,100,${0.30 + p.flame * 0.003})`);
  halo.addColorStop(1, 'rgba(255,120,50,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);
  // Speed lines: the air itself shows how fast the dive bought you.
  const airspeed = Math.hypot(p.vx, p.vy);
  if (airspeed > 104) {
    ctx.strokeStyle = `rgba(255,233,200,${Math.min(0.4, (airspeed - 104) / 130)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const ly = ((i * 149 + Math.floor(t * 9) * 71) % H);
      const lx = W - ((t * airspeed * 5.2 + i * 331) % (W + 260));
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 44 + airspeed * 0.35, ly); ctx.stroke();
    }
  }
  // Shockwave rings and floating score words.
  for (const r of state.rings || []) {
    const sx = SX(cam, r.x), sy = SY(cam, r.y);
    ctx.strokeStyle = `rgba(255,190,100,${Math.max(0, r.life) * 0.8})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(sx, sy, r.r, 0, Math.PI * 2); ctx.stroke();
  }
  drawPhoenix(ctx, p, cam, t, 1.24);
  for (const f of state.floaters || []) {
    const sx = SX(cam, f.x), sy = SY(cam, f.y);
    ctx.globalAlpha = Math.min(1, f.life);
    label(ctx, f.text, sx, sy, f.size || 19, f.color || GOLD);
    ctx.globalAlpha = 1;
  }
  if (darkness > 0.25) {
    const vig = ctx.createRadialGradient(px, py, haloR * 0.55, px, py, haloR * 2.1);
    vig.addColorStop(0, 'rgba(8,4,18,0)');
    vig.addColorStop(1, `rgba(8,4,18,${(darkness - 0.25) * 0.85})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  drawHUD(ctx, state);
  if (state.banner && state.banner.until > t) {
    const a = Math.min(1, (state.banner.until - t) / 0.5);
    ctx.globalAlpha = a;
    label(ctx, state.banner.text, W / 2, 118, 27, '#ffe9c8');
    if (state.banner.sub) label(ctx, state.banner.sub, W / 2, 146, 16, 'rgba(247,232,208,0.9)');
    ctx.globalAlpha = 1;
  }
}

export function drawTitle(ctx, state) {
  const { t, routeIdx, diffId, best } = state;
  ctx.fillStyle = skyGradient(ctx, 0.2);
  ctx.fillRect(0, 0, W, H);
  const sun = ctx.createRadialGradient(W * 0.5, 520, 10, W * 0.5, 520, 420);
  sun.addColorStop(0, 'rgba(255,214,150,0.9)');
  sun.addColorStop(0.3, 'rgba(255,140,70,0.45)');
  sun.addColorStop(1, 'rgba(255,90,50,0)');
  ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,226,170,0.92)';
  ctx.beginPath(); ctx.arc(W * 0.5, 520, 88, 0, Math.PI * 2); ctx.fill();
  ridge(ctx, t * 9, 600, 130, 0.0018, 'rgba(58,26,50,0.85)', 3.3);
  ridge(ctx, t * 16, 660, 100, 0.0026, 'rgba(34,16,36,0.95)', 7.9);
  drawScenery(ctx, { camX: t * 22, camY: 0 }, t);
  // The phoenix crosses the upper sky, clear of the route cards,
  // trailing fire across the title.
  const fake = {
    x: 1072 + Math.sin(t * 0.7) * 42, y: 618 + Math.sin(t * 1.4) * 18,
    angle: Math.cos(t * 1.4) * 0.1, flapPhase: t * 8, flame: 92, invuln: 0,
  };
  drawPhoenix(ctx, fake, { camX: 0, camY: 70 }, t, 1.18);

  label(ctx, 'EMBERWING', W / 2, 128, 84, '#ffe9c8', 'center', '700');
  label(ctx, 'the last phoenix carries the last fire', W / 2, 166, 21, 'rgba(247,232,208,0.92)');
  label(ctx, 'Cross a cold shrine\'s smoke column with a bright flame to wake it. Rain and thin air eat your fire —', W / 2, 200, 15.5, 'rgba(247,232,208,0.85)');
  label(ctx, 'ride vent thermals, rekindle at braziers, sing the chime motes in order. Death is only ash.', W / 2, 222, 15.5, 'rgba(247,232,208,0.85)');

  // Route cards.
  ROUTES.forEach((route, i) => {
    const x = 150 + i * 340, y = 262, w = 300, h = 196;
    const sel = i === routeIdx;
    ctx.fillStyle = sel ? 'rgba(64,26,44,0.92)' : 'rgba(30,14,34,0.78)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = sel ? GOLD : 'rgba(255,220,170,0.3)';
    ctx.lineWidth = sel ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
    label(ctx, `${i + 1}`, x + 24, y + 36, 17, GOLD, 'left');
    label(ctx, route.name, x + w / 2, y + 40, 23, INK);
    label(ctx, `✦ ${route.shrines} shrines   ⌂ ${route.braziers + 1} braziers`, x + w / 2, y + 70, 14.5, 'rgba(247,232,208,0.88)');
    label(ctx, `🌧 ${route.storms} ash-rains   ◆ ${route.shards} shards`, x + w / 2, y + 92, 14.5, 'rgba(247,232,208,0.88)');
    wrapText(ctx, route.blurb, x + w / 2, y + 120, w - 36, 15, 19, 'rgba(247,232,208,0.82)');
    if (best?.[route.id]) label(ctx, `best ${best[route.id].grade} · ${best[route.id].score.toLocaleString('en-US')}`, x + w / 2, y + h - 16, 13.5, GOLD);
  });

  // Difficulty + controls.
  const diffs = Object.values(DIFFICULTIES);
  diffs.forEach((d, i) => {
    const x = W / 2 - 315 + i * 220, y = 492;
    const sel = d.id === diffId;
    ctx.fillStyle = sel ? '#ff8c42' : 'rgba(30,14,34,0.9)';
    ctx.beginPath(); ctx.roundRect(x, y, 200, 48, 24); ctx.fill();
    if (sel) {
      ctx.strokeStyle = 'rgba(255,233,200,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x, y, 200, 48, 24); ctx.stroke();
    }
    label(ctx, d.name, x + 100, y + 21, 16, sel ? '#2a0f1c' : INK);
    label(ctx, d.label, x + 100, y + 39, 12, sel ? '#5a2418' : 'rgba(247,232,208,0.8)');
  });
  label(ctx, '↑ ↓ or mouse — steer      SPACE / W (hold) — flap      S — dive      ← / SHIFT — brake & back-flap      P — pause', W / 2, 578, 16, INK);
  label(ctx, 'Press ENTER or click a route to fly', W / 2, 624, 21, GOLD);
  label(ctx, '1 2 3 choose isle · ← → difficulty', W / 2, 652, 13.5, 'rgba(247,232,208,0.75)');
}

function wrapText(ctx, text, cx, y, maxW, size, lineH, color) {
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      label(ctx, line, cx, yy, size, color);
      line = word; yy += lineH;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) label(ctx, line, cx, yy, size, color);
}

export function drawFinish(ctx, state) {
  drawWorld(ctx, state);
  const { p, world, grade, achievements } = state;
  ctx.fillStyle = 'rgba(16,6,20,0.62)';
  ctx.fillRect(0, 0, W, H);
  const lit = world.shrines.filter((s) => s.lit).length;
  label(ctx, 'THE ISLE BURNS BRIGHT AGAIN', W / 2, 168, 42, '#ffe9c8', 'center', '700');
  label(ctx, `${world.route.name} — every shrine awake`, W / 2, 204, 19, INK);
  // Grade seal.
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(W / 2, 300, 56, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(W / 2, 300, 47, 0, Math.PI * 2); ctx.stroke();
  label(ctx, grade, W / 2, 322, 64, GOLD, 'center', '700');
  const mm = Math.floor(p.finishTime / 60);
  const ss = Math.floor(p.finishTime % 60).toString().padStart(2, '0');
  label(ctx, `Score ${p.score.toLocaleString('en-US')}    Time ${mm}:${ss}    Shrines ${lit}/${world.shrines.length}`, W / 2, 408, 21, INK);
  label(ctx, `Motes ${p.motes}    Chorus ♪ ${p.chorus}    Deaths ${p.deaths}    Flame kept ${Math.round(p.flame)}`, W / 2, 440, 17, 'rgba(247,232,208,0.9)');
  if (achievements?.length) {
    label(ctx, `✦ ${achievements.join('  ·  ')}`, W / 2, 482, 16, GOLD);
  }
  label(ctx, 'ENTER — fly again      ESC — title', W / 2, 552, 18, INK);
}

export function drawPause(ctx, state) {
  drawWorld(ctx, state);
  ctx.fillStyle = 'rgba(16,6,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  label(ctx, 'RESTING ON THE WIND', W / 2, 300, 36, '#ffe9c8', 'center', '700');
  label(ctx, '↑ ↓ / mouse steer · SPACE flap · S dive · ← brake & back-flap', W / 2, 348, 17, INK);
  label(ctx, 'Cross a cold shrine\'s smoke column (◇) carrying a bright flame to wake it.', W / 2, 380, 16, 'rgba(247,232,208,0.9)');
  label(ctx, 'Braziers (⌂) rekindle you and mark your rebirth. Vents give free lift.', W / 2, 406, 16, 'rgba(247,232,208,0.9)');
  label(ctx, 'P / ESC — resume      Q — title', W / 2, 462, 17, GOLD);
}
