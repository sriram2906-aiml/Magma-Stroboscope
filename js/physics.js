import { createParticle, createVent } from './entities.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function updatePhysics(game, dt, controls) {
  const { player, level, gears } = game;
  const step = Math.min(dt, 0.04);

  game.elapsed += step;
  game.gustClock += step;
  game.gustWarning = level.gusts && game.gustClock >= 5.5 && game.gustClock < 7;
  game.gustActive = level.gusts && game.gustClock >= 7 && game.gustClock < 9.2;
  if (game.gustClock >= 9.2) game.gustClock = 0;

  for (const gear of gears) {
    gear.previousSafe = gear.safe;
    if (gear.frozen > 0) {
      gear.frozen = Math.max(0, gear.frozen - step);
      gear.flash = Math.max(0, gear.flash - step);
      gear.cooldown = Math.max(0, gear.cooldown - step);
    } else {
      gear.angle += gear.speed * step;
      gear.cooldown = Math.max(0, gear.cooldown - step);
      gear.flash = Math.max(0, gear.flash - step);
    }
    const phase = ((gear.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const distanceToFirstGap = Math.min(phase, Math.PI * 2 - phase);
    const distanceToSecondGap = Math.abs(phase - Math.PI);
    const distance = gear.gaps === 2 ? Math.min(distanceToFirstGap, distanceToSecondGap) : distanceToFirstGap;
    gear.safe = distance < (gear.gaps === 2 ? 0.39 : 0.23);
    gear.shake = Math.max(0, gear.shake - step);
  }

  for (const vent of game.vents) {
    vent.phase += step * (vent.moving ? 1.6 : 0.8);
    vent.x = vent.moving ? vent.xBase + Math.sin(vent.phase * 0.65) * 55 : vent.xBase;
    vent.crusted = !game.level.gusts || Math.sin(vent.phase) > -0.22;
  }

  for (const projectile of game.projectiles) {
    const previousX = projectile.x;
    const previousY = projectile.y;
    projectile.life -= step;
    projectile.x += projectile.vx * step;
    projectile.y += projectile.vy * step;
    const target = game.gears.find(gear =>
      distanceToSegmentSquared(gear.assemblyX, gear.assemblyY, previousX, previousY, projectile.x, projectile.y) <= 27 * 27);
    if (target && target.frozen <= 0) {
      target.frozen = target.freezeDuration;
      target.flash = 0.42;
      target.shake = 0;
      game.emit('flash', target.assemblyX, target.assemblyY);
      game.emit('lock');
      for (let i = 0; i < 13; i++) game.particles.push(createParticle(target.x, target.y, i % 2 ? '#ffd282' : '#f8f6df', (Math.random() - 0.5) * 150, (Math.random() - 0.5) * 150, 0.35 + Math.random() * 0.5, 2 + Math.random() * 3));
      projectile.life = 0;
    }
  }
  game.projectiles = game.projectiles.filter(projectile => projectile.life > 0);

  const acceleration = player.grounded ? 1120 : 670;
  player.vx += controls.axis * acceleration * step;
  const gustGuarded = game.vents.some(vent =>
    vent.crusted && vent.x >= player.x && vent.x - player.x < vent.radius + player.radius + 78);
  if (game.gustActive && !gustGuarded) {
    player.vx += 245 * step;
    if (player.grounded && !controls.hopping) player.vx += 100 * step;
  }
  if (player.grounded) player.coyote = 0.1;
  else player.coyote = Math.max(0, player.coyote - step);
  if (controls.hopping && (player.grounded || player.coyote > 0)) {
    player.vy = -425;
    player.grounded = false;
    player.coyote = 0;
    player.hopTime = 0.2;
    game.emit('hop');
  }
  player.hopTime = Math.max(0, player.hopTime - step);
  const drag = controls.axis ? 0.985 : 0.90;
  player.vx *= Math.pow(drag, step * 60);
  player.vx = clamp(player.vx, -285, 365);

  const previousBottom = player.y + player.radius;
  player.vy += 1150 * step;
  for (const vent of game.vents) {
    const distanceX = Math.abs(player.x - vent.x);
    if (distanceX < vent.radius + player.radius && Math.abs(player.y - vent.y) < 34) {
      if (vent.crusted) {
        if (player.vy > 0 && previousBottom <= vent.y + 3) player.vy = -35;
        if (player.vx > 0 && player.x < vent.x) player.vx = -Math.abs(player.vx) * 0.5;
        else if (player.vx < 0 && player.x > vent.x) player.vx = Math.abs(player.vx) * 0.5;
      } else {
        player.vy = -300;
        player.vx += player.x < vent.x ? -95 : 95;
        damagePlayer(game, vent.x, 'vent');
      }
    }
  }
  player.x += player.vx * step;
  player.y += player.vy * step;
  player.x = clamp(player.x, player.radius, level.worldWidth - player.radius);
  player.grounded = false;

  if (player.vy >= 0) {
    for (const [x, y, width] of level.platforms) {
      if (player.x + player.radius > x && player.x - player.radius < x + width && previousBottom <= y + 8 && player.y + player.radius >= y) {
        player.y = y - player.radius;
        player.vy = 0;
        player.grounded = true;
      }
    }
    for (const gear of gears) {
      const bridged = gear.frozen > 0 && gear.safe && Math.abs(player.x - gear.x) < gear.radius + player.radius;
      if (bridged && previousBottom <= gear.y + 8 && player.y + player.radius >= gear.y) {
        player.y = gear.y - player.radius;
        player.vy = 0;
        player.grounded = true;
      }
    }
  }

  for (const gear of gears) {
    const overlappingTrack = Math.abs(player.x - gear.x) < gear.radius * 0.68;
    const onTrack = Math.abs(player.y + player.radius - gear.y) < 22 && overlappingTrack;
    if (onTrack && !(gear.frozen > 0 && gear.safe) && player.invulnerable <= 0) {
      player.vx = player.x < gear.x ? -245 : 245;
      player.vy = -195;
      player.grounded = false;
      gear.shake = 0.25;
      damagePlayer(game, gear.x, 'gear');
    }
  }

  player.invulnerable = Math.max(0, player.invulnerable - step);
  if (player.y > 690) damagePlayer(game, player.x, 'fall', true);
  if (game.status === 'playing' && player.grounded && player.x >= level.worldWidth - 68) game.status = 'complete';

  for (const particle of game.particles) {
    particle.life -= step;
    particle.x += particle.vx * step;
    particle.y += particle.vy * step;
    particle.vx *= 0.99;
    particle.vy *= 0.99;
  }
  game.particles = game.particles.filter(particle => particle.life > 0);
}

function distanceToSegmentSquared(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return (px - x1) ** 2 + (py - y1) ** 2;
  const projection = clamp(((px - x1) * dx + (py - y1) * dy) / lengthSquared, 0, 1);
  const closestX = x1 + projection * dx;
  const closestY = y1 + projection * dy;
  return (px - closestX) ** 2 + (py - closestY) ** 2;
}

function damagePlayer(game, x, cause, forced = false) {
  const { player } = game;
  if (!forced && player.invulnerable > 0) return;
  player.integrity -= 1;
  game.emit(cause === 'fall' ? 'fall' : 'hit');
  player.invulnerable = 1.2;
  if (cause === 'fall' || player.integrity <= 0) {
    if (player.integrity <= 0) game.status = 'over';
    else {
      player.x = game.level.startX;
      player.y = 386;
      player.vx = 0;
      player.vy = 0;
      player.integrity = Math.max(0, player.integrity);
    }
  } else {
    player.x = clamp(x + (player.x < x ? -50 : 50), 16, game.level.worldWidth - 16);
  }
}

export function makeVentInstances(definitions) {
  return definitions.map(createVent);
}
