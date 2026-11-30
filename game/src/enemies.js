// The night threat: wraiths that hunt outside the firelight, telegraph their
// attacks, and burn when dawn breaks. The brute is the night-3 escalation.
import { WRAITH, BRUTE, FIRE, SCORE } from './config.js';
import { nightWave } from './world.js';
import { makeRng } from './random.js';

export function createWraith(x, y, brute) {
  const base = brute ? BRUTE : WRAITH;
  return {
    x, y, brute: !!brute,
    radius: base.radius,
    hp: base.hp, maxHp: base.hp,
    speed: base.speed,
    damage: base.damage,
    windup: 0, // >0 while telegraphing an attack
    cooldown: 0,
    burning: 0, // seconds left of dawn burn
    hurtFlash: 0, // white hit-flash, decays in step (feedback bundle)
    dead: false,
    phase: ((x * 0.37 + y * 0.73) % (Math.PI * 2)), // deterministic weave offset
  };
}

export function spawnNightWave(world, enemies, night, rng) {
  // The canonical wave table lives in config (NIGHT_WAVES via nightWave) —
  // never hardcode the counts here, or a balance edit in config.js silently
  // does nothing (F-05). Identical output for every reachable night.
  const wave = nightWave(Math.max(1, night));
  const cx = world.fire.x; const cy = world.fire.y;
  for (let i = 0; i < wave.wraiths; i += 1) {
    const a = (i / wave.wraiths) * Math.PI * 2 + rng() * 0.6;
    const r = FIRE.lightRadius + 120 + rng() * 220;
    enemies.push(createWraith(cx + Math.cos(a) * r, cy + Math.sin(a) * r, false));
  }
  for (let i = 0; i < wave.brutes; i += 1) {
    const a = rng() * Math.PI * 2;
    const r = FIRE.lightRadius + 260;
    enemies.push(createWraith(cx + Math.cos(a) * r, cy + Math.sin(a) * r, true));
  }
  return wave.wraiths + wave.brutes;
}

export function stepEnemies(enemies, world, player, dt, onEvent) {
  const fire = world.fire;
  for (const e of enemies) {
    if (e.dead) continue;
    if (e.cooldown > 0) e.cooldown -= dt;
    if (e.hurtFlash > 0) e.hurtFlash -= dt;
    // Dawn burns wraiths where they stand.
    if (e.burning > 0) {
      e.burning -= dt;
      e.hp -= 55 * dt;
      if (e.hp <= 0) {
        e.dead = true;
        onEvent({ type: 'wraithBurned', brute: e.brute, x: e.x, y: e.y });
      }
      continue;
    }
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const distPlayer = Math.hypot(dx, dy);
    const distFire = Math.hypot(e.x - fire.x, e.y - fire.y);
    const fireLit = fire.lit;
    // Fences block: a wraith that touches a fence chews it instead of passing.
    let blocked = false;
    for (const f of world.fences) {
      if (f.hp > 0 && Math.hypot(e.x - f.x, e.y - f.y) < e.radius + 26) {
        blocked = true;
        if (e.cooldown <= 0) {
          e.cooldown = 1.2;
          f.hp -= 1;
          onEvent({ type: 'fenceHit', x: f.x, y: f.y });
        }
        break;
      }
    }
    // Traps bite: an armed trap wounds a wraith that steps on it.
    for (const t of world.traps) {
      if (t.armed && Math.hypot(e.x - t.x, e.y - t.y) < e.radius + 18) {
        t.armed = false;
        e.hp -= 45;
        e.hurtFlash = 0.25;
        onEvent({ type: 'trap', x: t.x, y: t.y });
        if (e.hp <= 0) { e.dead = true; onEvent({ type: 'wraithSlain', brute: e.brute, score: e.brute ? SCORE.bruteSlain : SCORE.wraithSlain, x: e.x, y: e.y }); }
      }
    }
    if (e.dead) continue;
    // Firelight repels: inside the lit circle a wraith backs away — but the
    // brute does NOT fear the fire (R1). It is the one enemy that can reach a
    // player standing at the hearth, so "stand at the fire forever" is no
    // longer a dominant no-counter meta. Fences still block brutes (below).
    if (fireLit && !e.brute && distFire < FIRE.lightRadius) {
      const away = Math.atan2(e.y - fire.y, e.x - fire.x);
      e.x += Math.cos(away) * e.speed * 0.8 * dt;
      e.y += Math.sin(away) * e.speed * 0.8 * dt;
      continue;
    }
    if (blocked) continue;
    if (e.windup > 0) {
      e.windup -= dt;
      if (e.windup <= 0 && distPlayer < 78) {
        // Attack lands — unless the player stepped out of range mid-windup.
        onEvent({ type: 'playerHurt', damage: e.damage, x: e.x, y: e.y });
        e.cooldown = e.brute ? BRUTE.attackCooldown : WRAITH.attackCooldown;
      }
      continue;
    }
    if (distPlayer < 64 && e.cooldown <= 0) {
      e.windup = e.brute ? BRUTE.attackWindup : WRAITH.attackWindup;
      onEvent({ type: 'wraithWindup', x: e.x, y: e.y });
      continue;
    }
    // Hunt the player, with a slow weave so the pack does not stack.
    e.phase += dt * 2;
    const weave = Math.sin(e.phase) * 0.5;
    const ang = Math.atan2(dy, dx) + weave * 0.3;
    e.x += Math.cos(ang) * e.speed * dt;
    e.y += Math.sin(ang) * e.speed * dt;
  }
  // Sweep the dead out of the list.
  for (let i = enemies.length - 1; i >= 0; i -= 1) {
    if (enemies[i].dead) enemies.splice(i, 1);
  }
}

export function damageEnemiesAt(enemies, x, y, radius, damage, onEvent) {
  for (const e of enemies) {
    if (e.dead) continue;
    if (Math.hypot(e.x - x, e.y - y) < radius + e.radius) {
      e.hp -= damage;
      e.hurtFlash = 0.25;
      // A hit knocks the wraith back out of the firelight's edge.
      const ang = Math.atan2(e.y - y, e.x - x);
      e.x += Math.cos(ang) * 26;
      e.y += Math.sin(ang) * 26;
      if (e.hp <= 0) {
        e.dead = true;
        onEvent({ type: 'wraithSlain', brute: e.brute, score: e.brute ? SCORE.bruteSlain : SCORE.wraithSlain, x: e.x, y: e.y });
      } else {
        onEvent({ type: 'wraithHit', x: e.x, y: e.y });
      }
    }
  }
}

export function burnAllAtDawn(enemies) {
  for (const e of enemies) e.burning = 2.5;
}
