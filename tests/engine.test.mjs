// EMBERWING engine tests — run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ROUTES, generateRoute, createPhoenix, stepPhoenix, autopilotInput,
  flameWord, multiplier, gradeFor, checkAchievements, ACHIEVEMENTS, rebirth,
  nextObjective,
} from '../game/src/engine.js';

test('every route generates its full isle', () => {
  for (const route of ROUTES) {
    const w = generateRoute(route);
    assert.equal(w.shrines.length, route.shrines);
    assert.equal(w.vents.length, route.vents);
    assert.equal(w.storms.length, route.storms);
    assert.equal(w.shards.length, route.shards);
    assert.ok(w.braziers.length >= 3);
    assert.equal(w.chimes.length, 10);
    for (const s of w.shrines) assert.ok(s.name.length > 3);
  }
});

test('route generation is deterministic', () => {
  const a = generateRoute(ROUTES[1]);
  const b = generateRoute(ROUTES[1]);
  assert.deepEqual(a.shrines.map((s) => s.x), b.shrines.map((s) => s.x));
  assert.equal(a.groundAt(1234), b.groundAt(1234));
});

test('flame words and multiplier ladder', () => {
  assert.equal(flameWord(95), 'ROARING');
  assert.equal(flameWord(10), 'A SINGLE SPARK');
  assert.equal(flameWord(0), 'COLD');
  assert.equal(multiplier(0), 1);
  assert.equal(multiplier(100), 5);
});

test('autopilot flies route 1 and lights shrines', () => {
  const world = generateRoute(ROUTES[0]);
  const p = createPhoenix(ROUTES[0], 'blaze');
  for (let i = 0; i < 60 * 600 && !p.finished; i++) {
    stepPhoenix(p, autopilotInput(p, world), world, 1 / 60);
  }
  const lit = world.shrines.filter((s) => s.lit).length;
  assert.ok(lit >= 3, `only lit ${lit}`);
  assert.ok(p.score > 0);
});

test('autopilot can finish route 1', () => {
  const world = generateRoute(ROUTES[0]);
  const p = createPhoenix(ROUTES[0], 'ember');
  for (let i = 0; i < 60 * 900 && !p.finished; i++) {
    stepPhoenix(p, autopilotInput(p, world), world, 1 / 60);
  }
  assert.equal(p.finished, true, `x=${Math.round(p.x)} lit=${world.shrines.filter((s) => s.lit).length} deaths=${p.deaths}`);
});

test('rain eats flame faster than clear air', () => {
  const world = generateRoute(ROUTES[0]);
  const mk = () => { const p = createPhoenix(ROUTES[0], 'blaze'); p.flame = 80; return p; };
  const dry = mk(); dry.x = 400; dry.y = 640;
  const wet = mk(); wet.x = world.storms[0].x; wet.y = 300;
  for (let i = 0; i < 60 * 5; i++) {
    stepPhoenix(dry, { pitch: 0, flap: false }, world, 1 / 60);
    wet.x = world.storms[0].x; // hold inside the rain curtain
    stepPhoenix(wet, { pitch: 0, flap: false }, world, 1 / 60);
  }
  assert.ok(wet.flame < dry.flame - 8, `wet ${wet.flame} dry ${dry.flame}`);
});

test('thermal vent gives lift and feeds flame', () => {
  const world = generateRoute(ROUTES[0]);
  const v = world.vents[1];
  const p = createPhoenix(ROUTES[0], 'blaze');
  p.x = v.x; p.y = v.y + 200; p.vy = 0; p.flame = 50;
  const y0 = p.y;
  for (let i = 0; i < 60 * 3; i++) {
    p.x = v.x; // hold in the column
    stepPhoenix(p, { pitch: 0, flap: false }, world, 1 / 60);
  }
  assert.ok(p.y > y0 + 30, `rose only ${p.y - y0}`);
  assert.ok(p.flame > 50);
});

test('cold shrine refuses, bright shrine wakes and spends flame', () => {
  const world = generateRoute(ROUTES[0]);
  const s = world.shrines[0];
  const p = createPhoenix(ROUTES[0], 'blaze');
  p.x = s.x; p.y = s.y; p.flame = 20;
  stepPhoenix(p, { pitch: 0, flap: false }, world, 1 / 60);
  assert.equal(s.lit, false);
  p.flame = 95; p.x = s.x; p.y = s.y;
  stepPhoenix(p, { pitch: 0, flap: false }, world, 1 / 60);
  assert.equal(s.lit, true);
  assert.ok(p.flame < 95);
  assert.ok(p.score >= 300);
});

test('brazier rekindles and marks rebirth', () => {
  const world = generateRoute(ROUTES[0]);
  const b = world.braziers[1];
  const p = createPhoenix(ROUTES[0], 'blaze');
  p.x = b.x; p.y = b.y; p.flame = 12;
  stepPhoenix(p, { pitch: 0, flap: false }, world, 1 / 60);
  assert.equal(p.flame, 100);
  assert.equal(p.lastBrazier, 1);
});

test('death is ash and rebirth at the last brazier', () => {
  const world = generateRoute(ROUTES[0]);
  const p = createPhoenix(ROUTES[0], 'blaze');
  p.lastBrazier = 2; p.score = 500;
  rebirth(p, world);
  assert.equal(p.deaths, 1);
  assert.equal(p.x, world.braziers[2].x);
  assert.equal(p.flame, 62);
  assert.equal(p.score, 350);
});

test('chime sequence builds the chorus, off-order does not', () => {
  const world = generateRoute(ROUTES[0]);
  const p = createPhoenix(ROUTES[0], 'blaze');
  const c1 = world.chimes[1];
  p.x = c1.x; p.y = c1.y;
  stepPhoenix(p, { pitch: 0, flap: false }, world, 1 / 60);
  assert.equal(p.chorus, 0);
  const c0 = world.chimes[0];
  p.x = c0.x; p.y = c0.y;
  stepPhoenix(p, { pitch: 0, flap: false }, world, 1 / 60);
  assert.equal(p.chorus, 1);
});

test('shard wounds body and flame', () => {
  const world = generateRoute(ROUTES[0]);
  const sh = world.shards[0];
  const p = createPhoenix(ROUTES[0], 'blaze');
  p.x = sh.x; p.y = sh.y; p.flame = 90;
  stepPhoenix(p, { pitch: 0, flap: false }, world, 1 / 60);
  assert.ok(p.health < 100);
  assert.ok(p.flame < 90);
});

test('flapping burns stamina, gliding restores it', () => {
  const world = generateRoute(ROUTES[0]);
  const p = createPhoenix(ROUTES[0], 'blaze');
  p.y = 500;
  for (let i = 0; i < 60 * 2; i++) stepPhoenix(p, { pitch: 0.4, flap: true }, world, 1 / 60);
  const tired = p.stamina;
  assert.ok(tired < 60);
  for (let i = 0; i < 60 * 4; i++) stepPhoenix(p, { pitch: 0, flap: false }, world, 1 / 60);
  assert.ok(p.stamina > tired);
});

test('grades and achievements', () => {
  const world = generateRoute(ROUTES[0]);
  const p = createPhoenix(ROUTES[0], 'blaze');
  for (const s of world.shrines) { s.lit = true; s.flameSpent = 45; }
  p.finished = true; p.finishTime = 78; p.chorus = 7; p.motes = 45;
  assert.equal(gradeFor(p, world), 'S');
  const got = checkAchievements(p, world, { thermalTime: 12 });
  for (const id of ['first-light', 'unburned', 'chorus', 'roaring', 'mote-hoard', 'thermal-rider']) {
    assert.ok(got.includes(id), id);
  }
  assert.equal(ACHIEVEMENTS.length, 8);
});

test('flight is fast and the guide points at the right fire', () => {
  const world = generateRoute(ROUTES[0]);
  const p = createPhoenix(ROUTES[0], 'blaze');
  // Cruise speed: ten seconds of autopilot covers real ground.
  for (let i = 0; i < 60 * 10; i++) stepPhoenix(p, autopilotInput(p, world), world, 1 / 60);
  assert.ok(p.x > 900, `only reached x=${Math.round(p.x)} in 10s`);
  // Guide: bright flame chases the next cold shrine, a guttering
  // flame is sent back to a brazier, all lit means the roost.
  const fresh = createPhoenix(ROUTES[0], 'blaze');
  assert.equal(nextObjective(fresh, world).kind, 'shrine');
  fresh.flame = 20;
  assert.equal(nextObjective(fresh, world).kind, 'brazier');
  for (const s of world.shrines) s.lit = true;
  fresh.flame = 90;
  assert.equal(nextObjective(fresh, world).kind, 'roost');
});

test('harder difficulty decays flame faster', () => {
  const world = generateRoute(ROUTES[0]);
  const fly = (diff) => {
    const p = createPhoenix(ROUTES[0], diff);
    p.y = 640;
    for (let i = 0; i < 60 * 10; i++) { p.x = 400; stepPhoenix(p, { pitch: 0, flap: false }, world, 1 / 60); }
    return p.flame;
  };
  assert.ok(fly('inferno') < fly('ember'));
});
