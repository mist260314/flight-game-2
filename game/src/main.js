// EMBERWING — main loop, input, screens, particles, event banners.
import {
  ROUTES, generateRoute, createPhoenix, stepPhoenix,
  gradeFor, checkAchievements, ACHIEVEMENTS, autopilotInput,
} from './engine.js';
import { drawWorld, drawTitle, drawFinish, drawPause, W, H } from './render.js';
import { createSound } from './sound.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const sound = createSound();
let muted = false;

const state = {
  screen: 'title',
  routeIdx: 0,
  diffId: 'blaze',
  world: null,
  p: null,
  particles: [],
  floaters: [],
  rings: [],
  banner: null,
  t: 0,
  stats: { thermalTime: 0 },
  achievements: [],
  best: loadBest(),
};
const keys = new Set();
let mouseY = null;
let mouseDown = false;
let flapWasDown = false;

function loadBest() {
  try { return JSON.parse(localStorage.getItem('emberwing-best') || '{}'); }
  catch { return {}; }
}
function saveBest() {
  try { localStorage.setItem('emberwing-best', JSON.stringify(state.best)); } catch { /* private mode */ }
}

function startFlight(routeIdx = state.routeIdx, diffId = state.diffId) {
  state.routeIdx = routeIdx;
  state.diffId = diffId;
  const route = ROUTES[routeIdx];
  state.world = generateRoute(route);
  state.p = createPhoenix(route, diffId);
  state.particles = [];
  state.floaters = [];
  state.rings = [];
  state.stats = { thermalTime: 0 };
  state.achievements = [];
  state.screen = 'flight';
  banner(route.name, route.keeper, 3.4);
  sound.unlock();
}

function banner(text, sub = '', secs = 2.6) {
  state.banner = { text, sub, until: state.t + secs };
}

function floater(x, y, text, size = 19, color = '#ffb347') {
  state.floaters.push({ x, y, text, size, color, life: 1.5 });
}

function ring(x, y) {
  state.rings.push({ x, y, r: 24, life: 1 });
}

function burst(x, y, n, colors, speed = 60, size = 3.4) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 18,
      life: 0.9 + Math.random() * 0.9, maxLife: 1.8,
      size: size * (0.5 + Math.random()),
      color: colors[i % colors.length],
    });
  }
}

function handleEvents() {
  const p = state.p;
  for (const ev of p.events.splice(0)) {
    if (ev.type === 'mote') { burst(ev.x, ev.y, 6, ['#ffe2a8', '#ffb347'], 42, 2.6); if (!muted) sound.mote(); }
    else if (ev.type === 'chime') {
      burst(ev.x, ev.y, 16, ['#ffe9a8', '#fff6d8', '#ffb347'], 70, 3);
      floater(ev.x, ev.y + 44, `♪ ×${ev.chorus}`, 20, '#ffe9a8');
      banner(`♪ Dawn Chorus ×${ev.chorus}`, ev.chorus >= 6 ? 'the isle is singing back' : '', 1.6);
      if (!muted) sound.chime(ev.note, ev.chorus);
    } else if (ev.type === 'chime-off') { if (!muted) sound.chime(ev.note, 0); }
    else if (ev.type === 'shrine') {
      burst(ev.x, ev.y, 110, ['#ffb347', '#ff6b35', '#ffe9c8'], 170, 4.2);
      ring(ev.x, ev.y + 90);
      floater(ev.x, ev.y + 190, `+${ev.award.toLocaleString('en-US')}`, 26, '#ffe9c8');
      const lit = state.world.shrines.filter((s) => s.lit).length;
      banner(`✦ ${ev.name} wakes`, `+${ev.award} · ${lit}/${state.world.shrines.length} shrines lit`, 2.8);
      if (!muted) sound.shrine();
    } else if (ev.type === 'shrine-cold') {
      banner(`${ev.name} stays cold`, 'your flame is too low — rekindle at a brazier ⌂', 2.4);
    } else if (ev.type === 'rekindle') {
      burst(ev.x, ev.y, 34, ['#ffb347', '#ffe2a8'], 80, 3.4);
      if (!muted) sound.rekindle();
    } else if (ev.type === 'shard') {
      burst(ev.x, ev.y, 26, ['#e86a8a', '#ffb347'], 110, 3.2);
      banner('◆ Cinder shard!', 'body and flame both torn', 1.5);
      if (!muted) sound.shard();
    } else if (ev.type === 'rebirth') {
      burst(ev.x, ev.y + 120, 120, ['#ff6b35', '#ffb347', '#ffe9c8', '#8e2f3c'], 170, 4.2);
      banner('🪶 Ash, then wings again', `reborn at ${ev.name} · death ${ev.deaths} · −150`, 2.8);
      if (!muted) sound.rebirth();
    } else if (ev.type === 'finish') {
      state.screen = 'finish';
      state.grade = gradeFor(p, state.world);
      const ids = checkAchievements(p, state.world, state.stats);
      state.achievements = ACHIEVEMENTS.filter((a) => ids.includes(a.id)).map((a) => a.name);
      const prev = state.best[state.world.route.id];
      if (!prev || p.score > prev.score) {
        state.best[state.world.route.id] = { score: p.score, grade: state.grade };
        saveBest();
      }
      burst(p.x, p.y, 160, ['#ffb347', '#ff6b35', '#ffe9c8'], 190, 4.4);
      if (!muted) sound.finish();
    }
  }
}

function readInput() {
  let pitch = 0;
  if (keys.has('ArrowUp') || keys.has('KeyW') && !keys.has('Space')) pitch += 1;
  if (keys.has('ArrowDown')) pitch -= 1;
  if (mouseY !== null && state.p) {
    // Steer toward the pointer's height relative to screen centre.
    const rel = (H / 2 - mouseY) / (H / 2);
    if (Math.abs(rel) > 0.08) pitch = Math.max(-1, Math.min(1, rel * 1.5));
  }
  const flap = keys.has('Space') || keys.has('KeyW') || mouseDown;
  const dive = keys.has('KeyS');
  const brake = keys.has('ArrowLeft') || keys.has('ShiftLeft') || keys.has('ShiftRight');
  return { pitch, flap, dive, brake };
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.t += dt;

  if (state.screen === 'flight' || state.screen === 'finish') {
    const p = state.p;
    const input = state.screen === 'flight' ? readInput() : { pitch: 0.15, flap: false, dive: false };
    if (input.flap && !flapWasDown && !muted) sound.flap();
    flapWasDown = input.flap;
    stepPhoenix(p, input, state.world, dt);
    if (p.inThermal > 0.2) state.stats.thermalTime += dt;
    handleEvents();
    // Flame trail: brighter and longer the more fire you carry.
    if (Math.random() < 0.25 + p.flame / 90) {
      state.particles.push({
        x: p.x - 30, y: p.y - 2 + (Math.random() - 0.5) * 14,
        vx: -p.vx * 0.35, vy: -14 - Math.random() * 22,
        life: 0.55 + p.flame / 160, maxLife: 1.2,
        size: 2 + p.flame / 26,
        color: p.flame > 50 ? '#ffb347' : p.flame > 22 ? '#ff6b35' : '#c73e2e',
      });
    }
    if (!muted) sound.setWind(Math.hypot(p.vx, p.vy), p.inRain);
  }
  // Particles always drift and die.
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy -= 26 * dt; pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0).slice(-420);
  for (const f of state.floaters) { f.y += 42 * dt; f.life -= dt * 0.75; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const r of state.rings) { r.r += 340 * dt; r.life -= dt * 1.15; }
  state.rings = state.rings.filter((r) => r.life > 0);

  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'pause') drawPause(ctx, state);
  else if (state.screen === 'finish') drawFinish(ctx, state);
  else drawWorld(ctx, state);
  requestAnimationFrame(frame);
}

// --- input ------------------------------------------------------------
addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  sound.unlock();
  if (e.code === 'KeyM') { muted = !muted; if (state.screen === 'flight') banner(muted ? '🔇 muted' : '🔊 sound on', '', 1.2); }
  if (state.screen === 'title') {
    if (e.code === 'Digit1') state.routeIdx = 0;
    if (e.code === 'Digit2') state.routeIdx = 1;
    if (e.code === 'Digit3') state.routeIdx = 2;
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      const order = ['ember', 'blaze', 'inferno'];
      let i = order.indexOf(state.diffId);
      i = (i + (e.code === 'ArrowRight' ? 1 : order.length - 1)) % order.length;
      state.diffId = order[i];
    }
    if (e.code === 'Enter' || e.code === 'Space') startFlight();
  } else if (state.screen === 'flight') {
    if (e.code === 'KeyP' || e.code === 'Escape') state.screen = 'pause';
  } else if (state.screen === 'pause') {
    if (e.code === 'KeyP' || e.code === 'Escape') state.screen = 'flight';
    if (e.code === 'KeyQ') state.screen = 'title';
  } else if (state.screen === 'finish') {
    if (e.code === 'Enter') startFlight();
    if (e.code === 'Escape') state.screen = 'title';
  }
});
addEventListener('keyup', (e) => keys.delete(e.code));

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
}
canvas.addEventListener('pointermove', (e) => { mouseY = canvasPos(e).y; });
canvas.addEventListener('pointerdown', (e) => {
  sound.unlock();
  const pos = canvasPos(e);
  if (state.screen === 'title') {
    for (let i = 0; i < 3; i++) {
      const x = 150 + i * 340;
      if (pos.x >= x && pos.x <= x + 300 && pos.y >= 262 && pos.y <= 458) {
        if (state.routeIdx === i) startFlight(i);
        else { state.routeIdx = i; if (!muted) sound.click(); }
        return;
      }
    }
    startFlight();
  } else if (state.screen === 'finish') {
    startFlight();
  } else {
    mouseDown = true;
    mouseY = pos.y;
  }
});
addEventListener('pointerup', () => { mouseDown = false; });
canvas.addEventListener('pointerleave', () => { mouseY = null; mouseDown = false; });

// --- screenshot staging (?shot=title|flight|storm|finish) -----------
// Deterministic staged frames for the entry screenshots: the real
// simulation is flown by the autopilot to a photogenic moment.
function stageShot(kind) {
  if (kind === 'title') { state.screen = 'title'; state.t = 6.2; return; }
  startFlight(kind === 'storm' ? 1 : 0, 'blaze');
  const p = state.p;
  const world = state.world;
  const fly = (seconds) => {
    for (let i = 0; i < seconds * 60; i++) {
      stepPhoenix(p, autopilotInput(p, world), world, 1 / 60);
      state.t += 1 / 60;
      if (p.inThermal > 0.2) state.stats.thermalTime += 1 / 60;
    }
    p.events.splice(0);
  };
  if (kind === 'flight') {
    fly(16);
    // Pose on approach to the third shrine's smoke column, two lit
    // pillars behind, flame roaring, speed lines on — the whole
    // loop in one frame.
    world.shrines[0].lit = true; world.shrines[1].lit = true;
    const s = world.shrines[2];
    p.x = s.x - 330; p.y = s.y + 168; p.vx = 128; p.vy = 16;
    p.flame = 96; p.stamina = 82; p.angle = 0.22; p.flapPhase = 0.7;
    p.score = 4860; p.chorus = 3; p.inRain = false; p.time = 34;
    ring(world.shrines[1].x, world.shrines[1].y + 90);
    state.rings[0].r = 150; state.rings[0].life = 0.55;
    floater(s.x - 60, s.y + 250, '♪ ×3', 20, '#ffe9a8');
    banner(`✦ ${world.shrines[1].name} wakes`, '+1,420 · 2/5 shrines lit', 99);
  } else if (kind === 'storm') {
    fly(24);
    const storm = world.storms[0];
    p.x = storm.x - 60; p.y = Math.min(storm.top - 90, 360); p.vx = 132; p.vy = -14;
    p.flame = 23; p.health = 71; p.angle = -0.18; p.flapPhase = 4.4; p.time = 47;
    banner('🌧 ASH-RAIN', 'your flame is guttering — find a brazier ⌂', 99);
  } else if (kind === 'finish') {
    fly(20);
    for (const s of world.shrines) { s.lit = true; s.flameSpent = 44; }
    p.x = world.route.length - 420; p.y = 330; p.flame = 78;
    p.score = 8940; p.motes = 47; p.chorus = 8; p.deaths = 1;
    p.finished = true; p.finishTime = 86; p.time = 86; p.inRain = false;
    state.screen = 'finish';
    state.grade = 'S';
    state.achievements = ['First Light', 'Dawn Chorus', 'Roaring Heart', 'Mote Hoard'];
  }
  // Seed a flame trail so stills read as motion.
  for (let i = 0; i < 46; i++) {
    state.particles.push({
      x: p.x - 34 - i * 7, y: p.y - 4 + Math.sin(i * 0.7) * 13 - i * 0.5,
      vx: -20, vy: -16, life: 1.1 - i * 0.016, maxLife: 1.1,
      size: 4.6 - i * 0.07, color: i % 3 ? '#ffb347' : '#ff6b35',
    });
  }
}

if (shot) stageShot(shot);
requestAnimationFrame(frame);
