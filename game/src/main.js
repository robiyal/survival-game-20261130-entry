// EMBERFALL: Last Hearth — the game object. One step() advances the whole world
// (player, fire, wraiths, clock); the renderer draws whatever state it finds.
import { VIEW, SCORE, PLAYER } from './config.js';
import { createWorld, stepWorld, phaseOf } from './world.js';
import { createPlayer, stepPlayer, hurtPlayer } from './player.js';
import { spawnNightWave, stepEnemies, damageEnemiesAt, burnAllAtDawn } from './enemies.js';
import { craft, cookAtFire } from './crafting.js';
import { render } from './render.js';
import { createInput, attachInput, clearEdgeTriggers } from './input.js';
import { createAudio, playSound, toggleMute, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';
import { makeRng } from './random.js';

export function createGame(seed) {
  const game = {
    seed: seed || 7,
    world: null,
    player: null,
    enemies: [],
    input: createInput(),
    audio: createAudio(),
    mode: 'title', // title | play | over
    craftOpen: false,
    banner: null,
    bannerT: 0,
    score: 0,
    nightSpawned: false,
    prevPhase: 'day',
    elapsed: 0,
    fps: 60,
    frameCount: 0,
    frameTime: 0,
  };
  game.reset = (s) => resetGame(game, s || game.seed);
  game.step = (dt, input, silent) => stepGame(game, dt, input, silent);
  game.showBanner = (text, sub, seconds) => {
    game.banner = { text, sub };
    game.bannerT = seconds || 3;
  };
  resetGame(game, game.seed);
  return game;
}

function resetGame(game, seed) {
  game.seed = seed;
  game.world = createWorld(seed);
  game.player = createPlayer(game.world.fire.x + 10, game.world.fire.y + 130);
  game.enemies = [];
  game.score = 0;
  game.mode = 'title';
  game.craftOpen = false;
  game.banner = null;
  game.bannerT = 0;
  game.nightSpawned = false;
  game.prevPhase = phaseOf(game.world.time);
  game.elapsed = 0;
}

function onEvent(game, ev) {
  const p = game.player;
  if (ev.type === 'harvest') { playSound(game.audio, 'harvest'); }
  else if (ev.type === 'chop') { playSound(game.audio, 'chop'); }
  else if (ev.type === 'attack') {
    const reach = p.hasSpear ? PLAYER.attackRange + 60 : PLAYER.attackRange;
    const dmg = p.hasSpear ? PLAYER.attackDamage + 22 : PLAYER.attackDamage;
    damageEnemiesAt(game.enemies, p.x + p.facing * 60, p.y, reach, dmg, (e2) => onEvent(game, e2));
    playSound(game.audio, 'chop');
  } else if (ev.type === 'wraithSlain') {
    game.score += ev.score || 0;
    playSound(game.audio, 'pickup');
  } else if (ev.type === 'wraithBurned') {
    game.score += ev.brute ? SCORE.bruteSlain : SCORE.wraithSlain;
  } else if (ev.type === 'playerHurt') {
    hurtPlayer(p, ev.damage);
    playSound(game.audio, 'hurt');
    if (p.dead) game.mode = 'over';
  } else if (ev.type === 'fenceHit') { playSound(game.audio, 'chop'); }
  else if (ev.type === 'trap') { playSound(game.audio, 'hurt'); }
  else if (ev.type === 'eat') { playSound(game.audio, 'eat'); }
  else if (ev.type === 'feed') { playSound(game.audio, 'fire'); }
}

function stepGame(game, dt, input, silent) {
  if (game.mode !== 'play') return;
  game.elapsed += dt;
  const prevPhase = phaseOf(game.world.time);
  stepWorld(game.world, dt);
  const phase = phaseOf(game.world.time);
  // Dusk: the wave arrives as the light dies.
  if (phase === 'night' && prevPhase !== 'night' && !game.nightSpawned) {
    game.nightSpawned = true;
    const rng = makeRng(game.seed * 1000 + game.world.night);
    spawnNightWave(game.world, game.enemies, game.world.night, rng);
    game.showBanner(`MALAM ${game.world.night} — BERTAHANLAH`, 'Tetap di dekat api · Wraith takut cahaya', 4);
    if (!silent) playSound(game.audio, 'night');
  }
  // Dawn: the night is survived — burn the wraiths, pay the harvest bonus.
  if (phase === 'day' && prevPhase === 'night') {
    burnAllAtDawn(game.enemies);
    game.world.nightsSurvived += 1;
    game.score += SCORE.nightSurvived;
    game.world.night += 1;
    game.nightSpawned = false;
    game.world.dawnBonus = SCORE.dawnHarvest;
    game.player.hunger = Math.min(100, game.player.hunger + 18);
    game.player.health = Math.min(100, game.player.health + 12);
    game.showBanner('FAJAR — PANEN BONUS +6', `Malam ${game.world.nightsSurvived} selamat · Wraith terbakar`, 4);
    if (!silent) playSound(game.audio, 'dawn');
  }
  if (phase === 'dusk' && prevPhase === 'day') {
    game.showBanner('SENJA — MALAM SEGERA TIBA', 'Beri makan api · Siapkan tombak', 3);
  }
  stepPlayer(game.player, game.world, input, dt, (ev) => onEvent(game, ev));
  stepEnemies(game.enemies, game.world, game.player, dt, (ev) => onEvent(game, ev));
  if (game.bannerT > 0) {
    game.bannerT -= dt;
    if (game.bannerT <= 0) game.banner = null;
  }
  if (game.player.dead && game.mode === 'play') game.mode = 'over';
  // Craft menu keys are edge-triggered by the caller (see boot()).
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = parseInt(params.get('seed') || '7', 10) || 7;
  const game = createGame(seed);
  window.__game = game;
  window.__gameReady = false;

  attachInput(game.input, canvas, {
    onMute: () => toggleMute(game.audio),
    onRestart: () => { if (game.mode === 'over') { game.reset(game.seed); game.mode = 'play'; } },
    onStart: () => {
      if (game.mode === 'title') { unlockAudio(game.audio); game.mode = 'play'; }
    },
    onClick: () => unlockAudio(game.audio),
  });

  if (shot) {
    // Screenshot mode: stage the scene synchronously, draw once, report ready.
    stageShot(shot, game);
    render(ctx, game);
    window.__shot = shot;
    window.__gameReady = true;
    return;
  }

  let last = performance.now();
  let acc = 0;
  const FIXED = 1 / 60;
  function frame(now) {
    const dtMs = now - last;
    last = now;
    game.frameTime = game.frameTime * 0.95 + dtMs * 0.05;
    game.fps = 1000 / Math.max(1, game.frameTime);
    game.frameCount += 1;
    // Edge triggers: craft menu, craft keys, cooking.
    if (game.input.menuToggle) game.craftOpen = !game.craftOpen;
    if (game.craftOpen && game.input.craftKey) {
      const ids = ['torch', 'spear', 'fence', 'trap'];
      const id = ids[game.input.craftKey - 1];
      if (id && craft(game.player, game.world, id)) playSound(game.audio, 'craft');
    }
    if (game.input.interact && game.craftOpen === false) {
      // E near the fire also cooks when food is raw and the fire is lit.
      if (cookAtFire(game.player, game.world)) playSound(game.audio, 'craft');
    }
    acc += Math.min(0.1, dtMs / 1000);
    while (acc >= FIXED) {
      stepGame(game, FIXED, game.input, false);
      acc -= FIXED;
    }
    clearEdgeTriggers(game.input);
    render(ctx, game);
    requestAnimationFrame(frame);
  }
  render(ctx, game);
  window.__gameReady = true;
  requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') boot();
