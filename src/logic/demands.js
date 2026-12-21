import { SERVICE_TYPES } from '../state.js';

const SERVICE_LABELS = {
  [SERVICE_TYPES.CLEANING]: 'Room Cleaning',
  [SERVICE_TYPES.ROOM_SERVICE]: 'Room Service',
  [SERVICE_TYPES.FRESH_TOWELS]: 'Fresh Towels',
};

export function updateChangingDemands(state, dt, onDemandChange) {
  if (typeof state.nextDemandShiftIn !== 'number') {
    state.nextDemandShiftIn = 18;
  }

  // Decay highlight timers on guest cards
  for (const guest of state.guests) {
    if (guest.demandHighlightTimer > 0) {
      guest.demandHighlightTimer = Math.max(0, guest.demandHighlightTimer - dt);
    }
  }

  state.nextDemandShiftIn -= dt;
  if (state.nextDemandShiftIn > 0) return;

  state.nextDemandShiftIn = state.currentLevel === 2 ? 14 : 20;

  const candidates = state.guests.filter((g) => !g.completed);
  if (candidates.length === 0) return;

  const guest = candidates[Math.floor(Math.random() * candidates.length)];
  const options = [
    SERVICE_TYPES.CLEANING,
    SERVICE_TYPES.ROOM_SERVICE,
    SERVICE_TYPES.FRESH_TOWELS,
  ].filter((s) => s !== guest.requestedService);

  const nextService = options[Math.floor(Math.random() * options.length)];
  guest.requestedService = nextService;
  guest.serviceFulfilled = false;
  guest.demandHighlightTimer = 5;

  if (nextService === SERVICE_TYPES.CLEANING && guest.assignedRoomId) {
    const room = state.rooms.find((r) => r.id === guest.assignedRoomId);
    if (room) {
      room.cleanliness = Math.min(room.cleanliness, 55);
    }
  }

  const label = SERVICE_LABELS[nextService] ?? nextService;
  const where = guest.assignedRoomId ? ` in Room #${guest.assignedRoomId}` : '';
  onDemandChange?.(`${guest.name} updated their request to ${label}${where}.`, guest);
}
