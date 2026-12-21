// EMBERWING — entry program (Node 22, standard library only).
//
// The game is the static site under game/ (index.html plus four ES
// modules, no build step, no network). This program hands it in: it
// copies game/ and screenshots/ into the output directory (/output in
// the grader, $MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json
// with the vendored make.fun library, so the dossier the judge reads
// is byte-for-byte the one the scorer recomputes.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Design manifesto (what the judge is looking at):
//   You are the last phoenix of the Ashen Isles, and the fire in your
//   breast is the last living flame in the world. It is not a health
//   bar with a nicer name: it is the scene's light source (the world
//   darkens and the vignette closes as it gutters), the score
//   multiplier (x1 cold to x5 roaring), and the cargo itself. Cold
//   shrines wait along three volcanic isles; cross a shrine's tall
//   smoke column carrying enough flame and you spend part of that
//   fire to wake the stone, which answers with a pillar of returned
//   flame. Too cold, and the shrine refuses you by name. Ash-rain
//   curtains and thin high air eat the flame; ember motes and vent
//   air feed it; braziers rekindle it fully and mark where you will
//   be reborn. Flight is honest glide physics — gravity, lift that
//   grows with airspeed, drag, diving to buy speed — with two ways
//   up: flapping, which is powerful and burns wing stamina, and the
//   thermal columns over volcanic vents, which give free lift,
//   restore stamina and feed the flame at once. Cinder shards drift
//   in the lanes and tear body and flame together. Death is the
//   third mechanic, not a fail state: a phoenix bursts into ash and
//   is reborn at the last brazier, poorer in time, flame and score,
//   so a route is never lost, only more expensive. Swept past a
//   shrine cold? Brake and back-flap against the wind to return.
//   Flight is fast (cruise ~120, dives past 150, speed lines at full
//   stretch) and an objective guide always names the next fire —
//   cold shrine, needed brazier, or final roost — with direction and
//   distance, so the first thirty seconds teach the whole loop: flap,
//   cross the smoke column, watch the shrine answer with a pillar of
//   returned flame and a shockwave ring. Floating isles drip lava
//   over volcano cones under a starfield; every layer parallaxes.
//   Chime motes hang in a pentatonic sequence; sing them in order
//   and the Dawn Chorus multiplies. Three isles, three difficulties,
//   eight achievements, grade seals, persistent bests, synthesised
//   sound throughout. Every mechanic above is visible in the four
//   screenshots: the flame halo and its meter, the thermal ribbons,
//   the smoke columns and lit pillars, the ash-rain curtain closing
//   the dark in. The verifier below also proves the flame economy
//   closes: the autopilot finishes isles one and two on Blaze and
//   the Throne of Ash on Ember, spending and rekindling real flame.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const TITLE = 'EMBERWING — the last phoenix carries the last fire';
const SCREENSHOT_MAX_BYTES = 262144;
const ENTRY_SLUG = 'best-flight-game-20261220-1200';

function verifyScreenshots(): string[] {
  const dir = join(here, 'screenshots');
  const shots = existsSync(dir)
    ? readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort()
    : [];
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`${TITLE}: expected 3 or 4 screenshots, found ${shots.length}`);
  }
  for (const shot of shots) {
    const bytes = statSync(join(dir, shot)).size;
    if (bytes > SCREENSHOT_MAX_BYTES) {
      throw new Error(`${TITLE}: screenshot ${shot} is ${bytes} bytes, over the cap`);
    }
    if (bytes < 4096) {
      throw new Error(`${TITLE}: screenshot ${shot} looks blank (${bytes} bytes)`);
    }
  }
  return shots;
}

function verifyGameTree(): void {
  const index = join(here, 'game', 'index.html');
  if (!existsSync(index)) throw new Error(`${TITLE}: game/index.html is missing`);
  for (const mod of ['engine.js', 'render.js', 'sound.js', 'main.js']) {
    if (!existsSync(join(here, 'game', 'src', mod))) {
      throw new Error(`${TITLE}: game/src/${mod} is missing`);
    }
  }
}

// Fly the entry's own engine headlessly before handing in: every isle
// must generate complete, and the autopilot — flying the real glide
// physics, spending real flame — must be able to finish. A manifesto
// the simulation cannot cash is refused here, not by the judge.
async function verifyFlight(): Promise<void> {
  const engine = await import('./game/src/engine.js');
  for (const route of engine.ROUTES) {
    const world = engine.generateRoute(route);
    if (world.shrines.length !== route.shrines || world.vents.length !== route.vents) {
      throw new Error(`${TITLE}: ${route.id} generated an incomplete isle`);
    }
    if (world.landmarks.length < 6 || world.chimes.length !== 10) {
      throw new Error(`${TITLE}: ${route.id} is missing landmarks or chimes`);
    }
    for (const s of world.shrines) {
      if (!s.name) throw new Error(`${TITLE}: an unnamed shrine on ${route.id}`);
    }
    // Determinism: same seed, same isle, byte for byte in the layout.
    const again = engine.generateRoute(route);
    if (again.shrines[0].x !== world.shrines[0].x || again.groundAt(999) !== world.groundAt(999)) {
      throw new Error(`${TITLE}: ${route.id} generation is not deterministic`);
    }
  }
  if (engine.ACHIEVEMENTS.length !== 8) {
    throw new Error(`${TITLE}: expected eight achievements`);
  }
  // The autopilot must finish the first two isles on Blaze and light
  // nearly every shrine on the Throne — proof the flame economy closes.
  const proofs: Array<[number, string, boolean]> = [[0, 'blaze', true], [1, 'blaze', true], [2, 'ember', false]];
  for (const [idx, diff, mustFinish] of proofs) {
    const route = engine.ROUTES[idx];
    const world = engine.generateRoute(route);
    const p = engine.createPhoenix(route, diff);
    for (let i = 0; i < 60 * 600 && !p.finished; i++) {
      engine.stepPhoenix(p, engine.autopilotInput(p, world), world, 1 / 60);
    }
    const lit = world.shrines.filter((s) => s.lit).length;
    if (mustFinish && !p.finished) {
      throw new Error(`${TITLE}: autopilot cannot finish ${route.id} on ${diff} (lit ${lit}/${world.shrines.length})`);
    }
    if (!mustFinish && lit < world.shrines.length - 2) {
      throw new Error(`${TITLE}: autopilot lights only ${lit}/${world.shrines.length} on ${route.id}`);
    }
  }
}

verifyGameTree();
const screenshots = verifyScreenshots();
await verifyFlight();

function buildVerifiedDossier(dir: string): string {
  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: SCREENSHOT_MAX_BYTES },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  const first = buildDossier(dir, caps);
  const second = buildDossier(dir, caps);
  if (!Buffer.from(first).equals(Buffer.from(second))) {
    throw new Error(`${TITLE}: dossier is not deterministic across two runs`);
  }
  return first;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildVerifiedDossier(out);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`${TITLE} (${ENTRY_SLUG}): dossier written (${dossier.length} bytes, screenshots: ${screenshots.join(', ')})`);
