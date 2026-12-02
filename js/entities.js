export function createPlayer(x, groundY) {
  return {
    x,
    y: groundY - 24,
    vx: 0,
    vy: 0,
    radius: 13,
    grounded: true,
    coyote: 0,
    invulnerable: 0,
    integrity: 3,
    hopTime: 0
  };
}

export function createGear(definition) {
  return {
    ...definition,
    angle: definition.phase,
    frozen: 0,
    freezeDuration: 3,
    flash: 0,
    shake: 0,
    cooldown: 0,
    safe: false,
    previousSafe: false,
    assemblyX: definition.x,
    assemblyY: definition.y - definition.radius - 42
  };
}

export function createVent(definition) {
  return { ...definition, phase: Math.random() * Math.PI * 2, crusted: true, xBase: definition.x, y: 394, radius: 16 };
}

export function createParticle(x, y, color, vx, vy, life, size) {
  return { x, y, color, vx, vy, life, maxLife: life, size };
}
