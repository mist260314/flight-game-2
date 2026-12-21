// EMBERWING — engine. Pure simulation, no DOM, no assets.
// You are the last phoenix of the Ashen Isles. In your breast burns a
// living flame: it lights the dark around you, it is your score
// multiplier, and it is the only fire left in the world. Cold shrines
// wait along each isle; carry your flame to them and spend it to wake
// them. Rain, ash-storms and thin high air all eat the flame, so the
// route is a chain of decisions: dive for speed and risk the shards,
// climb into a vent's thermal and ride free lift, detour to a brazier
// to rekindle, or press on with a guttering light. Death is not the
// end — a phoenix bursts into ash and is reborn at the last brazier,
// poorer in time and flame. That loop is the game.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DIFFICULTIES = {
  ember: { id: 'ember', name: 'Ember', flameDecay: 0.55, rainBite: 2.2, shardDamage: 14, label: 'a forgiving sky' },
  blaze: { id: 'blaze', name: 'Blaze', flameDecay: 0.72, rainBite: 3.4, shardDamage: 22, label: 'the intended fire' },
  inferno: { id: 'inferno', name: 'Inferno', flameDecay: 1.25, rainBite: 5.4, shardDamage: 34, label: 'the sky fights back' },
};

export const ROUTES = [
  {
    id: 'emberfall', name: 'Emberfall Reach', seed: 1207, length: 5200,
    shrines: 5, braziers: 4, vents: 7, storms: 2, shards: 26,
    blurb: 'First isle of the chain. Gentle vents, two ash-showers, shrines that still remember warmth.',
    keeper: 'Sister Pyra keeps the first brazier.',
  },
  {
    id: 'cinder', name: 'Cinder Strait', seed: 3313, length: 6800,
    shrines: 7, braziers: 5, vents: 9, storms: 4, shards: 44,
    blurb: 'A narrow sea of floating cinder. The rain here is hungry and the shards drift in schools.',
    keeper: 'Old Vann tends a brazier he refuses to leave.',
  },
  {
    id: 'throne', name: 'Throne of Ash', seed: 9021, length: 8400,
    shrines: 9, braziers: 6, vents: 11, storms: 6, shards: 64,
    blurb: 'The dead volcano at the end of the world. Light every shrine and the mountain remembers it is alive.',
    keeper: 'Nobody keeps the last brazier. It keeps itself.',
  },
];

const SHRINE_NAMES = [
  'Shrine of First Sparks', 'Shrine of the Listening Stone', 'Shrine of Widows',
  'Shrine of Salt and Smoke', 'Shrine of the Ninth Bell', 'Shrine of Embers Past',
  'Shrine of the Patient Flame', 'Shrine of Glass Birds', 'Shrine of the Last Morning',
];
const BRAZIER_NAMES = ['Pyra\'s Brazier', 'Vann\'s Brazier', 'Brazier of Tides', 'Brazier of Names', 'Brazier of Ashes', 'The Self-Kept Brazier'];

export function terrainProfile(route) {
  const rand = mulberry32(route.seed * 7 + 13);
  const waves = [];
  for (let i = 0; i < 5; i++) {
    waves.push({ amp: 12 + rand() * 34, freq: 0.0006 + rand() * 0.0016, phase: rand() * Math.PI * 2 });
  }
  const base = 60;
  return function groundAt(x) {
    let h = base;
    for (const w of waves) h += w.amp * Math.sin(x * w.freq * Math.PI * 2 + w.phase);
    // Flatten the roost at both ends so take-off and landing read cleanly.
    const startFlat = Math.min(1, Math.max(0, x / 420));
    const endFlat = Math.min(1, Math.max(0, (route.length - x) / 520));
    const flat = Math.min(startFlat, endFlat);
    return Math.max(18, 46 + (h - 46) * (0.15 + 0.85 * flat));
  };
}

export function generateRoute(route) {
  const rand = mulberry32(route.seed);
  const groundAt = terrainProfile(route);
  const span = (n, margin) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      pts.push(margin + ((route.length - margin * 2) * (i + 0.5)) / n + (rand() - 0.5) * 260);
    }
    return pts.sort((a, b) => a - b);
  };

  // First shrine comes early: the opening minute must teach the loop
  // by doing it, not by reading about it.
  const shrines = span(route.shrines, 460).map((x, i) => ({
    x, y: groundAt(x) + 54, name: SHRINE_NAMES[i % SHRINE_NAMES.length],
    lit: false, litAt: null, flameSpent: 0,
  }));
  const braziers = [180, ...span(route.braziers - 1, 900), route.length - 240]
    .slice(0, route.braziers + 1)
    .map((x) => {
      // Never share a hilltop with a shrine; the two fires read as one.
      let bx = x;
      for (const s of shrines) {
        if (Math.abs(s.x - bx) < 300) {
          const left = s.x - 360;
          const right = s.x + 360;
          const clear = (v) => Math.min(...shrines.map((o) => Math.abs(o.x - v)));
          bx = clear(left) > clear(right) ? left : right;
        }
      }
      return Math.max(160, Math.min(route.length - 200, bx));
    })
    .map((x, i) => ({ x, y: groundAt(x) + 30, name: BRAZIER_NAMES[i % BRAZIER_NAMES.length], visits: 0 }));
  const vents = span(route.vents, 500).map((x) => ({
    x, y: groundAt(x), r: 90 + rand() * 70, strength: 26 + rand() * 22, phase: rand() * Math.PI * 2,
  }));
  const storms = span(route.storms, 1100).map((x) => ({
    x, w: 420 + rand() * 380, top: 430 + rand() * 160,
  }));
  const shards = [];
  for (let i = 0; i < route.shards; i++) {
    const x = 600 + rand() * (route.length - 1200);
    shards.push({
      x, y: groundAt(x) + 90 + rand() * 300, r: 9 + rand() * 11,
      spin: rand() * Math.PI * 2, drift: (rand() - 0.5) * 6, hit: false,
    });
  }
  // Ember motes drift in arcs between shrines; chime motes form a
  // pentatonic sequence — collect them in order for the Dawn Chorus.
  const motes = [];
  for (let i = 0; i < route.shrines * 14; i++) {
    const x = 400 + rand() * (route.length - 800);
    motes.push({ x, y: groundAt(x) + 80 + rand() * 320, taken: false, pulse: rand() * Math.PI * 2 });
  }
  const chimes = [];
  const notes = [0, 2, 4, 7, 9, 12, 9, 7, 4, 2];
  for (let i = 0; i < notes.length; i++) {
    const x = 700 + ((route.length - 1400) * i) / (notes.length - 1);
    chimes.push({ x, y: groundAt(x) + 150 + Math.sin(i * 1.7) * 90, note: notes[i], order: i, taken: false });
  }
  const landmarks = [];
  const kinds = ['spire', 'arch', 'statue', 'falls', 'bones', 'gate'];
  for (let i = 0; i < 8; i++) {
    const x = 500 + ((route.length - 1000) * i) / 7 + (rand() - 0.5) * 200;
    landmarks.push({ x, y: groundAt(x), kind: kinds[i % kinds.length], h: 120 + rand() * 170 });
  }
  return { route, groundAt, shrines, braziers, vents, storms, shards, motes, chimes, landmarks };
}

export function createPhoenix(route, difficultyId = 'blaze') {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.blaze;
  return {
    x: 180, y: 280, vx: 86, vy: 0, angle: 0, flapPhase: 0,
    flame: 100, stamina: 100, health: 100,
    score: 0, motes: 0, chimeNext: 0, chorus: 0, deaths: 0,
    time: 0, finished: false, finishTime: null,
    lastBrazier: 0, invuln: 0, inThermal: 0, inRain: false,
    events: [], diff,
  };
}

export function flameWord(flame) {
  if (flame >= 80) return 'ROARING';
  if (flame >= 55) return 'BRIGHT';
  if (flame >= 35) return 'STEADY';
  if (flame >= 18) return 'GUTTERING';
  if (flame > 0) return 'A SINGLE SPARK';
  return 'COLD';
}

export function multiplier(flame) {
  return 1 + Math.floor(flame / 25); // 1x cold … 5x roaring
}

function pushEvent(p, type, data = {}) {
  p.events.push({ type, t: p.time, ...data });
  if (p.events.length > 64) p.events.splice(0, p.events.length - 64);
}

// input: { pitch: -1..1 (up positive), flap: bool, dive: bool }
// env:   { world } from generateRoute
export function stepPhoenix(p, input, world, dt) {
  if (p.finished) return p;
  const route = world.route;
  p.time += dt;
  p.invuln = Math.max(0, p.invuln - dt);

  const speed = Math.hypot(p.vx, p.vy);
  // Steering: pitch eases the flight angle; a phoenix turns by banking.
  const targetAngle = (input.pitch || 0) * 0.68;
  p.angle += (targetAngle - p.angle) * Math.min(1, dt * 4.4);

  // Glide physics at flying speed: gravity always pulls; lift grows
  // with airspeed; drag bleeds speed; diving trades height for the
  // speed that makes lift. Cruise sits near 120, a dive pushes past
  // 150 — a route is a two-minute flight, not a three-minute drift.
  // Flapping is powerful but burns stamina, and stamina only returns
  // in a thermal or a clean glide.
  const gravity = 66;
  const lift = Math.min(114, speed * 0.64) * Math.cos(p.angle);
  let ax = Math.cos(p.angle) * 15 - p.vx * 0.085;
  let ay = -gravity + lift + Math.sin(p.angle) * speed * 0.30;

  let flapping = false;
  if (input.flap && p.stamina > 1) {
    flapping = true;
    p.stamina = Math.max(0, p.stamina - dt * 22);
    ay += 134;
    ax += 36;
    p.flapPhase += dt * 17;
  } else {
    p.flapPhase += dt * (2.4 + speed * 0.045);
    p.stamina = Math.min(100, p.stamina + dt * (p.inThermal > 0 ? 38 : 10));
  }
  if (input.dive) { ay -= 66; ax += 28; }
  // Brake: spread the wings wide and back-flap — the only way back
  // to a shrine you swept past cold. Slow, tiring, and honest.
  if (input.brake) {
    ax -= 132;
    ay += 24;
    p.stamina = Math.max(0, p.stamina - dt * 12);
    p.flapPhase += dt * 10;
  }

  // Thermals: columns of rising air over volcanic vents.
  p.inThermal = 0;
  for (const v of world.vents) {
    const dx = Math.abs(p.x - v.x);
    if (dx < v.r && p.y > v.y && p.y < v.y + 560) {
      const core = 1 - dx / v.r;
      ay += v.strength * core * 3.6;
      p.inThermal = Math.max(p.inThermal, core);
      p.flame = Math.min(100, p.flame + dt * 3.2 * core); // vent air feeds fire
    }
  }

  p.vx += ax * dt;
  p.vy += ay * dt;
  // Ground effect: hot air off the ash crust cushions a low sweep.
  const clearance = p.y - world.groundAt(p.x);
  if (clearance < 56 && p.vy < 0) p.vy *= Math.max(0.86, clearance / 56);
  p.vx = Math.max(input.brake ? -54 : 26, Math.min(154, p.vx));
  p.vy = Math.max(-96, Math.min(88, p.vy));
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.y = Math.min(p.y, 760);

  // The living flame: decays with time, faster in rain and thin air,
  // fed by motes and vent air. It is light, score and cargo at once.
  p.inRain = world.storms.some((s) => Math.abs(p.x - s.x) < s.w / 2 && p.y < s.top);
  let decay = p.diff.flameDecay;
  if (p.inRain) decay += p.diff.rainBite;
  if (p.y > 520) decay += (p.y - 520) / 130;
  if (flapping) decay += 0.35;
  p.flame = Math.max(0, p.flame - decay * dt);
  if (p.flame <= 0) p.health = Math.max(0, p.health - dt * 3.5); // cold kills slowly

  const mult = multiplier(p.flame);

  // Ember motes.
  for (const m of world.motes) {
    if (!m.taken && Math.abs(m.x - p.x) < 40 && Math.abs(m.y - p.y) < 40) {
      m.taken = true; p.motes += 1;
      p.flame = Math.min(100, p.flame + 2.4);
      p.score += 10 * mult;
      pushEvent(p, 'mote', { x: m.x, y: m.y });
    }
  }
  // Chime motes in sequence build the Dawn Chorus.
  for (const c of world.chimes) {
    if (!c.taken && Math.abs(c.x - p.x) < 46 && Math.abs(c.y - p.y) < 46) {
      c.taken = true;
      if (c.order === p.chimeNext) {
        p.chimeNext += 1; p.chorus += 1;
        p.score += 40 * p.chorus * mult;
        pushEvent(p, 'chime', { note: c.note, chorus: p.chorus, x: c.x, y: c.y });
      } else {
        p.score += 15;
        pushEvent(p, 'chime-off', { note: c.note, x: c.x, y: c.y });
      }
    }
  }
  // Braziers rekindle and become the rebirth point.
  world.braziers.forEach((b, i) => {
    if (Math.abs(b.x - p.x) < 84 && p.y > b.y - 40 && p.y < b.y + 196) {
      if (p.flame < 96 || p.lastBrazier !== i) {
        pushEvent(p, 'rekindle', { name: b.name, x: b.x, y: b.y });
      }
      p.flame = 100; p.health = Math.min(100, p.health + dt * 30);
      p.lastBrazier = i; b.visits += 1;
    }
  });
  // Shrines: sweep low past a cold shrine carrying enough flame and
  // you spend part of it to wake the stone. Too cold, and it stays dark.
  for (const s of world.shrines) {
    // The shrine's smoke column rises high: cross it carrying fire
    // and the bowl below catches. Altitude is forgiving; flame is not.
    if (!s.lit && Math.abs(s.x - p.x) < 112 && p.y > s.y - 40 && p.y < s.y + 230) {
      if (p.flame >= 34) {
        const spent = Math.min(46, p.flame * 0.55);
        p.flame -= spent;
        s.lit = true; s.litAt = p.time; s.flameSpent = spent;
        const award = Math.round(300 * mult + spent * 4);
        p.score += award;
        pushEvent(p, 'shrine', { name: s.name, award, x: s.x, y: s.y });
      } else if (!s.warned || p.time - s.warned > 6) {
        s.warned = p.time;
        pushEvent(p, 'shrine-cold', { name: s.name, x: s.x, y: s.y });
      }
    }
  }
  // Cinder shards wound; terrain kills. Both end in ash and rebirth.
  if (p.invuln <= 0) {
    for (const sh of world.shards) {
      if (!sh.hit && Math.hypot(sh.x - p.x, sh.y - p.y) < sh.r + 15) {
        sh.hit = true;
        p.health -= p.diff.shardDamage;
        p.flame = Math.max(0, p.flame - 16);
        p.invuln = 1.1;
        pushEvent(p, 'shard', { x: sh.x, y: sh.y });
        break;
      }
    }
  }
  const ground = world.groundAt(p.x);
  if (p.y < ground + 12 || p.health <= 0) {
    rebirth(p, world);
  }

  // Finish: every shrine lit, then reach the final roost.
  const allLit = world.shrines.every((s) => s.lit);
  if (allLit && p.x >= route.length - 260) {
    p.finished = true;
    p.finishTime = p.time;
    const timeBonus = Math.max(0, Math.round((route.length / 52 - p.time) * 10));
    p.score += timeBonus + Math.round(p.flame * 5) + Math.round(p.health * 2);
    pushEvent(p, 'finish', { timeBonus });
  }
  if (p.x > route.length - 60) p.x = route.length - 60;
  return p;
}

export function rebirth(p, world) {
  const b = world.braziers[p.lastBrazier] || world.braziers[0];
  p.deaths += 1;
  p.x = b.x; p.y = b.y + 150;
  p.vx = 78; p.vy = 14; p.angle = 0;
  p.flame = 62; p.health = 100; p.stamina = 100;
  p.invuln = 2.4;
  p.score = Math.max(0, p.score - 150);
  pushEvent(p, 'rebirth', { name: b.name, deaths: p.deaths, x: b.x, y: b.y });
  return p;
}

// What the phoenix should chase next, for the on-screen guide arrow:
// a cold shrine ahead if the flame can pay for it, the nearest
// brazier when it cannot, and the final roost once every shrine burns.
export function nextObjective(p, world) {
  const cold = world.shrines.filter((s) => !s.lit);
  if (!cold.length) {
    return { kind: 'roost', x: world.route.length - 260, y: 320, label: 'final roost' };
  }
  if (p.flame < 40) {
    const b = world.braziers.reduce((best, cur) =>
      Math.abs(cur.x - p.x) < Math.abs(best.x - p.x) ? cur : best, world.braziers[0]);
    return { kind: 'brazier', x: b.x, y: b.y + 60, label: 'rekindle' };
  }
  const ahead = cold.find((s) => s.x >= p.x - 120) || cold[cold.length - 1];
  return { kind: 'shrine', x: ahead.x, y: ahead.y + 110, label: ahead.name };
}

export function gradeFor(p, world) {
  const lit = world.shrines.filter((s) => s.lit).length;
  const ratio = lit / world.shrines.length;
  if (!p.finished) return ratio >= 0.6 ? 'C' : 'D';
  const par = world.route.length / 52;
  const pace = par / Math.max(1, p.finishTime);
  const score = pace + (p.deaths === 0 ? 0.35 : 0) + p.chorus * 0.03;
  if (score >= 1.55) return 'S';
  if (score >= 1.25) return 'A';
  if (score >= 1.0) return 'B';
  return 'C';
}

export const ACHIEVEMENTS = [
  { id: 'first-light', name: 'First Light', desc: 'Wake your first shrine.' },
  { id: 'unburned', name: 'Unburned', desc: 'Finish a route without dying.' },
  { id: 'chorus', name: 'Dawn Chorus', desc: 'Sing six chime motes in sequence.' },
  { id: 'roaring', name: 'Roaring Heart', desc: 'Light a shrine at 5x multiplier.' },
  { id: 'mote-hoard', name: 'Mote Hoard', desc: 'Gather 40 ember motes in one flight.' },
  { id: 'ash-walker', name: 'Ash Walker', desc: 'Be reborn three times and still finish.' },
  { id: 'thermal-rider', name: 'Thermal Rider', desc: 'Ride vent air for ten seconds total.' },
  { id: 'throne', name: 'Throne of Ash', desc: 'Wake the mountain on the final isle.' },
];

export function checkAchievements(p, world, stats) {
  const got = [];
  const lit = world.shrines.filter((s) => s.lit).length;
  if (lit >= 1) got.push('first-light');
  if (p.finished && p.deaths === 0) got.push('unburned');
  if (p.chorus >= 6) got.push('chorus');
  if (world.shrines.some((s) => s.lit && s.flameSpent >= 44)) got.push('roaring');
  if (p.motes >= 40) got.push('mote-hoard');
  if (p.finished && p.deaths >= 3) got.push('ash-walker');
  if ((stats?.thermalTime || 0) >= 10) got.push('thermal-rider');
  if (p.finished && world.route.id === 'throne') got.push('throne');
  return got;
}

// A simple autopilot used by tests and the entry verifier: it proves
// every route can actually be flown end to end with the real physics.
export function autopilotInput(p, world) {
  const nextShrine = world.shrines.find((s) => !s.lit);
  const needFire = p.flame < 66;
  let target = null;
  if (needFire) {
    target = world.braziers.find((b) => b.x > p.x - 60)
      || world.braziers[world.braziers.length - 1];
  } else if (nextShrine) target = nextShrine;
  let targetY = 300;
  let brake = false;
  if (target) {
    targetY = target.y + 26;
    if (target.x < p.x - 90) {
      brake = true; // swept past it: back-flap
      // Aim for the upper smoke column, and climb before backing up;
      // low reverse flight meets the crust.
      targetY = target.y + 120;
      if (p.x - target.x > 260) targetY = Math.max(targetY, 340);
    }
  }
  const ground = world.groundAt(p.x + (brake ? -160 : 260));
  targetY = Math.max(targetY, ground + 104, 160);
  const pitch = Math.max(-1, Math.min(1, (targetY - p.y) * 0.012 - p.vy * 0.013));
  return {
    pitch,
    flap: (p.y < targetY - (brake ? 70 : 34) && p.vy < 6) || (!brake && p.vx < 54),
    dive: p.y > targetY + 120 && !brake,
    brake,
  };
}
