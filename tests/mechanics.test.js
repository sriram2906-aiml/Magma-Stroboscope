import assert from 'node:assert/strict';
import test from 'node:test';
import { createGear, createPlayer } from '../js/entities.js';
import { LEVELS } from '../js/levels.js';
import { makeVentInstances, updatePhysics } from '../js/physics.js';

function createGame(level, levelIndex = 0) {
  return {
    level,
    levelIndex,
    player: createPlayer(level.startX, 410),
    gears: level.gears.map(createGear),
    vents: makeVentInstances(level.vents),
    projectiles: [],
    particles: [],
    elapsed: 0,
    gustClock: 0,
    gustWarning: false,
    gustActive: false,
    status: 'playing',
    emit() {}
  };
}

test('defines three distinct race stages with increasing pressure', () => {
  assert.equal(LEVELS.length, 3);
  assert.equal(LEVELS[0].gusts, false);
  assert.equal(LEVELS[1].gusts, true);
  assert.equal(LEVELS[2].movingVents, true);
  assert.ok(LEVELS[2].gears.some(gear => gear.speed < 0));
});

test('every gap between track platforms is spanned by a gear', () => {
  for (const level of LEVELS) {
    const platforms = level.platforms
      .map(([x, , width]) => [x, x + width])
      .sort((left, right) => left[0] - right[0]);
    for (let index = 1; index < platforms.length; index++) {
      const gapStart = platforms[index - 1][1];
      const gapEnd = platforms[index][0];
      if (gapEnd <= gapStart) continue;
      const bridge = level.gears.find(gear => gear.x + gear.radius >= gapStart && gear.x - gear.radius <= gapEnd);
      assert.ok(bridge,
        `${level.name} has an unbridged gap from ${gapStart} to ${gapEnd}`);
      assert.ok(Math.abs(bridge.x - (gapStart + gapEnd) / 2) <= 10,
        `${level.name} has an off-center gear at ${bridge.x}`);
    }
  }
});

test('steering accelerates the racer along the track', () => {
  const game = createGame(LEVELS[0]);
  updatePhysics(game, 1 / 60, { axis: 1, hopping: false });
  assert.ok(game.player.x > LEVELS[0].startX);
  assert.ok(game.player.vx > 0);
});

test('a jump pressed just after leaving a ledge uses the short coyote window', () => {
  const narrowLedge = { ...LEVELS[0], worldWidth: 500, platforms: [[0, 410, 80]], gears: [], vents: [] };
  const game = createGame(narrowLedge);
  game.player.x = 90;

  updatePhysics(game, 0.04, { axis: 1, hopping: false });
  assert.equal(game.player.grounded, false);
  updatePhysics(game, 0.04, { axis: 0, hopping: true });

  assert.ok(game.player.vy < 0);
  assert.equal(game.player.coyote, 0);
});

test('the finish portal only completes a grounded landing', () => {
  const game = createGame(LEVELS[2], 2);
  game.player.x = LEVELS[2].worldWidth - 68;
  game.player.y = 220;
  game.player.grounded = false;
  updatePhysics(game, 0, { axis: 0, hopping: false });
  assert.equal(game.status, 'playing');

  game.player.y = 410 - game.player.radius;
  game.player.grounded = true;
  updatePhysics(game, 0, { axis: 0, hopping: false });
  assert.equal(game.status, 'complete');
});

test('a shutter impact freezes its gear and the lock decays', () => {
  const game = createGame(LEVELS[0]);
  const gear = game.gears[0];
  gear.angle = 0.1;
  game.projectiles.push({
    x: gear.assemblyX,
    y: gear.assemblyY,
    vx: 0,
    vy: 0,
    life: 1
  });

  updatePhysics(game, 1 / 60, { axis: 0, hopping: false });
  assert.equal(gear.frozen, gear.freezeDuration);
  assert.equal(gear.safe, true);

  for (let i = 0; i < 25; i++) updatePhysics(game, 0.04, { axis: 0, hopping: false });
  assert.ok(gear.frozen < 2 && gear.frozen > 1.9);

  for (let i = 0; i < 50; i++) updatePhysics(game, 0.04, { axis: 0, hopping: false });
  assert.equal(gear.frozen, 0);
});

test('a fast shutter disc cannot tunnel through a stroboscope assembly', () => {
  const game = createGame(LEVELS[0]);
  const gear = game.gears[0];
  game.projectiles.push({
    x: gear.assemblyX - 100,
    y: gear.assemblyY,
    vx: 5000,
    vy: 0,
    life: 1
  });

  updatePhysics(game, 0.04, { axis: 0, hopping: false });
  assert.equal(gear.frozen, gear.freezeDuration);
  assert.equal(game.projectiles.length, 0);
});

test('single-gap and dual-gap gears expose only their intended boarding sectors', () => {
  const singleGap = createGear({ ...LEVELS[0].gears[0], speed: 0 });
  const dualGap = createGear({ ...LEVELS[1].gears[1], speed: 0 });
  const game = createGame(LEVELS[0]);
  game.gears = [singleGap, dualGap];

  singleGap.angle = Math.PI;
  dualGap.angle = Math.PI;
  updatePhysics(game, 0, { axis: 0, hopping: false });
  assert.equal(singleGap.safe, false);
  assert.equal(dualGap.safe, true);
});

test('crosswind stages telegraph gusts before they activate', () => {
  const game = createGame(LEVELS[1], 1);
  for (let i = 0; i < 140; i++) updatePhysics(game, 0.04, { axis: 0, hopping: false });
  assert.equal(game.gustWarning, true);
  assert.equal(game.gustActive, false);

  for (let i = 0; i < 40; i++) updatePhysics(game, 0.04, { axis: 0, hopping: false });
  assert.equal(game.gustActive, true);
});

test('a crusted vent blocks the incoming gust while an open ledge is pushed', () => {
  const level = LEVELS[1];
  const exposed = createGame(level, 1);
  const guarded = createGame(level, 1);
  exposed.gustClock = 7;
  guarded.gustClock = 7;
  const guardX = guarded.player.x + 70;
  guarded.vents = [{ x: guardX, xBase: guardX, y: 394, radius: 16, moving: false, phase: Math.PI / 2, crusted: true }];

  updatePhysics(exposed, 0.04, { axis: 0, hopping: false });
  updatePhysics(guarded, 0.04, { axis: 0, hopping: false });

  assert.equal(guarded.gustActive, true);
  assert.equal(guarded.vents[0].crusted, true);
  assert.ok(exposed.player.vx > guarded.player.vx);
});

test('finale vents move along their track and alternate between crust and plume', () => {
  const game = createGame(LEVELS[2], 2);
  const vent = game.vents.find(candidate => candidate.moving);
  vent.phase = 0;
  const startingX = vent.x;

  updatePhysics(game, 0.04, { axis: 0, hopping: false });
  assert.notEqual(vent.x, startingX);
  assert.equal(vent.crusted, true);

  for (let i = 0; i < 55; i++) updatePhysics(game, 0.04, { axis: 0, hopping: false });
  assert.equal(vent.crusted, false);
});
