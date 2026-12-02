import { createAudio } from './audio.js';
import { createGear, createParticle, createPlayer } from './entities.js';
import { LEVELS } from './levels.js';
import { updatePhysics, makeVentInstances } from './physics.js';
import { renderGame } from './renderer.js';

const WIDTH = 1280;
const HEIGHT = 720;
const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
canvas.width = WIDTH;
canvas.height = HEIGHT;

const audio = createAudio();
const pressed = new Set();
const game = {
  levelIndex: 0,
  status: 'start',
  camera: 0,
  elapsed: 0,
  gustClock: 0,
  gustWarning: false,
  gustActive: false,
  shutterCooldown: 0,
  projectiles: [],
  particles: [],
  pointer: { x: WIDTH * 0.62, y: HEIGHT * 0.52, known: false },
  mouseMoved: false,
  keyboardAim: { x: 0, y: 0 },
  emit(name, x, y) {
    audio.play(name);
    if (name === 'flash' && Number.isFinite(x) && Number.isFinite(y)) {
      for (let i = 0; i < 16; i++) {
        const angle = Math.PI * 2 * i / 16;
        this.particles.push(createParticle(x, y, i % 2 ? '#f5ffff' : '#ffc776', Math.cos(angle) * 90, Math.sin(angle) * 90, 0.48, 2.5));
      }
    }
  }
};

function loadLevel(index, status = 'playing') {
  game.levelIndex = index;
  game.level = LEVELS[index];
  game.player = createPlayer(game.level.startX, 410);
  game.gears = game.level.gears.map(createGear);
  game.vents = makeVentInstances(game.level.vents);
  game.elapsed = 0;
  game.gustClock = 0;
  game.gustWarning = false;
  game.gustActive = false;
  game.shutterCooldown = 0;
  game.projectiles.length = 0;
  game.particles.length = 0;
  game.camera = 0;
  game.status = status;
}

loadLevel(0, 'start');

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * WIDTH / rect.width,
    y: (event.clientY - rect.top) * HEIGHT / rect.height
  };
}

function startOrAdvance() {
  audio.unlock();
  if (game.status === 'start') {
    game.status = 'playing';
  } else if (game.status === 'complete') {
    if (game.levelIndex === LEVELS.length - 1) {
      game.status = 'victory';
      game.emit('win');
    } else {
      loadLevel(game.levelIndex + 1);
    }
  } else if (game.status === 'victory') {
    loadLevel(0);
  }
}

function fireShutter() {
  if (game.status !== 'playing' || game.shutterCooldown > 0) return;
  const nearest = game.gears.reduce((best, gear) => Math.abs(gear.x - game.player.x) < Math.abs(best.x - game.player.x) ? gear : best, game.gears[0]);
  const pointer = game.mouseMoved
    ? game.pointer
    : { x: nearest.assemblyX - game.camera + game.keyboardAim.x, y: nearest.assemblyY + game.keyboardAim.y };
  const fromX = game.player.x;
  const fromY = game.player.y - 2;
  const toX = pointer.x + game.camera;
  const toY = pointer.y;
  const length = Math.hypot(toX - fromX, toY - fromY) || 1;
  const speed = 790;
  game.projectiles.push({ x: fromX, y: fromY, vx: (toX - fromX) / length * speed, vy: (toY - fromY) / length * speed, life: 2 });
  game.shutterCooldown = 0.62;
  game.emit('shot');
}

canvas.addEventListener('pointermove', event => {
  game.pointer = { ...pointerPosition(event), known: true };
  game.mouseMoved = true;
});

canvas.addEventListener('pointerdown', event => {
  event.preventDefault();
  audio.unlock();
  game.pointer = { ...pointerPosition(event), known: true };
  game.mouseMoved = true;
  if (game.status !== 'playing') startOrAdvance();
  else fireShutter();
});

window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', ' '].includes(key)) event.preventDefault();
  if (key === 'r') {
    audio.unlock();
    loadLevel(game.levelIndex, 'playing');
    return;
  }
  if (key === 'enter' && game.status !== 'playing') {
    startOrAdvance();
    return;
  }
  if (['arrowleft', 'arrowright', 'arrowup', ' '].includes(key) && !event.repeat) {
    if (key === 'arrowleft') game.keyboardAim.x = Math.max(-180, game.keyboardAim.x - 36);
    if (key === 'arrowright') game.keyboardAim.x = Math.min(180, game.keyboardAim.x + 36);
    if (key === 'arrowup') game.keyboardAim.y = Math.max(-150, game.keyboardAim.y - 30);
    if (key === ' ') fireShutter();
  }
  pressed.add(key);
});

window.addEventListener('keyup', event => pressed.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => pressed.clear());

let previousTime = performance.now();
let priorGust = false;
let priorCrustStates = [];
let priorStatus = game.status;
let jumpWasDown = false;

function frame(now) {
  const dt = Math.min((now - previousTime) / 1000, 0.04);
  previousTime = now;
  if (game.status === 'playing') {
    game.shutterCooldown = Math.max(0, game.shutterCooldown - dt);
    const horizontal = Number(pressed.has('d') || pressed.has('arrowright')) - Number(pressed.has('a') || pressed.has('arrowleft'));
    const jumpDown = pressed.has('w') || pressed.has('arrowup');
    const hopping = jumpDown && !jumpWasDown && game.player.grounded;
    jumpWasDown = jumpDown;
    updatePhysics(game, dt, { axis: horizontal, hopping });

    if (game.gustActive && !priorGust) game.emit('gust');
    if (game.vents) {
      game.vents.forEach((vent, index) => {
        if (priorCrustStates[index] !== undefined && priorCrustStates[index] !== vent.crusted) game.emit('crust');
        priorCrustStates[index] = vent.crusted;
      });
    }
    priorGust = game.gustActive;
    const targetCamera = Math.max(0, Math.min(game.level.worldWidth - WIDTH, game.player.x - WIDTH * 0.38));
    game.camera += (targetCamera - game.camera) * Math.min(1, dt * 5);
  }
  if (game.status !== priorStatus) {
    if (game.status === 'over') game.emit('lose');
    if (game.status === 'complete') game.emit('win');
    priorStatus = game.status;
  }
  renderGame(ctx, game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
