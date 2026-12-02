const W = 1280;
const H = 720;

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

export function renderGame(ctx, game) {
  const { camera = 0 } = game;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#160f1b');
  sky.addColorStop(0.52, '#361a1c');
  sky.addColorStop(0.77, '#68271c');
  sky.addColorStop(1, '#e44b1e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  drawBackground(ctx, game);
  ctx.save();
  ctx.translate(-camera, 0);
  drawWorld(ctx, game);
  ctx.restore();

  if (game.status !== 'start') {
    drawHud(ctx, game);
    if (game.status === 'playing') drawAim(ctx, game);
  }
  if (game.status !== 'playing') drawOverlay(ctx, game);
}

function drawBackground(ctx, game) {
  const camera = game.camera || 0;
  const glow = ctx.createRadialGradient(840 - camera * 0.08, 430, 8, 840 - camera * 0.08, 430, 480);
  glow.addColorStop(0, '#ff762b42');
  glow.addColorStop(1, '#ff762b00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  for (let layer = 0; layer < 3; layer++) {
    const parallax = camera * (0.12 + layer * 0.11);
    ctx.beginPath();
    ctx.moveTo(0, 425 + layer * 35);
    for (let x = -100; x <= W + 100; x += 38) {
      const y = 425 + layer * 35 + Math.sin((x + parallax) * 0.008 + layer * 1.8) * (23 + layer * 9) + Math.sin((x + parallax) * 0.021) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fillStyle = ['#251820', '#211519', '#1b1217'][layer];
    ctx.fill();
    ctx.strokeStyle = ['#66352a', '#492820', '#361e1b'][layer];
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (let i = 0; i < 36; i++) {
    const x = ((i * 181 - camera * 0.18) % (W + 80) + W + 80) % (W + 80);
    const y = 120 + ((i * 73) % 310);
    ctx.globalAlpha = 0.24 + 0.2 * Math.sin(game.elapsed * 2 + i);
    ctx.fillStyle = i % 3 ? '#ff8b45' : '#f7d8a1';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawWorld(ctx, game) {
  drawLava(ctx, game);
  drawPlatforms(ctx, game);
  for (const vent of game.vents) drawVent(ctx, vent, game);
  for (const gear of game.gears) drawGear(ctx, gear, game);
  drawFinish(ctx, game.level.worldWidth - 68, 410, game.elapsed);
  if (game.gustWarning || game.gustActive) drawWind(ctx, game);
  drawProjectiles(ctx, game.projectiles);
  drawParticles(ctx, game.particles);
  drawPlayer(ctx, game.player, game.elapsed);
}

function drawLava(ctx, game) {
  const wave = game.elapsed * 1.2;
  const lava = ctx.createLinearGradient(0, 575, 0, 720);
  lava.addColorStop(0, '#ff7730');
  lava.addColorStop(0.3, '#d9401e');
  lava.addColorStop(1, '#4d191a');
  ctx.fillStyle = lava;
  ctx.beginPath();
  ctx.moveTo(-100, 635);
  for (let x = -100; x <= game.level.worldWidth + 100; x += 38) {
    ctx.lineTo(x, 615 + Math.sin(x * 0.018 + wave) * 9 + Math.sin(x * 0.043 - wave * 1.6) * 4);
  }
  ctx.lineTo(game.level.worldWidth + 120, H);
  ctx.lineTo(-100, H);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 45; i++) {
    const x = (i * 173 + wave * 20) % game.level.worldWidth;
    const y = 644 + Math.sin(wave * 2 + i * 7) * 30;
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(wave + i);
    ctx.fillStyle = '#ffcc75';
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + (i % 3), 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlatforms(ctx, game) {
  for (const [x, y, width] of game.level.platforms) {
    const rock = ctx.createLinearGradient(x, y, x, y + 100);
    rock.addColorStop(0, '#413137');
    rock.addColorStop(0.12, '#292027');
    rock.addColorStop(1, '#171317');
    ctx.fillStyle = rock;
    ctx.fillRect(x, y, width, 180);
    ctx.fillStyle = '#c26740';
    ctx.fillRect(x, y, width, 3);
    ctx.fillStyle = '#ffb162';
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x + 18, y + 2, Math.min(42, width - 25), 2);
    ctx.globalAlpha = 1;
    for (let i = 0; i < Math.floor(width / 90); i++) {
      const crackX = x + 36 + i * 89;
      ctx.strokeStyle = '#75534a55';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(crackX, y + 34);
      ctx.lineTo(crackX + 8, y + 44);
      ctx.lineTo(crackX + 3, y + 58);
      ctx.stroke();
    }
  }
}

function drawGear(ctx, gear, game) {
  const { x, y, radius, angle } = gear;
  ctx.save();
  ctx.translate(x, y);
  if (gear.shake > 0) ctx.translate(Math.sin(game.elapsed * 90) * gear.shake * 14, 0);
  ctx.rotate(angle);
  ctx.shadowBlur = gear.frozen > 0 ? 24 : 14;
  ctx.shadowColor = gear.frozen > 0 ? '#bcefff' : '#ff552c';
  ctx.fillStyle = '#21191d';
  ctx.strokeStyle = gear.frozen > 0 ? '#adf0ff' : '#bd5237';
  ctx.lineWidth = 3;
  const teeth = 20;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = i * Math.PI / teeth;
    const r = i % 2 ? radius * 0.86 : radius;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (!i) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#59444a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = gear.frozen > 0 ? '#e5f7f2' : '#413034';
  ctx.strokeStyle = gear.frozen > 0 ? '#f5ffff' : '#a14c37';
  ctx.lineWidth = 2;
  const spokes = 8;
  for (let i = 0; i < spokes; i++) {
    ctx.save();
    ctx.rotate(i * Math.PI * 2 / spokes);
    ctx.fillRect(-6, -radius * 0.7, 12, radius * 1.4);
    ctx.strokeRect(-6, -radius * 0.7, 12, radius * 1.4);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#201619';
  ctx.fill();
  ctx.strokeStyle = gear.frozen > 0 ? '#dafaff' : '#ff8960';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  const sectorHalf = gear.gaps === 2 ? 0.37 : 0.22;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const safeGapDirections = gear.gaps === 2 ? [0, Math.PI] : [0];
  for (const direction of safeGapDirections) {
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.98, direction - sectorHalf, direction + sectorHalf);
    ctx.arc(0, 0, radius * 0.78, direction + sectorHalf, direction - sectorHalf, true);
    ctx.closePath();
    ctx.fillStyle = gear.frozen > 0 ? '#bbf4ff' : '#bdffcf';
    ctx.globalAlpha = gear.safe ? 0.95 : 0.13;
    ctx.fill();
    ctx.strokeStyle = '#faffdf';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawAssembly(ctx, gear, game);
  if (gear.frozen > 0) {
    ctx.save();
    ctx.strokeStyle = '#baf5ff';
    ctx.globalAlpha = 0.52 + Math.sin(game.elapsed * 9) * 0.16;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * gear.frozen / gear.freezeDuration);
    ctx.stroke();
    ctx.globalAlpha = 0.15;
    ctx.beginPath();
    ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawAssembly(ctx, gear, game) {
  const { assemblyX: x, assemblyY: y } = gear;
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 3, x, y, 28);
  glow.addColorStop(0, gear.frozen > 0 ? '#f6ffff' : '#ffcf88');
  glow.addColorStop(0.23, '#ffb05b');
  glow.addColorStop(1, '#ff602000');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#282025';
  ctx.strokeStyle = gear.frozen > 0 ? '#e3ffff' : '#d88b5d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#fff1cb';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 5 + Math.sin(game.elapsed * 5) * 1.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#dec8af';
  ctx.font = '9px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STROBE', x, y - 21);
  ctx.restore();
}

function drawVent(ctx, vent, game) {
  const { x, y, crusted } = vent;
  ctx.save();
  if (!crusted) {
    ctx.shadowColor = '#ff8444';
    ctx.shadowBlur = 24;
    const plume = ctx.createLinearGradient(x, y - 74, x, y);
    plume.addColorStop(0, '#ffd88500');
    plume.addColorStop(0.7, '#ff8c5433');
    plume.addColorStop(1, '#ff9c6a88');
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.quadraticCurveTo(x - 28, y - 43, x + Math.sin(game.elapsed * 5) * 15, y - 71);
    ctx.quadraticCurveTo(x + 34, y - 37, x + 15, y);
    ctx.fill();
  }
  ctx.fillStyle = '#181418';
  ctx.strokeStyle = crusted ? '#d2bc9e' : '#ff7445';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (crusted) {
    ctx.fillStyle = '#887771';
    roundedRect(ctx, x - 16, y - 5, 32, 9, 4);
    ctx.fill();
    ctx.strokeStyle = '#ddd0b6';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffad57';
    ctx.beginPath();
    ctx.ellipse(x, y - 1, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, player, elapsed) {
  const { x, y, radius } = player;
  if (player.invulnerable > 0 && Math.floor(elapsed * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(player.vx * 0.0016);
  ctx.shadowColor = '#ff9858';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#f6d4ad';
  ctx.strokeStyle = '#fff1d2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#322329';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffc17a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff4d4';
  ctx.beginPath();
  ctx.arc(3, -3, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawProjectiles(ctx, projectiles) {
  for (const shot of projectiles) {
    ctx.save();
    ctx.strokeStyle = '#fff1bd';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ffe0a0';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(shot.x - shot.vx * 0.025, shot.y - shot.vy * 0.025);
    ctx.lineTo(shot.x, shot.y);
    ctx.stroke();
    ctx.fillStyle = '#fff9e8';
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, particles) {
  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWind(ctx, game) {
  const strength = game.gustActive ? 1 : 0.45;
  ctx.save();
  ctx.strokeStyle = game.gustActive ? '#ffc990' : '#a7c7cf';
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = game.gustActive ? 0.34 : 0.19;
  for (let i = 0; i < 32; i++) {
    const x = (game.elapsed * 160 * strength + i * 52) % (game.level.worldWidth + 120) - 60;
    const y = 160 + ((i * 97) % 340);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 28 - strength * 24, y + 4 + Math.sin(game.elapsed * 5 + i) * 4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFinish(ctx, x, y, elapsed) {
  ctx.save();
  const glow = ctx.createRadialGradient(x, y - 36, 4, x, y - 36, 61);
  glow.addColorStop(0, '#c6fff590');
  glow.addColorStop(1, '#7bf4df00');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 65, y - 105, 130, 130);
  ctx.strokeStyle = '#a4f6df';
  ctx.lineWidth = 5;
  ctx.shadowColor = '#8affdd';
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.ellipse(x, y - 39, 23 + Math.sin(elapsed * 4) * 2, 39 + Math.sin(elapsed * 4) * 3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#d7fff2';
  ctx.font = '9px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', x, y - 94);
  ctx.restore();
}

function drawHud(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#140f16e8';
  ctx.strokeStyle = '#725146';
  ctx.lineWidth = 1;
  roundedRect(ctx, 22, 18, 1236, 70, 10);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ff9161';
  ctx.font = '10px "DM Mono", monospace';
  ctx.fillText(`STAGE 0${game.levelIndex + 1} / 03`, 43, 41);
  ctx.fillStyle = '#f0e2d5';
  ctx.font = '600 17px "Barlow Condensed", sans-serif';
  ctx.fillText(game.level.name.toUpperCase(), 43, 66);

  const timer = formatTime(game.elapsed);
  const timerX = 440;
  ctx.fillStyle = '#a58c80';
  ctx.font = '9px "DM Mono", monospace';
  ctx.fillText('RACE TIME', timerX, 40);
  ctx.fillStyle = game.elapsed > game.level.par ? '#ff8668' : '#f6e5cb';
  ctx.font = '21px "DM Mono", monospace';
  ctx.fillText(timer, timerX, 66);
  ctx.fillStyle = '#927e74';
  ctx.font = '9px "DM Mono", monospace';
  ctx.fillText(`PAR ${formatTime(game.level.par)}`, timerX + 104, 63);

  const nearest = game.gears.reduce((best, gear) => Math.abs(gear.x - game.player.x) < Math.abs(best.x - game.player.x) ? gear : best, game.gears[0]);
  ctx.fillStyle = '#a58c80';
  ctx.font = '9px "DM Mono", monospace';
  ctx.fillText('SHUTTER', 687, 40);
  ctx.fillStyle = '#241a1e';
  roundedRect(ctx, 687, 51, 142, 8, 4);
  ctx.fill();
  const recharge = 1 - game.shutterCooldown / 0.62;
  ctx.fillStyle = nearest && nearest.frozen > 0 ? '#adf1ec' : '#ffad66';
  roundedRect(ctx, 687, 51, 142 * Math.max(0, Math.min(1, recharge)), 8, 4);
  ctx.fill();
  ctx.fillStyle = '#c6ac98';
  ctx.fillText(game.shutterCooldown > 0 ? `RECHARGE ${game.shutterCooldown.toFixed(1)}s` : nearest && nearest.frozen > 0 ? `LOCK ${nearest.frozen.toFixed(1)}s` : 'READY // FIRE', 687, 76);

  ctx.fillStyle = '#a58c80';
  ctx.font = '9px "DM Mono", monospace';
  ctx.fillText('THERMAL GUST', 873, 40);
  ctx.fillStyle = '#241a1e';
  roundedRect(ctx, 873, 51, 156, 8, 4);
  ctx.fill();
  const gust = game.gustActive ? 1 : game.gustWarning ? 0.55 + Math.sin(game.elapsed * 16) * 0.13 : 0.12;
  ctx.fillStyle = game.gustActive ? '#ff704d' : '#e5ae6a';
  roundedRect(ctx, 873, 51, 156 * gust, 8, 4);
  ctx.fill();
  ctx.fillStyle = game.gustActive ? '#ff9b7c' : '#c6ac98';
  ctx.fillText(game.gustActive ? 'ACTIVE // BRACE' : game.gustWarning ? `INCOMING // ${(7 - game.gustClock).toFixed(1)}s` : 'CALM', 873, 76);

  ctx.fillStyle = '#a58c80';
  ctx.font = '9px "DM Mono", monospace';
  ctx.fillText('INTEGRITY', 1082, 40);
  for (let i = 0; i < 3; i++) {
    const x = 1087 + i * 31;
    ctx.beginPath();
    ctx.arc(x, 63, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < game.player.integrity ? '#ff9067' : '#46363a';
    ctx.fill();
    ctx.strokeStyle = i < game.player.integrity ? '#ffd0a1' : '#635054';
    ctx.stroke();
  }
  ctx.restore();
}

function drawAim(ctx, game) {
  const nearest = game.gears.reduce((best, gear) => Math.abs(gear.x - game.player.x) < Math.abs(best.x - game.player.x) ? gear : best, game.gears[0]);
  const point = game.mouseMoved
    ? game.pointer
    : { x: nearest.assemblyX - game.camera + game.keyboardAim.x, y: nearest.assemblyY + game.keyboardAim.y };
  ctx.save();
  ctx.strokeStyle = '#fff0d2';
  ctx.fillStyle = '#fff0d2';
  ctx.shadowColor = '#ffbd76';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(point.x, point.y, 8, 0, Math.PI * 2);
  ctx.moveTo(point.x - 13, point.y);
  ctx.lineTo(point.x - 5, point.y);
  ctx.moveTo(point.x + 5, point.y);
  ctx.lineTo(point.x + 13, point.y);
  ctx.moveTo(point.x, point.y - 13);
  ctx.lineTo(point.x, point.y - 5);
  ctx.moveTo(point.x, point.y + 5);
  ctx.lineTo(point.x, point.y + 13);
  ctx.stroke();
  ctx.restore();
}

function drawOverlay(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#100a10aa';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  const start = game.status === 'start';
  const complete = game.status === 'complete';
  const victory = game.status === 'victory';
  const title = start ? 'A BRIGHT IDEA.' : complete ? 'GAP CLEARED.' : victory ? 'CALDERA CONQUERED.' : 'RACE ENDED.';
  ctx.fillStyle = '#ffb277';
  ctx.font = '10px "DM Mono", monospace';
  ctx.fillText(start ? 'VOLCANIC FIELD TRIAL // 0556' : victory ? 'ALL THREE TRIALS COMPLETE' : complete ? `STAGE 0${game.levelIndex + 1} COMPLETE` : 'TOKEN INTEGRITY LOST', W / 2, 249);
  ctx.fillStyle = '#fff1e0';
  ctx.font = '800 59px "Barlow Condensed", sans-serif';
  ctx.fillText(title, W / 2, 317);
  ctx.fillStyle = '#d0b9a7';
  ctx.font = '13px "DM Mono", monospace';
  if (start) {
    ctx.fillText('Read the safe gap. Fire the strobe. Run the bridge.', W / 2, 353);
    ctx.fillText('A / D move     W hop     AIM + CLICK flash     R restart', W / 2, 379);
  } else if (complete || victory) {
    const rating = game.elapsed <= game.level.par ? 'PAR TIME BEATEN // GOLD' : 'TRIAL COMPLETE // SILVER';
    ctx.fillText(`${formatTime(game.elapsed)}     •     PAR ${formatTime(game.level.par)}     •     ${rating}`, W / 2, 357);
    if (complete) ctx.fillText('Next stage is ready when you are.', W / 2, 382);
  } else {
    ctx.fillText('The magma claimed the run. Your best race starts over.', W / 2, 359);
    ctx.fillText('Press R to try this stage again.', W / 2, 384);
  }
  if (start || complete || victory) {
    ctx.fillStyle = '#ff895a';
    roundedRect(ctx, W / 2 - 107, 418, 214, 45, 7);
    ctx.fill();
    ctx.fillStyle = '#1c1114';
    ctx.font = '700 14px "Barlow Condensed", sans-serif';
    ctx.fillText(start ? 'START THE RUN  →' : complete ? 'NEXT STAGE  →' : 'RACE AGAIN  →', W / 2, 447);
    ctx.fillStyle = '#cab3a2';
    ctx.font = '10px "DM Mono", monospace';
    ctx.fillText('CLICK ANYWHERE OR PRESS ENTER', W / 2, 493);
  }
  ctx.restore();
}

function formatTime(seconds) {
  const time = Math.max(0, seconds);
  return `${Math.floor(time / 60).toString().padStart(2, '0')}:${(time % 60).toFixed(1).padStart(4, '0')}`;
}
