import { ROOM_STATUS } from './state.js';

/**
 * Level configurations for Hotel Manager.
 * Additional levels or waves can be appended here without changing engine code.
 */
export const LEVELS = {
  1: {
    id: 1,
    name: 'Grand Lobby Opening',
    description: 'A relaxed introduction to welcoming guests, assigning rooms, and fulfilling requests.',
    timeLimitSeconds: 210,
    targetRequests: 5,
    minSatisfaction: 50,
    spawnIntervalSeconds: 16,
    maxConcurrentGuests: 3,
    initialGuestCount: 2,
    hasTutorial: true,
    shiftIntervalSeconds: 0,
    floorplan: {
      virtualWidth: 760,
      virtualHeight: 480,
      hallway: { x: 40, y: 196, w: 680, h: 74 },
      lobby: { x: 40, y: 278, w: 410, h: 162, label: 'Main Lobby & Reception' },
      serviceArea: { x: 468, y: 278, w: 252, h: 162, label: 'Service & Linen Station' },
      walls: [
        { x: 40, y: 192, w: 680, h: 4 },
        { x: 40, y: 272, w: 680, h: 4 },
      ],
      doors: [
        { x: 135, y: 190, w: 38, h: 8 },
        { x: 320, y: 190, w: 38, h: 8 },
        { x: 515, y: 190, w: 38, h: 8 },
        { x: 220, y: 270, w: 54, h: 8 },
        { x: 575, y: 270, w: 44, h: 8 },
      ],
    },
    rooms: [
      {
        id: '101',
        number: '101',
        type: 'Standard',
        capacity: 1,
        cleanliness: 100,
        status: ROOM_STATUS.AVAILABLE,
        features: ['Single Bed', 'Garden View'],
        bounds: { x: 80, y: 70, w: 150, h: 110 },
      },
      {
        id: '102',
        number: '102',
        type: 'Deluxe',
        capacity: 2,
        cleanliness: 100,
        status: ROOM_STATUS.AVAILABLE,
        features: ['Queen Bed', 'Balcony'],
        bounds: { x: 260, y: 70, w: 160, h: 110 },
      },
      {
        id: '103',
        number: '103',
        type: 'Suite',
        capacity: 3,
        cleanliness: 100,
        status: ROOM_STATUS.AVAILABLE,
        features: ['King Bed', 'Lounge'],
        bounds: { x: 450, y: 70, w: 170, h: 110 },
      },
    ],
    staff: [
      { id: 'staff-1', name: 'Clara', role: 'Housekeeping', busy: false, x: 140, y: 310 },
      { id: 'staff-2', name: 'Mateo', role: 'Concierge', busy: false, x: 220, y: 310 },
    ],
  },
  2: {
    id: 2,
    name: 'Peak Season Rush',
    description: 'A larger hotel with shifting corridors and tighter deadlines.',
    timeLimitSeconds: 160,
    targetRequests: 10,
    minSatisfaction: 65,
    spawnIntervalSeconds: 10,
    maxConcurrentGuests: 4,
    initialGuestCount: 3,
    hasTutorial: false,
    shiftIntervalSeconds: 45,
    floorplan: {
      virtualWidth: 760,
      virtualHeight: 480,
      hallway: { x: 36, y: 186, w: 688, h: 76 },
      lobby: { x: 36, y: 270, w: 420, h: 170, label: 'Grand Lobby' },
      serviceArea: { x: 472, y: 270, w: 252, h: 170, label: 'Staff Service Hub' },
      walls: [
        { x: 36, y: 182, w: 688, h: 4 },
        { x: 36, y: 266, w: 688, h: 4 },
      ],
      doors: [
        { x: 108, y: 180, w: 34, h: 8 },
        { x: 275, y: 180, w: 34, h: 8 },
        { x: 448, y: 180, w: 34, h: 8 },
        { x: 622, y: 180, w: 34, h: 8 },
        { x: 225, y: 264, w: 54, h: 8 },
        { x: 575, y: 264, w: 46, h: 8 },
      ],
    },
    rooms: [
      {
        id: '201',
        number: '201',
        type: 'Standard',
        capacity: 1,
        cleanliness: 100,
        status: ROOM_STATUS.AVAILABLE,
        features: ['Single Bed'],
        bounds: { x: 60, y: 60, w: 135, h: 100 },
      },
      {
        id: '202',
        number: '202',
        type: 'Deluxe',
        capacity: 2,
        cleanliness: 100,
        status: ROOM_STATUS.AVAILABLE,
        features: ['Queen Bed', 'Desk'],
        bounds: { x: 220, y: 60, w: 145, h: 100 },
      },
      {
        id: '203',
        number: '203',
        type: 'Suite',
        capacity: 3,
        cleanliness: 100,
        status: ROOM_STATUS.AVAILABLE,
        features: ['King Bed', 'Lounge'],
        bounds: { x: 390, y: 60, w: 155, h: 100 },
      },
      {
        id: '204',
        number: '204',
        type: 'Deluxe',
        capacity: 2,
        cleanliness: 100,
        status: ROOM_STATUS.AVAILABLE,
        features: ['Twin Beds', 'Balcony'],
        bounds: { x: 570, y: 60, w: 145, h: 100 },
      },
    ],
    staff: [
      { id: 'staff-1', name: 'Clara', role: 'Housekeeping', busy: false, x: 120, y: 320 },
      { id: 'staff-2', name: 'Mateo', role: 'Concierge', busy: false, x: 210, y: 320 },
      { id: 'staff-3', name: 'Nadia', role: 'Room Service', busy: false, x: 300, y: 320 },
    ],
  },
};

export function getLevelConfig(levelNumber) {
  return LEVELS[levelNumber] ?? LEVELS[1];
}
