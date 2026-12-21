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
    timeLimitSeconds: 180,
    targetRequests: 6,
    minSatisfaction: 55,
    hasTutorial: true,
    shiftIntervalSeconds: 0,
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
    hasTutorial: false,
    shiftIntervalSeconds: 45,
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
