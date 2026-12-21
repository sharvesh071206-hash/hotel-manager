/**
 * Core game state definitions and state helpers for Hotel Manager.
 * Designed to be extended across levels, guests, rooms, staff, and services.
 */

export const GAME_STATUS = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  WON: 'won',
  LOST: 'lost',
};

export const ROOM_STATUS = {
  AVAILABLE: 'available',
  OCCUPIED: 'occupied',
  NEEDS_CLEANING: 'needs_cleaning',
  RESERVED: 'reserved',
};

export const SERVICE_TYPES = {
  CLEANING: 'cleaning',
  ROOM_SERVICE: 'room_service',
  FRESH_TOWELS: 'fresh_towels',
};

export function createInitialState(levelNumber = 1) {
  return {
    status: GAME_STATUS.TITLE,
    currentLevel: levelNumber,
    unlockedLevels: [1],
    score: 0,
    timer: {
      remaining: 0,
      duration: 0,
      elapsed: 0,
    },
    objective: {
      completedRequests: 0,
      targetRequests: 0,
      minSatisfaction: 60,
    },
    hotelSatisfaction: 100,
    guests: [],
    rooms: [],
    staff: [],
    services: [
      { id: SERVICE_TYPES.CLEANING, label: 'Room Cleaning', duration: 4 },
      { id: SERVICE_TYPES.ROOM_SERVICE, label: 'Room Service', duration: 5 },
      { id: SERVICE_TYPES.FRESH_TOWELS, label: 'Fresh Towels', duration: 3 },
    ],
    requests: [],
    selectedGuestId: null,
    selectedStaffId: null,
    notifications: [],
    tutorial: {
      active: false,
      stepIndex: 0,
      completed: false,
    },
    layoutShift: {
      round: 0,
      nextShiftAt: 0,
    },
  };
}

export function resetLevelState(state, levelConfig) {
  state.status = GAME_STATUS.PLAYING;
  state.currentLevel = levelConfig.id;
  state.score = 0;
  state.hotelSatisfaction = 100;
  state.timer = {
    remaining: levelConfig.timeLimitSeconds,
    duration: levelConfig.timeLimitSeconds,
    elapsed: 0,
  };
  state.objective = {
    completedRequests: 0,
    targetRequests: levelConfig.targetRequests,
    minSatisfaction: levelConfig.minSatisfaction ?? 60,
  };
  state.guests = [];
  state.requests = [];
  state.notifications = [];
  state.effects = [];
  state.selectedGuestId = null;
  state.selectedStaffId = null;
  state.nextDemandShiftIn = levelConfig.id === 2 ? 14 : 20;
  state.rooms = levelConfig.rooms.map((room) => ({
    ...room,
    features: [...(room.features || [])],
    bounds: { ...room.bounds },
  }));
  state.staff = levelConfig.staff.map((member) => ({
    ...member,
    busy: false,
    activeTask: null,
    targetX: member.x,
    targetY: member.y,
    homeX: member.x,
    homeY: member.y,
  }));
  state.floorplan = levelConfig.floorplan
    ? structuredClone(levelConfig.floorplan)
    : null;
  state.tutorial = {
    active: Boolean(levelConfig.hasTutorial),
    stepIndex: 0,
    completed: !levelConfig.hasTutorial,
  };
  state.layoutShift = {
    round: 0,
    nextShiftAt: levelConfig.shiftIntervalSeconds ?? 0,
  };
}
