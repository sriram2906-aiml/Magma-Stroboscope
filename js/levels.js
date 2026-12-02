export const LEVELS = [
  {
    name: 'Stroboscope Calibration',
    subtitle: 'CONTROLLED TUTORIAL ROOM',
    par: 42,
    worldWidth: 2320,
    startX: 90,
    platforms: [[0, 410, 410], [620, 410, 410], [1250, 410, 440], [1900, 410, 420]],
    gears: [{ x: 510, y: 410, radius: 104, speed: 2.25, phase: 0.1, gaps: 1 }],
    vents: [],
    gusts: false,
    movingVents: false
  },
  {
    name: 'Thermal Crosswind Tube',
    subtitle: 'GUSTS & CYCLING VENTS',
    par: 54,
    worldWidth: 2760,
    startX: 90,
    platforms: [[0, 410, 420], [650, 410, 430], [1300, 410, 430], [1970, 410, 390], [2540, 410, 220]],
    gears: [
      { x: 530, y: 410, radius: 94, speed: 2.75, phase: 0.3, gaps: 1 },
      { x: 1190, y: 410, radius: 98, speed: 2.5, phase: 1.8, gaps: 2 },
      { x: 1880, y: 410, radius: 92, speed: 2.9, phase: 2.6, gaps: 1 },
      { x: 2420, y: 410, radius: 92, speed: 2.7, phase: 0.9, gaps: 2 }
    ],
    vents: [{ x: 390, moving: false }, { x: 1275, moving: false }, { x: 1940, moving: false }, { x: 2530, moving: false }],
    gusts: true,
    movingVents: false
  },
  {
    name: 'High-Pressure Magma Finale',
    subtitle: 'DUAL GEARS // MAXIMUM PRESSURE',
    par: 61,
    worldWidth: 3220,
    startX: 90,
    platforms: [[0, 410, 400], [680, 410, 360], [1320, 410, 370], [1970, 410, 370], [2620, 410, 600]],
    gears: [
      { x: 540, y: 410, radius: 130, speed: 3.2, phase: 0.1, gaps: 1 },
      { x: 1190, y: 410, radius: 130, speed: -3.1, phase: 2.1, gaps: 2 },
      { x: 1840, y: 410, radius: 130, speed: 3.5, phase: 1.4, gaps: 1 },
      { x: 2490, y: 410, radius: 130, speed: -3.3, phase: 2.8, gaps: 2 }
    ],
    vents: [{ x: 385, moving: true }, { x: 1295, moving: true }, { x: 1945, moving: true }, { x: 2595, moving: true }, { x: 2735, moving: true }],
    gusts: true,
    movingVents: true
  }
];
